# ============================================================
# MOON PROJECT - RHINO 9
# VERSION 1.2 - RADIAL LUNAR RELIEF + EJECTA RAY PROTOTYPE
#
# Based on V1.1, preserving its 16-bit PNG reader concept.
# Main changes:
# - Exact circular polar mesh topology (no square-grid cut edge)
# - Higher, configurable mesh density
# - Automatic crater candidate and radial-ray analysis from source
# - Rays become height contributions integrated into the same mesh
# - Per-vertex polished/matte preview colors
#
# IMPORTANT:
# This is an algorithmic prototype. It has NOT yet been run in Rhino.
# Review output visually before using it for fabrication.
# ============================================================

import os
import struct
import zlib
import math
import System
import Rhino
import rhinoscriptsyntax as rs
from array import array
from System.Drawing import Color

# --------------------------- SETTINGS -------------------------

PROJECT_DIR = r"F:\Moon-Project"
HEIGHT_FILE = os.path.join(PROJECT_DIR, "moon_height_16bit.png")
MASK_FILE = os.path.join(PROJECT_DIR, "moon_material_mask.png")
SOURCE_FILE = os.path.join(PROJECT_DIR, "moon_source_crop.png")

DIAMETER_MM = 200.0
BASE_HEIGHT_MM = 8.0
DETAIL_HEIGHT_MM = 3.0

# 540 x 260 ~= 140k surface vertices. Reduce if Rhino is slow.
ANGULAR_SEGMENTS = 540
RADIAL_RINGS = 260

# Ejecta relief settings (millimetres)
RAY_PEAK_MM = 0.55
RAY_MIN_WIDTH_MM = 0.55
RAY_MAX_WIDTH_MM = 1.25
MAX_CRATERS = 18
MAX_RAYS_PER_CRATER = 5

OBJECT_NAME = "Moon_Relief_V1_2"
POLISHED_COLOR = (105, 105, 110)
MATTE_COLOR = (205, 205, 210)

# --------------------------- PNG READER -----------------------
# Supports non-interlaced grayscale/RGB/GA/RGBA PNG, 8/16 bit.
# 16-bit channels remain normalized from their full 0..65535 range.

def read_png_gray(path):
    if not os.path.isfile(path):
        raise Exception("File not found:\n" + path)

    with open(path, "rb") as f:
        data = f.read()

    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise Exception("Invalid PNG file:\n" + path)

    pos = 8
    width = height = bit_depth = color_type = interlace = 0
    idat = []

    while pos + 12 <= len(data):
        length = struct.unpack(">I", data[pos:pos+4])[0]
        chunk_type = data[pos+4:pos+8]
        chunk_data = data[pos+8:pos+8+length]

        if chunk_type == b"IHDR":
            (width, height, bit_depth, color_type,
             compression, filtering, interlace) = struct.unpack(
                ">IIBBBBB", chunk_data)
        elif chunk_type == b"IDAT":
            idat.append(chunk_data)
        elif chunk_type == b"IEND":
            break
        pos += length + 12

    if interlace != 0:
        raise Exception("Interlaced PNG is not supported: " + path)
    if bit_depth not in (8, 16):
        raise Exception("Unsupported PNG bit depth: " + str(bit_depth))

    channels_map = {0: 1, 2: 3, 4: 2, 6: 4}
    if color_type not in channels_map:
        raise Exception("Unsupported PNG color type: " + str(color_type))

    channels = channels_map[color_type]
    bps = bit_depth // 8
    bpp = channels * bps
    row_bytes = width * bpp
    raw = zlib.decompress(b"".join(idat))
    if len(raw) != height * (row_bytes + 1):
        raise Exception("Unexpected PNG data size: " + path)

    result = array("f")
    previous = bytearray(row_bytes)
    offset = 0

    for y in range(height):
        ft = raw[offset]
        offset += 1
        row = bytearray(raw[offset:offset+row_bytes])
        offset += row_bytes

        if ft == 1:
            for i in range(bpp, row_bytes):
                row[i] = (row[i] + row[i-bpp]) & 255
        elif ft == 2:
            for i in range(row_bytes):
                row[i] = (row[i] + previous[i]) & 255
        elif ft == 3:
            for i in range(row_bytes):
                left = row[i-bpp] if i >= bpp else 0
                row[i] = (row[i] + ((left + previous[i]) // 2)) & 255
        elif ft == 4:
            for i in range(row_bytes):
                a = row[i-bpp] if i >= bpp else 0
                b = previous[i]
                c = previous[i-bpp] if i >= bpp else 0
                p = a + b - c
                pa, pb, pc = abs(p-a), abs(p-b), abs(p-c)
                predictor = a if pa <= pb and pa <= pc else (b if pb <= pc else c)
                row[i] = (row[i] + predictor) & 255
        elif ft != 0:
            raise Exception("Unknown PNG filter: " + str(ft))

        if bit_depth == 8:
            if color_type == 0:
                for i in range(width):
                    result.append(row[i] / 255.0)
            elif color_type == 4:
                for i in range(width):
                    result.append(row[i*2] / 255.0)
            else:
                for i in range(width):
                    j = i * channels
                    result.append((0.2126*row[j] + 0.7152*row[j+1] +
                                   0.0722*row[j+2]) / 255.0)
        else:
            if color_type == 0:
                for i in range(width):
                    j = i * 2
                    result.append(((row[j] << 8) | row[j+1]) / 65535.0)
            elif color_type == 4:
                for i in range(width):
                    j = i * 4
                    result.append(((row[j] << 8) | row[j+1]) / 65535.0)
            else:
                for i in range(width):
                    j = i * channels * 2
                    r = (row[j] << 8) | row[j+1]
                    g = (row[j+2] << 8) | row[j+3]
                    b = (row[j+4] << 8) | row[j+5]
                    result.append((0.2126*r + 0.7152*g + 0.0722*b) / 65535.0)
        previous = row

    return width, height, result, bit_depth

# --------------------------- SAMPLING -------------------------

def sample_bilinear(img, width, height, x, y):
    x = max(0.0, min(width - 1.001, x))
    y = max(0.0, min(height - 1.001, y))
    x0, y0 = int(x), int(y)
    x1, y1 = min(width-1, x0+1), min(height-1, y0+1)
    fx, fy = x-x0, y-y0
    a = img[y0*width+x0]
    b = img[y0*width+x1]
    c = img[y1*width+x0]
    d = img[y1*width+x1]
    return (a*(1-fx)+b*fx)*(1-fy) + (c*(1-fx)+d*fx)*fy

def sample_nearest(img, width, height, x, y):
    ix = max(0, min(width-1, int(round(x))))
    iy = max(0, min(height-1, int(round(y))))
    return img[iy*width+ix]

def detect_moon_bounds(img, width, height):
    threshold = 0.985
    min_x, min_y, max_x, max_y = width, height, -1, -1
    for y in range(height):
        start = y * width
        count = 0
        for x in range(width):
            if img[start+x] < threshold:
                count += 1
        if count >= 10:
            min_y, max_y = min(min_y, y), max(max_y, y)
    for x in range(width):
        count = 0
        for y in range(height):
            if img[y*width+x] < threshold:
                count += 1
        if count >= 10:
            min_x, max_x = min(min_x, x), max(max_x, x)
    if max_x <= min_x or max_y <= min_y:
        raise Exception("Could not detect the lunar disk boundary.")
    return min_x, min_y, max_x, max_y

# ---------------------- CRATER / RAY ANALYSIS -----------------
# Detects dark crater-like centers against a surrounding annulus.
# Then scores outward directions by comparing a bright center trace
# with two adjacent side traces. Only strongest directions are kept.
# This is a heuristic; visual review is mandatory.

def analyze_craters_and_rays(source, sw, sh, bounds):
    bx0, by0, bx1, by1 = bounds
    cx, cy = (bx0+bx1)*0.5, (by0+by1)*0.5
    rx, ry = (bx1-bx0)*0.5, (by1-by0)*0.5
    scale = min(rx, ry)
    step = max(3, int(scale / 180.0))
    candidates = []

    # Coarse scan for dark pits with a brighter surrounding ring.
    for y in range(int(cy-scale*0.88), int(cy+scale*0.88), step):
        if y < 12 or y >= sh-12:
            continue
        for x in range(int(cx-scale*0.88), int(cx+scale*0.88), step):
            if x < 12 or x >= sw-12:
                continue
            u, v = (x-cx)/rx, (cy-y)/ry
            if u*u+v*v > 0.88*0.88:
                continue
            center = sample_nearest(source, sw, sh, x, y)
            ring = 0.0
            count = 0
            for k in range(16):
                a = (2.0*math.pi*k)/16.0
                rr = scale * 0.018
                ring += sample_bilinear(source, sw, sh,
                                        x+math.cos(a)*rr,
                                        y+math.sin(a)*rr)
                count += 1
            prominence = ring/count - center
            if prominence > 0.035:
                candidates.append((prominence, x, y))

    candidates.sort(reverse=True)
    selected = []
    min_sep = scale * 0.045
    for score, x, y in candidates:
        good = True
        for old in selected:
            dx, dy = x-old[1], y-old[2]
            if dx*dx+dy*dy < min_sep*min_sep:
                good = False
                break
        if good:
            selected.append((score, x, y))
        if len(selected) >= MAX_CRATERS:
            break

    rays = []
    for crater_index, item in enumerate(selected):
        score, x, y = item
        # Estimate crater radius in source pixels from the moon scale.
        crater_r = scale * 0.018
        directional = []

        for ai in range(36):
            angle = ai * (2.0*math.pi/36.0)
            line_sum = 0.0
            side_sum = 0.0
            samples = 0
            for si in range(1, 13):
                dist = crater_r * (1.35 + si*0.34)
                px = x + math.cos(angle)*dist
                py = y + math.sin(angle)*dist
                if px < 2 or py < 2 or px >= sw-2 or py >= sh-2:
                    continue
                u, v = (px-cx)/rx, (cy-py)/ry
                if u*u+v*v >= 0.985:
                    continue
                center_val = sample_bilinear(source, sw, sh, px, py)
                side = crater_r * 0.22
                side_a = sample_bilinear(source, sw, sh,
                                          px-math.sin(angle)*side,
                                          py+math.cos(angle)*side)
                side_b = sample_bilinear(source, sw, sh,
                                          px+math.sin(angle)*side,
                                          py-math.cos(angle)*side)
                line_sum += center_val
                side_sum += (side_a+side_b)*0.5
                samples += 1
            if samples >= 6:
                directional.append((line_sum/samples-side_sum/samples, angle))

        directional.sort(reverse=True)
        chosen = []
        for strength, angle in directional:
            if strength < 0.008:
                continue
            separated = True
            for old_strength, old_angle in chosen:
                delta = abs((angle-old_angle+math.pi)%(2*math.pi)-math.pi)
                if delta < math.radians(35):
                    separated = False
                    break
            if separated:
                chosen.append((strength, angle))
            if len(chosen) >= MAX_RAYS_PER_CRATER:
                break

        # Convert image coordinates into model coordinates (Y is inverted).
        model_x = ((x-cx)/rx) * (DIAMETER_MM*0.5)
        model_y = ((cy-y)/ry) * (DIAMETER_MM*0.5)
        for strength, image_angle in chosen:
            model_angle = -image_angle
            length = min(32.0, max(10.0, scale*0.035))
            width = max(RAY_MIN_WIDTH_MM,
                        min(RAY_MAX_WIDTH_MM, 0.45 + strength*8.0))
            amp = min(RAY_PEAK_MM, 0.22 + strength*3.0)
            rays.append((model_x, model_y, model_angle, length, width, amp))

    return selected, rays

def ray_height(x, y, rays):
    total = 0.0
    for cx, cy, angle, length, width, amp in rays:
        dx, dy = x-cx, y-cy
        along = dx*math.cos(angle) + dy*math.sin(angle)
        if along <= 0.0 or along >= length:
            continue
        side_offset = -dx*math.sin(angle) + dy*math.cos(angle)
        # A small deterministic meander keeps ejecta ridges from looking
        # like perfectly machined straight spokes.
        bend = width*0.32*math.sin(2.4*math.pi*along/length + angle*2.7)
        across = abs(side_offset-bend)
        if across > width*2.8:
            continue
        # Highest shortly beyond the crater rim, then progressively fades.
        rise = 1.0 - math.exp(-along/(length*0.025))
        fade = math.exp(-2.2*along/length)
        taper = rise*fade
        profile = math.exp(-0.5*(across/width)**2)
        total += amp * taper * profile
    return min(RAY_PEAK_MM*1.6, total)

# --------------------------- MAIN -----------------------------

print("")
print("==============================================")
print("MOON PROJECT - RHINO 9 - VERSION 1.2")
print("Polar mesh + crater-guided ejecta-ray relief")
print("==============================================")

print("Reading source, height and material maps...")
sw, sh, source, source_depth = read_png_gray(SOURCE_FILE)
hw, hh, height_map, height_depth = read_png_gray(HEIGHT_FILE)
mw, mh, material_map, mask_depth = read_png_gray(MASK_FILE)

if min(sw, sh, hw, hh, mw, mh) < 10:
    raise Exception("One or more input maps are too small.")

bounds = detect_moon_bounds(source, sw, sh)
bx0, by0, bx1, by1 = bounds
center_x, center_y = (bx0+bx1)*0.5, (by0+by1)*0.5
radius_x, radius_y = (bx1-bx0)*0.5, (by1-by0)*0.5

print("Detected disk: %s x %s" % (bx1-bx0, by1-by0))
print("Analyzing crater candidates and radial rays...")
craters, rays = analyze_craters_and_rays(source, sw, sh, bounds)
print("Crater candidates retained: %s" % len(craters))
print("Ray ridges generated: %s" % len(rays))

# Robust percentile range for height normalization.
print("Sampling height distribution...")
samples = []
for y in range(0, sh, 5):
    for x in range(0, sw, 5):
        u, v = (x-center_x)/radius_x, (center_y-y)/radius_y
        if u*u+v*v <= 1.0:
            px = (x/float(sw-1))*(hw-1)
            py = (y/float(sh-1))*(hh-1)
            samples.append(sample_nearest(height_map, hw, hh, px, py))
if len(samples) < 100:
    raise Exception("Not enough valid height-map samples.")
samples.sort()
height_low = samples[int(len(samples)*0.02)]
height_high = samples[min(len(samples)-1, int(len(samples)*0.98))]
del samples
if height_high <= height_low:
    raise Exception("Height map has insufficient contrast.")

doc = Rhino.RhinoDoc.ActiveDoc
if doc is None:
    raise Exception("No active Rhino document.")
unit_scale = Rhino.RhinoMath.UnitScale(Rhino.UnitSystem.Millimeters,
                                       doc.ModelUnitSystem)
radius_mm = (DIAMETER_MM*unit_scale)*0.5
base_height = BASE_HEIGHT_MM*unit_scale
detail_height = DETAIL_HEIGHT_MM*unit_scale

# Ray analysis is expressed in millimetres. Convert all ray dimensions
# to the active Rhino document units before sampling the mesh.
rays = [(cx*unit_scale, cy*unit_scale, angle,
         length*unit_scale, width*unit_scale, amp*unit_scale)
        for cx, cy, angle, length, width, amp in rays]

mesh = Rhino.Geometry.Mesh()
center_hp_x = (center_x/float(sw-1))*(hw-1)
center_hp_y = (center_y/float(sh-1))*(hh-1)
center_raw = sample_bilinear(height_map, hw, hh, center_hp_x, center_hp_y)
center_norm = max(0.0, min(1.0, (center_raw-height_low)/(height_high-height_low)))
center_z = base_height + detail_height*center_norm
center_index = mesh.Vertices.Add(Rhino.Geometry.Point3d(0, 0, center_z))
mesh.VertexColors.Add(Color.FromArgb(MATTE_COLOR[0], MATTE_COLOR[1], MATTE_COLOR[2]))

# One center vertex, then complete circular rings. This gives an exact
# circular perimeter and avoids the square-grid boundary artifacts of V1.1.
ring_indices = []
for ri in range(1, RADIAL_RINGS+1):
    r = float(ri)/RADIAL_RINGS
    current = []
    for ai in range(ANGULAR_SEGMENTS):
        angle = 2.0*math.pi*ai/ANGULAR_SEGMENTS
        u, v = r*math.cos(angle), r*math.sin(angle)

        sx = center_x + u*radius_x
        sy = center_y - v*radius_y
        hp_x = (sx/float(sw-1))*(hw-1)
        hp_y = (sy/float(sh-1))*(hh-1)
        mp_x = (sx/float(sw-1))*(mw-1)
        mp_y = (sy/float(sh-1))*(mh-1)

        raw = sample_bilinear(height_map, hw, hh, hp_x, hp_y)
        norm = max(0.0, min(1.0, (raw-height_low)/(height_high-height_low)))
        dome = base_height*(1.0-r*r)
        relief = detail_height*norm*(1.0-r*r)

        x_mm, y_mm = u*radius_mm, v*radius_mm
        ejecta = ray_height(x_mm, y_mm, rays)
        # Rays are softly attenuated near the outer disk edge.
        edge_fade = max(0.0, min(1.0, (1.0-r)/0.07))
        z = dome + relief + ejecta*edge_fade

        idx = mesh.Vertices.Add(Rhino.Geometry.Point3d(x_mm, y_mm, z))
        current.append(idx)

        mask = sample_nearest(material_map, mw, mh, mp_x, mp_y)
        rgb = MATTE_COLOR if mask >= 0.5 else POLISHED_COLOR
        mesh.VertexColors.Add(Color.FromArgb(rgb[0], rgb[1], rgb[2]))

    ring_indices.append(current)
    if ri % 20 == 0:
        print("Radial rings: %s / %s" % (ri, RADIAL_RINGS))

print("Creating continuous polar mesh faces...")
first = ring_indices[0]
for ai in range(ANGULAR_SEGMENTS):
    nxt = (ai+1) % ANGULAR_SEGMENTS
    mesh.Faces.AddFace(center_index, first[ai], first[nxt])

for ri in range(1, RADIAL_RINGS):
    inner = ring_indices[ri-1]
    outer = ring_indices[ri]
    for ai in range(ANGULAR_SEGMENTS):
        nxt = (ai+1) % ANGULAR_SEGMENTS
        mesh.Faces.AddFace(inner[ai], outer[ai], outer[nxt], inner[nxt])

print("Computing normals and validating mesh...")
mesh.Normals.ComputeNormals()
mesh.Compact()
if not mesh.IsValid:
    raise Exception("Rhino reports that the generated mesh is invalid.")
if mesh.Vertices.Count == 0 or mesh.Faces.Count == 0:
    raise Exception("Mesh generation returned no geometry.")

attrs = Rhino.DocObjects.ObjectAttributes()
attrs.Name = OBJECT_NAME
object_id = doc.Objects.AddMesh(mesh, attrs)
if object_id == System.Guid.Empty:
    raise Exception("Rhino could not add the mesh to the document.")

doc.Views.Redraw()
try:
    rs.ZoomExtents()
except Exception as zoom_error:
    print("Zoom warning: " + str(zoom_error))

print("")
print("==============================================")
print("MOON V1.2 MESH CREATED")
print("Object: " + OBJECT_NAME)
print("Object ID: " + str(object_id))
print("Vertices: %s" % mesh.Vertices.Count)
print("Faces: %s" % mesh.Faces.Count)
print("Diameter: %.2f mm" % DIAMETER_MM)
print("Base convex height: %.2f mm" % BASE_HEIGHT_MM)
print("Image relief contribution: %.2f mm" % DETAIL_HEIGHT_MM)
print("Height map precision: %s-bit" % height_depth)
print("Crater candidates: %s" % len(craters))
print("Ejecta ray ridges: %s" % len(rays))
print("One connected surface mesh; open back; not a closed solid.")
print("Preview colors only; final physical material assignment pending.")
print("IMPORTANT: inspect ray placement and crater detection in Rhino.")
print("==============================================")
print("DONE.")
