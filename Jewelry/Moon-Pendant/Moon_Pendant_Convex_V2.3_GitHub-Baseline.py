# -*- coding: utf-8 -*-
# MOON PROJECT - RHINO 9
# VERSION 2.3 - CHAT SHELL RUNNABLE CONVEX PENDANT + INTEGRATED BAIL
#
# Creates a single closed mesh by unioning the convex pendant body and a torus bail.
#   - convex front, flat back (NOT a sphere)
#   - independent height offsets for matte/white and polished/black regions
#   - 16-bit height-map relief
#   - integrated closed bail ring, Boolean-unioned with the body
# This script still requires Rhino execution and independent printability checks.

import os
import math
import struct
import zlib
import json
import datetime
import Rhino
import rhinoscriptsyntax as rs
import System
from array import array
from System.Drawing import Color

# ============================================================
# USER PARAMETERS - all dimensions are millimeters
# ============================================================

PROJECT_DIR = r"F:\Moon-Project"
SOURCE_FILE = os.path.join(PROJECT_DIR, "moon_source_crop.png")
HEIGHT_FILE = os.path.join(PROJECT_DIR, "moon_height_16bit.png")
MASK_FILE = os.path.join(PROJECT_DIR, "moon_material_mask.png")
REPORT_DIR = os.path.join(PROJECT_DIR, "Reports")

# A wearable pendant size is used as the editable starting value.
# Change this value before running if a different diameter is desired.
DIAMETER_MM = 40.0

# Body geometry
BODY_THICKNESS_MM = 2.6       # flat-back body thickness at the rim
DOME_RISE_MM = 1.8            # convex rise from rim toward center
MAP_RELIEF_MM = 1.35          # amplitude of image-derived surface relief

# Independent finish-region height controls.
# White mask = matte / raised region; black mask = polished / lower region.
MATTE_HEIGHT_MM = 0.55
POLISHED_HEIGHT_MM = 0.00
MASK_TRANSITION = 0.08        # soft transition around mask midpoint

# Mesh resolution. Higher values retain more image detail but create
# a heavier editable mesh in Rhino.
ANGULAR_SEGMENTS = 420
RADIAL_RINGS = 180

# Image-derived relief normalization; percentiles ignore extreme pixels.
HEIGHT_LOW_PERCENTILE = 0.02
HEIGHT_HIGH_PERCENTILE = 0.98

OBJECT_NAME = "Moon_Pendant_Convex_V2_3"
MATTE_RGB = (205, 205, 210)
POLISHED_RGB = (92, 94, 100)
BACK_RGB = (145, 147, 152)

# Separate closed eyelet ring, positioned to overlap the pendant rim.
# Its center is deliberately inset so the tube overlaps the body before BooleanUnion.
BAIL_MAJOR_RADIUS_MM = 2.4
BAIL_TUBE_RADIUS_MM = 0.85
BAIL_CENTER_OUTSET_MM = 0.45
BAIL_OBJECT_NAME = "Moon_Pendant_Bail_Integrated"

# ============================================================
# PNG READER - grayscale PNG, 8-bit or 16-bit
# ============================================================

def read_png_gray(path):
    if not os.path.isfile(path):
        raise Exception("Missing input file: " + path)

    data = open(path, "rb").read()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise Exception("Not a PNG file: " + path)

    pos = 8
    width = height = depth = color_type = interlace = 0
    chunks = []

    while pos + 12 <= len(data):
        length = struct.unpack(">I", data[pos:pos+4])[0]
        kind = data[pos+4:pos+8]
        chunk = data[pos+8:pos+8+length]

        if kind == b"IHDR":
            width, height, depth, color_type, comp, filt, interlace = \
                struct.unpack(">IIBBBBB", chunk)
        elif kind == b"IDAT":
            chunks.append(chunk)
        elif kind == b"IEND":
            break
        pos += length + 12

    if interlace != 0 or depth not in (8, 16):
        raise Exception("Unsupported PNG depth/interlace: " + path)

    channels = {0: 1, 4: 2, 2: 3, 6: 4}.get(color_type)
    if channels is None:
        raise Exception("Unsupported PNG color type: " + path)

    bytes_per_sample = depth // 8
    bytes_per_pixel = channels * bytes_per_sample
    row_bytes = width * bytes_per_pixel
    raw = zlib.decompress(b"".join(chunks))

    if len(raw) != height * (row_bytes + 1):
        raise Exception("PNG decompressed size mismatch: " + path)

    values = array("f")
    previous = bytearray(row_bytes)
    offset = 0

    for y in range(height):
        filter_byte = raw[offset]
        filter_type = ord(filter_byte) if not isinstance(filter_byte, int) else filter_byte
        offset += 1
        row = bytearray(raw[offset:offset+row_bytes])
        offset += row_bytes

        if filter_type == 1:
            for i in range(bytes_per_pixel, row_bytes):
                row[i] = (row[i] + row[i-bytes_per_pixel]) & 255
        elif filter_type == 2:
            for i in range(row_bytes):
                row[i] = (row[i] + previous[i]) & 255
        elif filter_type == 3:
            for i in range(row_bytes):
                left = row[i-bytes_per_pixel] if i >= bytes_per_pixel else 0
                row[i] = (row[i] + ((left + previous[i]) // 2)) & 255
        elif filter_type == 4:
            for i in range(row_bytes):
                left = row[i-bytes_per_pixel] if i >= bytes_per_pixel else 0
                up = previous[i]
                upper_left = previous[i-bytes_per_pixel] if i >= bytes_per_pixel else 0
                estimate = left + up - upper_left
                pa = abs(estimate-left)
                pb = abs(estimate-up)
                pc = abs(estimate-upper_left)
                predictor = left if pa <= pb and pa <= pc else (up if pb <= pc else upper_left)
                row[i] = (row[i] + predictor) & 255
        elif filter_type != 0:
            raise Exception("Invalid PNG filter in " + path + " | row=" + str(y) + " | filter=" + str(filter_type) + " | depth=" + str(depth) + " | color_type=" + str(color_type) + " | width=" + str(width) + " | height=" + str(height) + " | raw_offset=" + str(offset-row_bytes-1) + " | raw_size=" + str(len(raw)))

        for x in range(width):
            j = x * bytes_per_pixel
            if color_type in (0, 4):
                value = row[j] if depth == 8 else ((row[j] << 8) | row[j+1]) / 65535.0
                if depth == 8:
                    value = value / 255.0
            else:
                if depth == 8:
                    value = (0.2126*row[j] + 0.7152*row[j+1] + 0.0722*row[j+2]) / 255.0
                else:
                    rr = (row[j] << 8) | row[j+1]
                    gg = (row[j+2] << 8) | row[j+3]
                    bb = (row[j+4] << 8) | row[j+5]
                    value = (0.2126*rr + 0.7152*gg + 0.0722*bb) / 65535.0
            values.append(value)

        previous = row

    return width, height, values, depth


def sample_image(image, width, height, x, y):
    x = max(0.0, min(width-1.001, x))
    y = max(0.0, min(height-1.001, y))
    x0 = int(x)
    y0 = int(y)
    x1 = min(width-1, x0+1)
    y1 = min(height-1, y0+1)
    fx = x-x0
    fy = y-y0
    a = image[y0*width+x0]
    b = image[y0*width+x1]
    c = image[y1*width+x0]
    d = image[y1*width+x1]
    return (a*(1-fx)+b*fx)*(1-fy) + (c*(1-fx)+d*fx)*fy


def percentile_limits(image, width, height):
    values = []
    step = max(1, int(max(width, height)/500))
    for y in range(0, height, step):
        for x in range(0, width, step):
            values.append(image[y*width+x])
    values.sort()
    lo = values[int((len(values)-1)*HEIGHT_LOW_PERCENTILE)]
    hi = values[int((len(values)-1)*HEIGHT_HIGH_PERCENTILE)]
    if hi <= lo:
        raise Exception("Height map has no usable grayscale range.")
    return lo, hi


def find_disk_bounds(source, width, height):
    xs = []
    ys = []
    step = max(1, int(max(width, height)/700))
    for y in range(0, height, step):
        for x in range(0, width, step):
            if source[y*width+x] < 0.985:
                xs.append(x)
                ys.append(y)

    if len(xs) < 100:
        raise Exception("Could not locate lunar disk in source crop.")

    x0 = min(xs)
    x1 = max(xs)
    y0 = min(ys)
    y1 = max(ys)
    cx = (x0+x1)*0.5
    cy = (y0+y1)*0.5
    rx = (x1-x0)*0.5
    ry = (y1-y0)*0.5

    if rx <= 0 or ry <= 0:
        raise Exception("Invalid lunar disk bounds.")

    return cx, cy, rx, ry


def smoothstep(edge0, edge1, value):
    if edge1 <= edge0:
        return 1.0 if value >= edge1 else 0.0
    t = max(0.0, min(1.0, (value-edge0)/(edge1-edge0)))
    return t*t*(3.0-2.0*t)


# ============================================================
# MESH BUILD
# ============================================================

def add_vertex(mesh, point, rgb):
    index = mesh.Vertices.Add(point)
    mesh.VertexColors.Add(Color.FromArgb(rgb[0], rgb[1], rgb[2]))
    return index


def build_pendant_mesh(source, sw, sh, height_map, hw, hh,
                       mask, mw, mh, cx, cy, rx, ry, low, high, scale):
    mesh = Rhino.Geometry.Mesh()

    radius = DIAMETER_MM * scale * 0.5
    body = BODY_THICKNESS_MM * scale
    dome = DOME_RISE_MM * scale
    map_amp = MAP_RELIEF_MM * scale
    matte_offset = MATTE_HEIGHT_MM * scale
    polished_offset = POLISHED_HEIGHT_MM * scale

    # Center vertex of the convex front.
    center_raw = sample_image(height_map, hw, hh,
        (cx/(sw-1.0))*(hw-1.0), (cy/(sh-1.0))*(hh-1.0))
    center_norm = max(0.0, min(1.0, (center_raw-low)/(high-low)))
    center_mask = sample_image(mask, mw, mh,
        (cx/(sw-1.0))*(mw-1.0), (cy/(sh-1.0))*(mh-1.0))
    center_finish = smoothstep(0.5-MASK_TRANSITION, 0.5+MASK_TRANSITION, center_mask)
    center_offset = polished_offset*(1.0-center_finish) + matte_offset*center_finish
    center_z = body + dome + map_amp*(center_norm-0.5) + center_offset
    front_center = add_vertex(mesh, Rhino.Geometry.Point3d(0, 0, center_z), MATTE_RGB)

    front_rings = []
    back_rings = []

    for ri in range(1, RADIAL_RINGS+1):
        r = float(ri)/RADIAL_RINGS
        front_row = []
        back_row = []

        for ai in range(ANGULAR_SEGMENTS):
            angle = 2.0*math.pi*ai/ANGULAR_SEGMENTS
            u = r*math.cos(angle)
            v = r*math.sin(angle)

            sx = cx + u*rx
            sy = cy - v*ry

            hx = sx*(hw-1.0)/(sw-1.0)
            hy = sy*(hh-1.0)/(sh-1.0)
            mx = sx*(mw-1.0)/(sw-1.0)
            my = sy*(mh-1.0)/(sh-1.0)

            raw = sample_image(height_map, hw, hh, hx, hy)
            norm = max(0.0, min(1.0, (raw-low)/(high-low)))
            mask_value = sample_image(mask, mw, mh, mx, my)
            matte_weight = smoothstep(0.5-MASK_TRANSITION, 0.5+MASK_TRANSITION, mask_value)
            finish_offset = polished_offset*(1.0-matte_weight) + matte_offset*matte_weight

            # The dome is a shallow cap. The rear remains a flat plane at Z=0.
            dome_z = dome*(1.0-r*r)
            relief_z = map_amp*(norm-0.5)*(1.0-0.12*r*r)
            front_z = body + dome_z + relief_z + finish_offset

            px = u*radius
            py = v*radius

            rgb = MATTE_RGB if matte_weight >= 0.5 else POLISHED_RGB
            front_row.append(add_vertex(mesh, Rhino.Geometry.Point3d(px, py, front_z), rgb))
            back_row.append(add_vertex(mesh, Rhino.Geometry.Point3d(px, py, 0.0), BACK_RGB))

        front_rings.append(front_row)
        back_rings.append(back_row)

    # Front cap: outward normals point toward +Z.
    first = front_rings[0]
    for ai in range(ANGULAR_SEGMENTS):
        nxt = (ai+1) % ANGULAR_SEGMENTS
        mesh.Faces.AddFace(front_center, first[ai], first[nxt])

    for ri in range(1, RADIAL_RINGS):
        inner = front_rings[ri-1]
        outer = front_rings[ri]
        for ai in range(ANGULAR_SEGMENTS):
            nxt = (ai+1) % ANGULAR_SEGMENTS
            mesh.Faces.AddFace(inner[ai], outer[ai], outer[nxt], inner[nxt])

    # Flat rear cap: reverse winding so normals point toward -Z.
    back_center = add_vertex(mesh, Rhino.Geometry.Point3d(0, 0, 0.0), BACK_RGB)
    first_back = back_rings[0]
    for ai in range(ANGULAR_SEGMENTS):
        nxt = (ai+1) % ANGULAR_SEGMENTS
        mesh.Faces.AddFace(back_center, first_back[nxt], first_back[ai])

    for ri in range(1, RADIAL_RINGS):
        inner = back_rings[ri-1]
        outer = back_rings[ri]
        for ai in range(ANGULAR_SEGMENTS):
            nxt = (ai+1) % ANGULAR_SEGMENTS
            mesh.Faces.AddFace(inner[nxt], outer[nxt], outer[ai], inner[ai])

    # Closed side wall joining the front and rear perimeter.
    front_edge = front_rings[-1]
    back_edge = back_rings[-1]
    for ai in range(ANGULAR_SEGMENTS):
        nxt = (ai+1) % ANGULAR_SEGMENTS
        mesh.Faces.AddFace(front_edge[ai], back_edge[ai], back_edge[nxt], front_edge[nxt])

    mesh.Vertices.CombineIdentical(True, True)
    mesh.Weld(math.pi)
    mesh.UnifyNormals()
    mesh.Normals.ComputeNormals()
    mesh.Compact()

    if not mesh.IsValid:
        raise Exception("Generated pendant mesh is invalid.")

    return mesh


def write_report(mesh, document_units, scale):
    if not os.path.isdir(REPORT_DIR):
        os.makedirs(REPORT_DIR)

    bbox = mesh.GetBoundingBox(True)
    report = {
        "version": "2.3",
        "created_local": datetime.datetime.now().isoformat(),
        "object_name": OBJECT_NAME,
        "geometry_intent": "convex-front pendant with flat back; not a sphere",
        "parameters_mm": {
            "diameter": DIAMETER_MM,
            "body_thickness": BODY_THICKNESS_MM,
            "dome_rise": DOME_RISE_MM,
            "map_relief_amplitude": MAP_RELIEF_MM,
            "matte_height_offset": MATTE_HEIGHT_MM,
            "polished_height_offset": POLISHED_HEIGHT_MM,
            "angular_segments": ANGULAR_SEGMENTS,
            "radial_rings": RADIAL_RINGS,
            "bail_major_radius": BAIL_MAJOR_RADIUS_MM,
            "bail_tube_radius": BAIL_TUBE_RADIUS_MM,
            "bail_center_outset": BAIL_CENTER_OUTSET_MM
        },
        "mesh_counts": {
            "vertices": mesh.Vertices.Count,
            "faces": mesh.Faces.Count,
            "naked_edges": len(mesh.GetNakedEdges())
        },
        "bounding_box_document_units": {
            "x": bbox.Max.X-bbox.Min.X,
            "y": bbox.Max.Y-bbox.Min.Y,
            "z": bbox.Max.Z-bbox.Min.Z
        },
        "document_units": str(document_units),
        "closed": bool(mesh.IsClosed),
        "valid": bool(mesh.IsValid),
        "limitations": [
            "The pendant body and bail are Boolean-unioned into one mesh; successful closure is checked, but printability still needs separate validation.",
            "Mesh validity and closure do not prove printability or absence of self-intersections.",
            "The height and material maps are artistic image-derived maps, not scientific lunar elevation."
        ]
    }

    stamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    path = os.path.join(REPORT_DIR, "Moon_Pendant_V2_2_" + stamp + ".json")
    f = open(path, "w")
    f.write(json.dumps(report, indent=2))
    f.close()
    return path, report


def main():
    print("MOON PENDANT V2.3 - single-piece convex pendant + bail")
    print("Reading project maps...")

    sw, sh, source, source_depth = read_png_gray(SOURCE_FILE)
    hw, hh, height_map, height_depth = read_png_gray(HEIGHT_FILE)
    mw, mh, mask, mask_depth = read_png_gray(MASK_FILE)

    if min(sw, sh, hw, hh, mw, mh) < 10:
        raise Exception("One or more input maps are too small.")

    cx, cy, rx, ry = find_disk_bounds(source, sw, sh)
    low, high = percentile_limits(height_map, hw, hh)

    doc = Rhino.RhinoDoc.ActiveDoc
    if doc is None:
        raise Exception("No active Rhino document.")

    scale = Rhino.RhinoMath.UnitScale(
        Rhino.UnitSystem.Millimeters, doc.ModelUnitSystem)

    print("Building one closed pendant body...")
    mesh = build_pendant_mesh(
        source, sw, sh, height_map, hw, hh,
        mask, mw, mh, cx, cy, rx, ry, low, high, scale)

    # Build a torus bail and convert it to a mesh for a true mesh Boolean union.
    radius = DIAMETER_MM * scale * 0.5
    bail_center = Rhino.Geometry.Point3d(
        0.0,
        radius + BAIL_CENTER_OUTSET_MM * scale,
        (BODY_THICKNESS_MM * scale + DOME_RISE_MM * scale) * 0.5)
    bail_plane = Rhino.Geometry.Plane(
        bail_center,
        Rhino.Geometry.Vector3d(1, 0, 0),
        Rhino.Geometry.Vector3d(0, 0, 1))
    bail_torus = Rhino.Geometry.Torus(
        bail_plane,
        BAIL_MAJOR_RADIUS_MM * scale,
        BAIL_TUBE_RADIUS_MM * scale)
    bail_brep = bail_torus.ToBrep()
    if bail_brep is None or not bail_brep.IsValid:
        raise Exception("Could not create a valid pendant bail ring.")

    bail_parts = Rhino.Geometry.Mesh.CreateFromBrep(
        bail_brep, Rhino.Geometry.MeshingParameters.Default)
    if bail_parts is None or len(bail_parts) == 0:
        raise Exception("Could not mesh the pendant bail ring.")

    bail_mesh = Rhino.Geometry.Mesh()
    for part in bail_parts:
        bail_mesh.Append(part)
    bail_mesh.Vertices.CombineIdentical(True, True)
    bail_mesh.Weld(math.pi)
    bail_mesh.UnifyNormals()
    bail_mesh.Normals.ComputeNormals()
    bail_mesh.Compact()

    if not bail_mesh.IsValid or not bail_mesh.IsClosed:
        raise Exception("Bail ring mesh is invalid or not closed.")

    print("Boolean-unioning pendant body and bail ring...")
    union_inputs = System.Collections.Generic.List[Rhino.Geometry.Mesh]()
    union_inputs.Add(mesh)
    union_inputs.Add(bail_mesh)
    union_result = Rhino.Geometry.Mesh.CreateBooleanUnion(
        union_inputs, doc.ModelAbsoluteTolerance)

    if union_result is None or len(union_result) != 1:
        count = 0 if union_result is None else len(union_result)
        raise Exception("Boolean union did not produce exactly one mesh. Result count: " + str(count))

    final_mesh = union_result[0]
    final_mesh.Vertices.CombineIdentical(True, True)
    final_mesh.Weld(math.pi)
    final_mesh.UnifyNormals()
    final_mesh.Normals.ComputeNormals()
    final_mesh.Compact()

    if not final_mesh.IsValid:
        raise Exception("Boolean-unioned pendant mesh is invalid.")
    if not final_mesh.IsClosed:
        naked = final_mesh.GetNakedEdges()
        naked_count = 0 if naked is None else len(naked)
        raise Exception("Boolean result is not closed. Naked edge curves: " + str(naked_count))

    # Reject disconnected Boolean output even if Rhino reports it as closed.
    components = final_mesh.SplitDisjointPieces()
    component_count = 0 if components is None else len(components)
    if component_count != 1:
        raise Exception("Boolean result contains " + str(component_count) + " disconnected components; expected exactly one.")
    if components:
        for component in components:
            component.Dispose()

    attributes = Rhino.DocObjects.ObjectAttributes()
    attributes.Name = OBJECT_NAME
    object_id = doc.Objects.AddMesh(final_mesh, attributes)
    if object_id == System.Guid.Empty:
        raise Exception("Rhino could not add the integrated pendant mesh.")

    report_path, report = write_report(final_mesh, doc.ModelUnitSystem, scale)
    doc.Views.Redraw()

    try:
        rs.ZoomExtents()
    except:
        pass

    print("----------------------------------------------")
    print("MOON PENDANT V2.3 CREATED")
    print("Object: " + OBJECT_NAME)
    print("Diameter target: " + str(DIAMETER_MM) + " mm")
    print("Front: convex")
    print("Back: flat")
    print("Mesh closed: " + str(final_mesh.IsClosed))
    print("Mesh valid: " + str(final_mesh.IsValid))
    print("Vertices: " + str(final_mesh.Vertices.Count))
    print("Faces: " + str(final_mesh.Faces.Count))
    print("Report: " + report_path)
    print("Bail ring: Boolean-unioned into the pendant mesh.")
    print("Bail overlap setting: " + str(BAIL_CENTER_OUTSET_MM) + " mm (tube radius " + str(BAIL_TUBE_RADIUS_MM) + " mm).")
    print("NOTE: Printability still requires a separate audit.")
    print("----------------------------------------------")


try:
    main()
except Exception as error:
    print("MOON PENDANT V2.3 ERROR: " + str(error))
    import traceback
    traceback.print_exc()
    try:
        import System.Windows.Forms as Forms
        Forms.MessageBox.Show(str(error), "Moon Pendant V2.3")
    except:
        pass
