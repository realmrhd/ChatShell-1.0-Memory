# -*- coding: utf-8 -*-
# MOON PROJECT - RHINO 9
# VERSION 1.0 - CRATER CONTOUR DIAGNOSTIC OVERLAY
# Draws provisional image-derived irregular contour curves only.
# It does NOT create crater meshes or modify/delete the source image or height map.
# Every detected contour must be visually checked against the lunar photograph.
# V1.3 floating crater patches are deliberately NOT reused.

import os, math, struct, zlib
from array import array
import Rhino
import Rhino.Geometry as rg
import rhinoscriptsyntax as rs
import scriptcontext as sc

PROJECT_DIR = r"F:\\Moon-Project"
SOURCE_FILE = os.path.join(PROJECT_DIR, "moon_source_crop.png")
HEIGHT_FILE = os.path.join(PROJECT_DIR, "moon_height_16bit.png")

DIAMETER_MM = 200.0
SCAN_STEP = 7
MIN_PROMINENCE = 0.012
MIN_SEPARATION_MM = 3.0
MAX_CANDIDATES = 100
CONTOUR_ANGLES = 96
MIN_CRATER_RADIUS_MM = 1.6
MAX_CRATER_RADIUS_MM = 15.0

LAYER_NAME = "MOON_CRATER_CONTOUR_PREVIEW_V1"
OBJECT_PREFIX = "MOON_CONTOUR_PREVIEW_"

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

def main():
    if not os.path.isfile(SOURCE_FILE):
        raise Exception("Source image not found: " + SOURCE_FILE)
    if not os.path.isfile(HEIGHT_FILE):
        raise Exception("Height map not found: " + HEIGHT_FILE)

    sw, sh, src, sd = read_png_gray(SOURCE_FILE)
    hw, hh, hm, hd = read_png_gray(HEIGHT_FILE)

    # Detect the lunar disk bounds in the source crop.
    xs, ys = [], []
    step_y = max(1, sh // 600)
    step_x = max(1, sw // 600)
    for y in range(0, sh, step_y):
        for x in range(0, sw, step_x):
            if src[y * sw + x] < 0.985:
                xs.append(x)
                ys.append(y)

    if len(xs) < 100:
        raise Exception("Could not identify the lunar disk in source image.")

    bx0, bx1 = min(xs), max(xs)
    by0, by1 = min(ys), max(ys)
    cx, cy = (bx0 + bx1) * 0.5, (by0 + by1) * 0.5
    rx, ry = (bx1 - bx0) * 0.5, (by1 - by0) * 0.5

    unit_scale = Rhino.RhinoMath.UnitScale(
        Rhino.UnitSystem.Millimeters, sc.doc.ModelUnitSystem
    )
    radius = DIAMETER_MM * unit_scale * 0.5
    z_lift = 0.03 * unit_scale

    lo, hi = percentile_range(hm, hw, hh)
    if hi <= lo:
        raise Exception("Height map has insufficient dynamic range.")

    candidates = detect_candidates(
        src, sw, sh, hm, hw, hh,
        cx, cy, rx, ry, unit_scale
    )

    # Rebuild only this diagnostic layer; all other model objects remain untouched.
    if rs.IsLayer(LAYER_NAME):
        layer_index = sc.doc.Layers.FindByFullPath(LAYER_NAME, -1)
        if layer_index >= 0:
            layer = sc.doc.Layers[layer_index]
            for obj in list(sc.doc.Objects):
                if obj.Attributes.LayerIndex == layer_index:
                    sc.doc.Objects.Delete(obj, True)
    else:
        rs.AddLayer(LAYER_NAME, (255, 170, 35))

    layer_index = sc.doc.Layers.FindByFullPath(LAYER_NAME, -1)
    if layer_index < 0:
        raise Exception("Could not create preview layer.")

    made = 0
    for i, candidate in enumerate(candidates):
        score, px, py = candidate
        radii = trace_irregular_boundary(
            src, sw, sh, hm, hw, hh,
            px, py, cx, cy, rx, ry, unit_scale
        )

        center_x = ((px - cx) / rx) * radius
        center_y = ((cy - py) / ry) * radius

        points = []
        for ai, r in enumerate(radii):
            angle = 2.0 * math.pi * ai / float(len(radii))
            points.append(rg.Point3d(
                center_x + math.cos(angle) * r,
                center_y - math.sin(angle) * r,
                z_lift
            ))
        points.append(points[0])

        curve = rg.PolylineCurve(points)
        if not curve.IsValid:
            print("Skipped invalid contour %03d" % (i + 1))
            continue

        attrs = Rhino.DocObjects.ObjectAttributes()
        attrs.Name = OBJECT_PREFIX + ("%03d" % (i + 1))
        attrs.LayerIndex = layer_index
        attrs.ColorSource = Rhino.DocObjects.ObjectColorSource.ColorFromObject
        attrs.ObjectColor = System.Drawing.Color.Orange
        sc.doc.Objects.AddCurve(curve, attrs)

        dot = rs.AddTextDot("%03d" % (i + 1),
                            (center_x, center_y, z_lift * 1.5))
        if dot:
            dot_obj = sc.doc.Objects.FindId(dot)
            if dot_obj:
                dot_obj.Attributes.LayerIndex = layer_index
                dot_obj.Attributes.Name = OBJECT_PREFIX + "LABEL_%03d" % (i + 1)
                dot_obj.CommitChanges()

        made += 1

    sc.doc.Views.Redraw()
    print("==============================================")
    print("MOON CRATER CONTOUR PREVIEW COMPLETE")
    print("Source image: %s x %s" % (sw, sh))
    print("Height map: %s x %s (%s-bit)" % (hw, hh, hd))
    print("Candidate contours drawn: %s" % made)
    print("Layer: " + LAYER_NAME)
    print("These are provisional outlines, NOT approved crater boundaries.")
    print("No meshes were created; no existing moon geometry was modified.")
    print("Inspect every outline against the source image before modeling.")
    print("==============================================")

try:
    import System
    main()
except Exception as ex:
    print("MOON CONTOUR PREVIEW ERROR: " + str(ex))
    import traceback
    traceback.print_exc()
