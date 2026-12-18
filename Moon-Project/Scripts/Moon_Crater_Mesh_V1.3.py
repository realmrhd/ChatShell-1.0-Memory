# -*- coding: utf-8 -*-
# MOON PROJECT - RHINO 9
# VERSION 1.3 - IMAGE-DRIVEN CRATER LOCAL MESHES
# Creates: continuous lunar base + one independent irregular mesh per detected crater.
# Original height-map depressions are NEVER removed or flattened.
# NOTE: crater meshes overlap the base as editable construction patches;
# they are not yet boolean-unioned or a casting-ready closed solid.

import os, math, struct, zlib, json, datetime, System
import Rhino
import rhinoscriptsyntax as rs
from array import array
from System.Drawing import Color

PROJECT_DIR = r"F:\Moon-Project"
SOURCE_FILE = os.path.join(PROJECT_DIR, "moon_source_crop.png")
HEIGHT_FILE = os.path.join(PROJECT_DIR, "moon_height_16bit.png")
MASK_FILE = os.path.join(PROJECT_DIR, "moon_material_mask.png")
REPORT_DIR = os.path.join(PROJECT_DIR, "Reports")

DIAMETER_MM = 200.0
BASE_HEIGHT_MM = 8.0
DETAIL_HEIGHT_MM = 3.0
BASE_ANGULAR = 540
BASE_RINGS = 260

# Candidate thresholds are deliberately permissive: image and height evidence
# are combined, and the original height map remains untouched in the base mesh.
SCAN_STEP = 7
MIN_PROMINENCE = 0.012
MIN_SEPARATION_MM = 3.0
MAX_CANDIDATES = 100
CONTOUR_ANGLES = 72
CRATER_RINGS = 12
MIN_CRATER_RADIUS_MM = 1.6
MAX_CRATER_RADIUS_MM = 15.0
CRATER_PATCH_MARGIN = 1.18
FLOOR_DEPTH_SCALE = 0.72
RIM_HEIGHT_SCALE = 0.38

BASE_NAME = "Moon_V1_3_Base"
CRATER_PREFIX = "Moon_V1_3_Crater_"
MATTE = (205,205,210)
POLISHED = (105,105,110)

def read_png_gray(path):
    if not os.path.isfile(path):
        raise Exception("File not found: " + path)
    data = open(path, "rb").read()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise Exception("Invalid PNG: " + path)
    pos=8; w=h=depth=ctype=interlace=0; chunks=[]
    while pos+12 <= len(data):
        ln=struct.unpack(">I",data[pos:pos+4])[0]
        typ=data[pos+4:pos+8]; chunk=data[pos+8:pos+8+ln]
        if typ==b"IHDR":
            w,h,depth,ctype,comp,filt,interlace=struct.unpack(">IIBBBBB",chunk)
        elif typ==b"IDAT": chunks.append(chunk)
        elif typ==b"IEND": break
        pos += ln+12
    if interlace != 0 or depth not in (8,16):
        raise Exception("Unsupported PNG encoding: " + path)
    channels={0:1,2:3,4:2,6:4}.get(ctype)
    if channels is None: raise Exception("Unsupported PNG color type.")
    bps=depth//8; bpp=channels*bps; rb=w*bpp
    raw=zlib.decompress(b"".join(chunks))
    if len(raw)!=h*(rb+1): raise Exception("PNG data size mismatch.")
    out=array("f"); prev=bytearray(rb); off=0
    for yy in range(h):
        ft=raw[off]; off+=1
        row=bytearray(raw[off:off+rb]); off+=rb
        if ft==1:
            for i in range(bpp,rb): row[i]=(row[i]+row[i-bpp])&255
        elif ft==2:
            for i in range(rb): row[i]=(row[i]+prev[i])&255
        elif ft==3:
            for i in range(rb):
                a=row[i-bpp] if i>=bpp else 0
                row[i]=(row[i]+((a+prev[i])//2))&255
        elif ft==4:
            for i in range(rb):
                a=row[i-bpp] if i>=bpp else 0; b=prev[i]
                c=prev[i-bpp] if i>=bpp else 0; p=a+b-c
                pa,pb,pc=abs(p-a),abs(p-b),abs(p-c)
                pr=a if pa<=pb and pa<=pc else (b if pb<=pc else c)
                row[i]=(row[i]+pr)&255
        elif ft!=0: raise Exception("Unknown PNG filter.")
        for xx in range(w):
            j=xx*bpp
            if ctype in (0,4):
                k=j
                val=row[k] if depth==8 else ((row[k]<<8)|row[k+1])/65535.0
                if depth==8: val=val/255.0
            else:
                if depth==8:
                    val=(.2126*row[j]+.7152*row[j+1]+.0722*row[j+2])/255.0
                else:
                    rr=(row[j]<<8)|row[j+1]; gg=(row[j+2]<<8)|row[j+3]; bb=(row[j+4]<<8)|row[j+5]
                    val=(.2126*rr+.7152*gg+.0722*bb)/65535.0
            out.append(val)
        prev=row
    return w,h,out,depth

def sample(img,w,h,x,y):
    x=max(0.0,min(w-1.001,x)); y=max(0.0,min(h-1.001,y))
    x0=int(x); y0=int(y); x1=min(w-1,x0+1); y1=min(h-1,y0+1)
    fx=x-x0; fy=y-y0
    a=img[y0*w+x0]; b=img[y0*w+x1]; c=img[y1*w+x0]; d=img[y1*w+x1]
    return (a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy

def percentile_range(img,w,h):
    vals=[]
    stride=max(1,int(max(w,h)/500))
    for y in range(0,h,stride):
        for x in range(0,w,stride): vals.append(img[y*w+x])
    vals.sort()
    return vals[int(len(vals)*.02)], vals[min(len(vals)-1,int(len(vals)*.98))]

def local_evidence(src,sw,sh,hm,hw,hh,x,y,rad):
    c=sample(src,sw,sh,x,y)
    hc=sample(hm,hw,hh,x*(hw-1.0)/(sw-1.0),y*(hh-1.0)/(sh-1.0))
    ss=0.0; hs=0.0; n=0
    for k in range(16):
        a=2*math.pi*k/16.0
        xx=x+math.cos(a)*rad; yy=y+math.sin(a)*rad
        ss+=sample(src,sw,sh,xx,yy)
        hs+=sample(hm,hw,hh,xx*(hw-1.0)/(sw-1.0),yy*(hh-1.0)/(sh-1.0))
        n+=1
    # Positive values indicate a darker and/or lower center than its annulus.
    return (ss/n-c)*0.55+(hs/n-hc)*0.45

def detect_candidates(src,sw,sh,hm,hw,hh,cx,cy,rx,ry,unit_scale):
    scale=min(rx,ry); ann=max(5.0,scale*.014)
    raw=[]
    for y in range(int(cy-scale*.88),int(cy+scale*.88),SCAN_STEP):
        if y<ann+2 or y>=sh-ann-2: continue
        for x in range(int(cx-scale*.88),int(cx+scale*.88),SCAN_STEP):
            if x<ann+2 or x>=sw-ann-2: continue
            u=(x-cx)/rx; v=(y-cy)/ry
            if u*u+v*v>.88*.88: continue
            score=local_evidence(src,sw,sh,hm,hw,hh,x,y,ann)
            if score>=MIN_PROMINENCE: raw.append((score,x,y))
    raw.sort(reverse=True)
    chosen=[]
    sep_px=(MIN_SEPARATION_MM/(DIAMETER_MM*unit_scale))*2*scale
    for score,x,y in raw:
        if all((x-q[1])**2+(y-q[2])**2 >= sep_px*sep_px for q in chosen):
            chosen.append((score,x,y))
            if len(chosen)>=MAX_CANDIDATES: break
    return chosen

def trace_irregular_boundary(src,sw,sh,hm,hw,hh,x,y,cx,cy,rx,ry,unit_scale):
    # Each angle is traced independently. The boundary radius is therefore
    # read from local image/height evidence, not imposed as a fixed circle.
    moon_scale=min(rx,ry)
    nominal=max(5.0,moon_scale*.018)
    radii=[]
    for ai in range(CONTOUR_ANGLES):
        a=2*math.pi*ai/CONTOUR_ANGLES
        best=nominal
        prev=None
        for step in range(4, int(moon_scale*.075), 2):
            xx=x+math.cos(a)*step; yy=y+math.sin(a)*step
            if xx<2 or yy<2 or xx>=sw-2 or yy>=sh-2: break
            u=(xx-cx)/rx; v=(yy-cy)/ry
            if u*u+v*v>.985: break
            val=local_evidence(src,sw,sh,hm,hw,hh,xx,yy,max(3.0,nominal*.55))
            # The rim transition is the first stable return toward the local field.
            if prev is not None and val < prev-0.004 and step>nominal*.45:
                best=float(step); break
            prev=val
            best=float(step)
        mm=best*(DIAMETER_MM*unit_scale)/(2.0*moon_scale)
        radii.append(max(MIN_CRATER_RADIUS_MM*unit_scale,
                         min(MAX_CRATER_RADIUS_MM*unit_scale,mm)))
    # Smooth only one sample on either side; retain asymmetric outline.
    sm=[]
    for i in range(len(radii)):
        sm.append((radii[(i-1)%len(radii)] + 2*radii[i] + radii[(i+1)%len(radii)])/4.0)
    return sm

def build_base(src,sw,sh,hm,hw,hh,mask,mw,mh,cx,cy,rx,ry,lo,hi,unit_scale):
    mesh=Rhino.Geometry.Mesh()
    radius=DIAMETER_MM*unit_scale*.5
    base=BASE_HEIGHT_MM*unit_scale; detail=DETAIL_HEIGHT_MM*unit_scale
    center_raw=sample(hm,hw,hh,cx*(hw-1.0)/(sw-1.0),cy*(hh-1.0)/(sh-1.0))
    cn=max(0.0,min(1.0,(center_raw-lo)/(hi-lo)))
    ci=mesh.Vertices.Add(Rhino.Geometry.Point3d(0,0,base+detail*cn))
    mesh.VertexColors.Add(Color.FromArgb(*MATTE))
    rings=[]
    for ri in range(1,BASE_RINGS+1):
        r=float(ri)/BASE_RINGS; row=[]
        for ai in range(BASE_ANGULAR):
            a=2*math.pi*ai/BASE_ANGULAR; u=r*math.cos(a); v=r*math.sin(a)
            sx=cx+u*rx; sy=cy-v*ry
            hp_x=sx*(hw-1.0)/(sw-1.0); hp_y=sy*(hh-1.0)/(sh-1.0)
            raw=sample(hm,hw,hh,hp_x,hp_y)
            norm=max(0.0,min(1.0,(raw-lo)/(hi-lo)))
            z=base*(1-r*r)+detail*norm*(1-r*r)
            idx=mesh.Vertices.Add(Rhino.Geometry.Point3d(u*radius,v*radius,z)); row.append(idx)
            mx=sx*(mw-1.0)/(sw-1.0); my=sy*(mh-1.0)/(sh-1.0)
            rgb=MATTE if sample(mask,mw,mh,mx,my)>=.5 else POLISHED
            mesh.VertexColors.Add(Color.FromArgb(*rgb))
        rings.append(row)
    for ai in range(BASE_ANGULAR):
        mesh.Faces.AddFace(ci,rings[0][ai],rings[0][(ai+1)%BASE_ANGULAR])
    for ri in range(1,BASE_RINGS):
        inner=rings[ri-1]; outer=rings[ri]
        for ai in range(BASE_ANGULAR):
            n=(ai+1)%BASE_ANGULAR
            mesh.Faces.AddFace(inner[ai],outer[ai],outer[n],inner[n])
    mesh.Normals.ComputeNormals(); mesh.Compact()
    if not mesh.IsValid: raise Exception("Base mesh invalid.")
    at=Rhino.DocObjects.ObjectAttributes(); at.Name=BASE_NAME
    oid=doc.Objects.AddMesh(mesh,at)
    if oid==System.Guid.Empty: raise Exception("Could not add base mesh.")
    return oid,mesh

def build_crater_patch(index, candidate, boundary, src,sw,sh,hm,hw,hh,cx,cy,rx,ry,lo,hi,unit_scale):
    score,px,py=candidate
    mesh=Rhino.Geometry.Mesh()
    # Local patch rings follow an independently traced, non-circular outline.
    # Ring 0 is the crater floor; intermediate rings define inner wall and rim.
    cx_mm=((px-cx)/rx)*(DIAMETER_MM*.5)*unit_scale
    cy_mm=((cy-py)/ry)*(DIAMETER_MM*.5)*unit_scale
    radii=boundary
    mean_r=sum(radii)/float(len(radii))
    rings=[]
    for ri in range(CRATER_RINGS):
        t=float(ri+1)/CRATER_RINGS
        row=[]
        for ai in range(CONTOUR_ANGLES):
            a=2*math.pi*ai/CONTOUR_ANGLES
            rb=radii[ai]*CRATER_PATCH_MARGIN
            rr=rb*t
            # Profile: depressed floor, steep inner wall, raised irregular rim,
            # then a smooth shoulder. The outline itself remains image-derived.
            if t<.48:
                profile=-FLOOR_DEPTH_SCALE*(1.0-(t/.48)**2)
            elif t<.82:
                q=(t-.48)/.34
                profile=-.20+0.20*q
            elif t<.94:
                q=(t-.82)/.12
                profile=RIM_HEIGHT_SCALE*math.sin(q*math.pi*.5)
            else:
                q=(t-.94)/.06
                profile=RIM_HEIGHT_SCALE*(1.0-q)*.35
            sx=px+math.cos(a)*(rr/(DIAMETER_MM*unit_scale*.5))*rx
            sy=py+math.sin(a)*(rr/(DIAMETER_MM*unit_scale*.5))*ry
            hp_x=sx*(hw-1.0)/(sw-1.0); hp_y=sy*(hh-1.0)/(sh-1.0)
            raw=sample(hm,hw,hh,hp_x,hp_y)
            norm=max(0.0,min(1.0,(raw-lo)/(hi-lo)))
            # Preserve the measured map contribution and add local crater relief.
            base_z=BASE_HEIGHT_MM*unit_scale*(1.0-(rr/(DIAMETER_MM*unit_scale*.5))**2)
            map_z=DETAIL_HEIGHT_MM*unit_scale*norm*(1.0-(rr/(DIAMETER_MM*unit_scale*.5))**2)
            relief=profile*max(.35,min(1.0,mean_r/(8.0*unit_scale)))*unit_scale
            z=base_z+map_z+relief
            row.append(mesh.Vertices.Add(Rhino.Geometry.Point3d(
                cx_mm+math.cos(a)*rr, cy_mm+math.sin(a)*rr, z)))
            mesh.VertexColors.Add(Color.FromArgb(*MATTE))
        rings.append(row)
    # Center fan via a small center vertex, avoiding degenerate zero-radius ring.
    center=mesh.Vertices.Add(Rhino.Geometry.Point3d(cx_mm,cy_mm,
        BASE_HEIGHT_MM*unit_scale+DETAIL_HEIGHT_MM*unit_scale*.5-
        FLOOR_DEPTH_SCALE*unit_scale))
    mesh.VertexColors.Add(Color.FromArgb(*MATTE))
    for ai in range(CONTOUR_ANGLES):
        mesh.Faces.AddFace(center,rings[0][ai],rings[0][(ai+1)%CONTOUR_ANGLES])
    for ri in range(CRATER_RINGS-1):
        inner=rings[ri]; outer=rings[ri+1]
        for ai in range(CONTOUR_ANGLES):
            n=(ai+1)%CONTOUR_ANGLES
            mesh.Faces.AddFace(inner[ai],outer[ai],outer[n],inner[n])
    mesh.Normals.ComputeNormals(); mesh.Compact()
    if not mesh.IsValid: raise Exception("Crater patch %s invalid."%index)
    at=Rhino.DocObjects.ObjectAttributes()
    at.Name=CRATER_PREFIX+("%03d"%index)
    oid=doc.Objects.AddMesh(mesh,at)
    if oid==System.Guid.Empty: raise Exception("Could not add crater patch.")
    return oid,mean_r

def main():
    if not os.path.isdir(REPORT_DIR): os.makedirs(REPORT_DIR)
    print("MOON V1.3 - reading 16-bit height map and source image...")
    sw,sh,src,sd=read_png_gray(SOURCE_FILE)
    hw,hh,hm,hd=read_png_gray(HEIGHT_FILE)
    mw,mh,mask,md=read_png_gray(MASK_FILE)
    if min(sw,sh,hw,hh,mw,mh)<10: raise Exception("Input map too small.")
    # Source crop is assumed aligned to the same full lunar disk as the height map.
    # The disk boundary is detected from non-white pixels.
    xs=[]; ys=[]
    for y in range(0,sh,max(1,sh//600)):
        for x in range(0,sw,max(1,sw//600)):
            if src[y*sw+x]<.985: xs.append(x); ys.append(y)
    if len(xs)<100: raise Exception("Could not detect lunar disk in source crop.")
    bx0=min(xs); bx1=max(xs); by0=min(ys); by1=max(ys)
    cx=(bx0+bx1)*.5; cy=(by0+by1)*.5
    rx=(bx1-bx0)*.5; ry=(by1-by0)*.5
    if rx<=0 or ry<=0: raise Exception("Invalid lunar disk bounds.")
    global doc
    doc=Rhino.RhinoDoc.ActiveDoc
    if doc is None: raise Exception("No active Rhino document.")
    unit_scale=Rhino.RhinoMath.UnitScale(Rhino.UnitSystem.Millimeters,doc.ModelUnitSystem)
    lo,hi=percentile_range(hm,hw,hh)
    if hi<=lo: raise Exception("Height map has insufficient range.")
    print("Detecting crater candidates using source + height evidence...")
    candidates=detect_candidates(src,sw,sh,hm,hw,hh,cx,cy,rx,ry,unit_scale)
    print("Candidates retained: %s"%len(candidates))
    print("Creating continuous base mesh; no height-map pits are removed...")
    base_id,base_mesh=build_base(src,sw,sh,hm,hw,hh,mask,mw,mh,cx,cy,rx,ry,lo,hi,unit_scale)
    crater_rows=[]
    for i,cand in enumerate(candidates):
        score,px,py=cand
        boundary=trace_irregular_boundary(src,sw,sh,hm,hw,hh,px,py,cx,cy,rx,ry,unit_scale)
        crater_id,mean_r=build_crater_patch(i+1,cand,boundary,src,sw,sh,hm,hw,hh,cx,cy,rx,ry,lo,hi,unit_scale)
        crater_rows.append({"id":i+1,"source_x":px,"source_y":py,
                            "evidence_score":round(score,6),
                            "mean_boundary_radius_model_units":round(mean_r,4),
                            "boundary_samples":len(boundary),
                            "object_id":str(crater_id)})
        print("Crater %03d: independent irregular patch created."%(i+1))
    stamp=datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    report={"version":"1.3","source_size":[sw,sh],"height_size":[hw,hh],
            "height_bit_depth":hd,"candidate_count":len(candidates),
            "craters":crater_rows,"base_object_id":str(base_id),
            "important":"Crater patches are independent overlapping construction meshes; not boolean-unioned or casting-ready."}
    report_path=os.path.join(REPORT_DIR,"Moon_Crater_Analysis_V1_3_"+stamp+".json")
    f=open(report_path,"w"); f.write(json.dumps(report,indent=2)); f.close()
    doc.Views.Redraw()
    try: rs.ZoomExtents()
    except: pass
    print("==============================================")
    print("MOON V1.3 COMPLETE")
    print("Base mesh: 1")
    print("Independent crater patches: %s"%len(crater_rows))
    print("Report: "+report_path)
    print("Original height map retained; no depressions deleted.")
    print("Crater patches require later seam/union work.")
    print("NOT a closed solid; NOT casting-ready.")
    print("==============================================")

try:
    main()
except Exception as ex:
    print("MOON V1.3 ERROR: "+str(ex))
    import traceback
    traceback.print_exc()
    try:
        import System.Windows.Forms as Forms
        Forms.MessageBox.Show(str(ex),"Moon Project V1.3")
    except:
        pass
