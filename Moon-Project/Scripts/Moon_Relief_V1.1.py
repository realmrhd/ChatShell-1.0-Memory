
# ============================================================
# MOON PROJECT - RHINO 9
# VERSION 1.1
# Continuous Lunar Relief Mesh
#
# Input:
# F:\Moon-Project\moon_height_16bit.png
# F:\Moon-Project\moon_material_mask.png
# F:\Moon-Project\moon_source_crop.png
#
# Output:
# One editable continuous Rhino Mesh
#
# Units: 200 mm diameter
# ============================================================

import os
import struct
import zlib
import math
import System

import Rhino
import scriptcontext as sc
import rhinoscriptsyntax as rs

from array import array
from System.Drawing import Color


# ------------------------------------------------------------
# 1. SETTINGS
# ------------------------------------------------------------

PROJECT_DIR = r"F:\Moon-Project"

HEIGHT_FILE = os.path.join(
    PROJECT_DIR, "moon_height_16bit.png"
)

MASK_FILE = os.path.join(
    PROJECT_DIR, "moon_material_mask.png"
)

SOURCE_FILE = os.path.join(
    PROJECT_DIR, "moon_source_crop.png"
)

DIAMETER_MM = 200.0

BASE_HEIGHT_MM = 8.0

DETAIL_HEIGHT_MM = 3.0

GRID_SIZE = 350

OBJECT_NAME = "Moon_Relief_First_Mesh"

POLISHED_COLOR = (105, 105, 110)

MATTE_COLOR = (205, 205, 210)


# ------------------------------------------------------------
# 2. PNG READER
# Supports:
# Grayscale 8-bit / 16-bit
# RGB 8-bit / 16-bit
# Grayscale + Alpha
# RGBA
#
# Preserves 16-bit grayscale precision.
# Interlaced PNG is not supported.
# ------------------------------------------------------------

def read_png_gray(path):

    if not os.path.isfile(path):
        raise Exception("File not found:\n" + path)

    with open(path, "rb") as f:
        data = f.read()

    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise Exception("Invalid PNG file:\n" + path)

    pos = 8

    width = 0
    height = 0
    bit_depth = 0
    color_type = 0
    interlace = 0

    idat = []

    while pos < len(data):

        length = struct.unpack(
            ">I", data[pos:pos+4]
        )[0]

        chunk_type = data[pos+4:pos+8]

        chunk_data = data[
            pos+8:pos+8+length
        ]

        if chunk_type == b"IHDR":

            (
                width,
                height,
                bit_depth,
                color_type,
                compression,
                filtering,
                interlace
            ) = struct.unpack(
                ">IIBBBBB", chunk_data
            )

        elif chunk_type == b"IDAT":

            idat.append(chunk_data)

        elif chunk_type == b"IEND":

            break

        pos += length + 12

    if interlace != 0:
        raise Exception(
            "Interlaced PNG is not supported: " + path
        )

    if bit_depth not in (8, 16):
        raise Exception(
            "Unsupported PNG bit depth: " + str(bit_depth)
        )

    channels_map = {
        0: 1,
        2: 3,
        4: 2,
        6: 4
    }

    if color_type not in channels_map:
        raise Exception(
            "Unsupported PNG color type: " + str(color_type)
        )

    channels = channels_map[color_type]

    bytes_per_sample = bit_depth // 8

    bytes_per_pixel = channels * bytes_per_sample

    row_bytes = width * bytes_per_pixel

    compressed = b"".join(idat)

    raw = zlib.decompress(compressed)

    expected = height * (row_bytes + 1)

    if len(raw) != expected:
        raise Exception(
            "Unexpected PNG data size: " + path
        )

    result = array("f")

    previous = bytearray(row_bytes)

    offset = 0

    for y in range(height):

        filter_type = raw[offset]

        offset += 1

        row = bytearray(
            raw[offset:offset+row_bytes]
        )

        offset += row_bytes

        # PNG filter 0: None

        if filter_type == 0:
            pass

        # PNG filter 1: Sub

        elif filter_type == 1:

            for i in range(bytes_per_pixel, row_bytes):

                row[i] = (
                    row[i] + row[i-bytes_per_pixel]
                ) & 255

        # PNG filter 2: Up

        elif filter_type == 2:

            for i in range(row_bytes):

                row[i] = (
                    row[i] + previous[i]
                ) & 255

        # PNG filter 3: Average

        elif filter_type == 3:

            for i in range(row_bytes):

                left = (
                    row[i-bytes_per_pixel]
                    if i >= bytes_per_pixel
                    else 0
                )

                up = previous[i]

                row[i] = (
                    row[i] + ((left + up) // 2)
                ) & 255

        # PNG filter 4: Paeth

        elif filter_type == 4:

            for i in range(row_bytes):

                left = (
                    row[i-bytes_per_pixel]
                    if i >= bytes_per_pixel
                    else 0
                )

                up = previous[i]

                upper_left = (
                    previous[i-bytes_per_pixel]
                    if i >= bytes_per_pixel
                    else 0
                )

                p = left + up - upper_left

                pa = abs(p-left)
                pb = abs(p-up)
                pc = abs(p-upper_left)

                if pa <= pb and pa <= pc:
                    predictor = left

                elif pb <= pc:
                    predictor = up

                else:
                    predictor = upper_left

                row[i] = (
                    row[i] + predictor
                ) & 255

        else:

            raise Exception(
                "Unknown PNG filter: " + str(filter_type)
            )

        # ----------------------------------------------------
        # Decode 8-bit data
        # ----------------------------------------------------

        if bit_depth == 8:

            if color_type == 0:

                for i in range(width):

                    result.append(
                        row[i] / 255.0
                    )

            elif color_type == 4:

                for i in range(width):

                    result.append(
                        row[i*2] / 255.0
                    )

            else:

                for i in range(width):

                    j = i * channels

                    r = row[j]
                    g = row[j+1]
                    b = row[j+2]

                    gray = (
                        0.2126*r +
                        0.7152*g +
                        0.0722*b
                    ) / 255.0

                    result.append(gray)

        # ----------------------------------------------------
        # Decode 16-bit data
        # ----------------------------------------------------

        else:

            if color_type == 0:

                for i in range(width):

                    j = i * 2

                    value = (
                        (row[j] << 8) |
                        row[j+1]
                    )

                    result.append(
                        value / 65535.0
                    )

            elif color_type == 4:

                for i in range(width):

                    j = i * 4

                    value = (
                        (row[j] << 8) |
                        row[j+1]
                    )

                    result.append(
                        value / 65535.0
                    )

            else:

                for i in range(width):

                    j = i * channels * 2

                    r = (
                        (row[j] << 8) |
                        row[j+1]
                    )

                    g = (
                        (row[j+2] << 8) |
                        row[j+3]
                    )

                    b = (
                        (row[j+4] << 8) |
                        row[j+5]
                    )

                    gray = (
                        0.2126*r +
                        0.7152*g +
                        0.0722*b
                    ) / 65535.0

                    result.append(gray)

        previous = row

    return width, height, result, bit_depth


# ------------------------------------------------------------
# 3. IMAGE SAMPLING
# ------------------------------------------------------------

def sample_bilinear(
    img, width, height, x, y
):

    x = max(
        0.0,
        min(width - 1.001, x)
    )

    y = max(
        0.0,
        min(height - 1.001, y)
    )

    x0 = int(x)
    y0 = int(y)

    x1 = min(width - 1, x0 + 1)
    y1 = min(height - 1, y0 + 1)

    fx = x - x0
    fy = y - y0

    a = img[y0*width + x0]
    b = img[y0*width + x1]

    c = img[y1*width + x0]
    d = img[y1*width + x1]

    top = a*(1.0-fx) + b*fx

    bottom = c*(1.0-fx) + d*fx

    return (
        top*(1.0-fy) +
        bottom*fy
    )


def sample_nearest(
    img, width, height, x, y
):

    ix = max(
        0,
        min(width-1, int(round(x)))
    )

    iy = max(
        0,
        min(height-1, int(round(y)))
    )

    return img[iy*width + ix]


# ------------------------------------------------------------
# 4. DETECT MOON BOUNDARY
# ------------------------------------------------------------

def detect_moon_bounds(
    img, width, height
):

    threshold = 0.985

    min_x = width
    min_y = height

    max_x = -1
    max_y = -1

    for y in range(height):

        row_start = y * width

        row_count = 0

        for x in range(width):

            if img[row_start+x] < threshold:

                row_count += 1

        if row_count >= 10:

            min_y = min(min_y, y)
            max_y = max(max_y, y)

    for x in range(width):

        column_count = 0

        for y in range(height):

            if img[y*width+x] < threshold:

                column_count += 1

        if column_count >= 10:

            min_x = min(min_x, x)
            max_x = max(max_x, x)

    if max_x <= min_x or max_y <= min_y:

        raise Exception(
            "Could not detect the moon boundary."
        )

    return min_x, min_y, max_x, max_y


# ------------------------------------------------------------
# 5. LOAD INPUT FILES
# ------------------------------------------------------------

print("")
print("======================================")
print("MOON PROJECT - RHINO 9")
print("VERSION 1.1")
print("======================================")

print("Reading image files...")

sw, sh, source, source_depth = read_png_gray(
    SOURCE_FILE
)

hw, hh, height_map, height_depth = read_png_gray(
    HEIGHT_FILE
)

mw, mh, material_map, mask_depth = read_png_gray(
    MASK_FILE
)

print(
    "Source image: %s x %s, %s-bit"
    % (sw, sh, source_depth)
)

print(
    "Height map: %s x %s, %s-bit"
    % (hw, hh, height_depth)
)

print(
    "Material map: %s x %s, %s-bit"
    % (mw, mh, mask_depth)
)

if min(sw, sh, hw, hh, mw, mh) < 10:

    raise Exception(
        "An input image is too small."
    )


# ------------------------------------------------------------
# 6. DETECT LUNAR DISK
# ------------------------------------------------------------

print("Detecting lunar boundary...")

bx0, by0, bx1, by1 = detect_moon_bounds(
    source, sw, sh
)

center_x = (bx0 + bx1) / 2.0

center_y = (by0 + by1) / 2.0

radius_x = (bx1 - bx0) / 2.0

radius_y = (by1 - by0) / 2.0

if radius_x <= 0 or radius_y <= 0:

    raise Exception(
        "Invalid detected moon radius."
    )

print(
    "Moon boundary: X %s-%s, Y %s-%s"
    % (bx0, bx1, by0, by1)
)


# ------------------------------------------------------------
# 7. ANALYZE HEIGHT MAP
# ------------------------------------------------------------

print("Analyzing height map...")

height_samples = []

for y in range(0, sh, 4):

    py = (
        (y / float(sh-1)) *
        (hh-1)
    )

    for x in range(0, sw, 4):

        u = (x - center_x) / radius_x

        v = (y - center_y) / radius_y

        if u*u + v*v <= 1.0:

            px = (
                (x / float(sw-1)) *
                (hw-1)
            )

            value = sample_nearest(
                height_map,
                hw,
                hh,
                px,
                py
            )

            height_samples.append(value)

if len(height_samples) < 100:

    raise Exception(
        "Not enough valid height-map samples."
    )

height_samples.sort()

low_index = int(
    len(height_samples) * 0.02
)

high_index = int(
    len(height_samples) * 0.98
)

height_low = height_samples[low_index]

height_high = height_samples[high_index]

del height_samples

if height_high <= height_low:

    raise Exception(
        "Height map has insufficient contrast."
    )

print(
    "Height range: %.6f - %.6f"
    % (height_low, height_high)
)


# ------------------------------------------------------------
# 8. DOCUMENT UNITS
# ------------------------------------------------------------

doc = Rhino.RhinoDoc.ActiveDoc

if doc is None:

    raise Exception(
        "No active Rhino document."
    )

unit_scale = Rhino.RhinoMath.UnitScale(
    Rhino.UnitSystem.Millimeters,
    doc.ModelUnitSystem
)

diameter = DIAMETER_MM * unit_scale

radius = diameter / 2.0

base_height = BASE_HEIGHT_MM * unit_scale

detail_height = DETAIL_HEIGHT_MM * unit_scale

print(
    "Document units: " +
    str(doc.ModelUnitSystem)
)


# ------------------------------------------------------------
# 9. CREATE MESH VERTICES
# ------------------------------------------------------------

print("Building mesh vertices...")

mesh = Rhino.Geometry.Mesh()

grid = max(
    50,
    min(GRID_SIZE, min(hw, hh)-1)
)

indices = []

for j in range(grid+1):

    indices.append(
        [-1] * (grid+1)
    )

step = 2.0 / grid

for j in range(grid+1):

    v = 1.0 - j * step

    for i in range(grid+1):

        u = -1.0 + i * step

        r2 = u*u + v*v

        if r2 > 1.0:

            continue

        sx = center_x + u * radius_x

        sy = center_y - v * radius_y

        px = (
            (sx / float(sw-1)) *
            (hw-1)
        )

        py = (
            (sy / float(sh-1)) *
            (hh-1)
        )

        mx = (
            (sx / float(sw-1)) *
            (mw-1)
        )

        my = (
            (sy / float(sh-1)) *
            (mh-1)
        )

        raw_height = sample_bilinear(
            height_map,
            hw,
            hh,
            px,
            py
        )

        normalized = (
            (raw_height-height_low) /
            (height_high-height_low)
        )

        normalized = max(
            0.0,
            min(1.0, normalized)
        )

        # Convex base

        dome = (
            base_height *
            (1.0-r2)
        )

        # Lunar relief

        relief = (
            detail_height *
            normalized *
            (1.0-r2)
        )

        z = dome + relief

        x_mm = u * radius

        y_mm = v * radius

        vertex = Rhino.Geometry.Point3d(
            x_mm,
            y_mm,
            z
        )

        vertex_index = mesh.Vertices.Add(
            vertex
        )

        indices[j][i] = vertex_index

        # Material preview colors

        mask_value = sample_nearest(
            material_map,
            mw,
            mh,
            mx,
            my
        )

        if mask_value >= 0.5:

            rgb = MATTE_COLOR

        else:

            rgb = POLISHED_COLOR

        mesh.VertexColors.Add(
            Color.FromArgb(
                rgb[0],
                rgb[1],
                rgb[2]
            )
        )

    if j % 25 == 0:

        print(
            "Vertex rows: %s / %s"
            % (j, grid)
        )


# ------------------------------------------------------------
# 10. CREATE MESH FACES
# IMPORTANT:
# RhinoCommon uses AddFace, not Add.
# ------------------------------------------------------------

print("Creating mesh faces...")

face_count = 0

for j in range(grid):

    for i in range(grid):

        corners = [
            indices[j][i],
            indices[j+1][i],
            indices[j+1][i+1],
            indices[j][i+1]
        ]

        valid = [
            index
            for index in corners
            if index >= 0
        ]

        if len(valid) == 4:

            mesh.Faces.AddFace(
                corners[0],
                corners[1],
                corners[2],
                corners[3]
            )

            face_count += 1

        elif len(valid) == 3:

            mesh.Faces.AddFace(
                valid[0],
                valid[1],
                valid[2]
            )

            face_count += 1


# ------------------------------------------------------------
# 11. FINALIZE MESH
# ------------------------------------------------------------

print("Finalizing mesh...")

mesh.Normals.ComputeNormals()

mesh.Compact()

if not mesh.IsValid:

    raise Exception(
        "Rhino reports that the generated mesh is invalid."
    )

if mesh.Vertices.Count == 0:

    raise Exception(
        "Mesh contains no vertices."
    )

if mesh.Faces.Count == 0:

    raise Exception(
        "Mesh contains no faces."
    )


# ------------------------------------------------------------
# 12. ADD MESH TO DOCUMENT
# ------------------------------------------------------------

print("Adding mesh to Rhino document...")

attributes = Rhino.DocObjects.ObjectAttributes()

attributes.Name = OBJECT_NAME

object_id = doc.Objects.AddMesh(
    mesh,
    attributes
)

if object_id == System.Guid.Empty:

    raise Exception(
        "Rhino could not add the mesh."
    )

doc.Views.Redraw()


# ------------------------------------------------------------
# 13. REPORT
# ------------------------------------------------------------

print("")
print("======================================")
print("MOON MESH CREATED")
print("======================================")

print("Object name: " + OBJECT_NAME)

print("Object ID: " + str(object_id))

print(
    "Vertices: " +
    str(mesh.Vertices.Count)
)

print(
    "Faces: " +
    str(mesh.Faces.Count)
)

print(
    "Diameter: %.2f mm"
    % DIAMETER_MM
)

print(
    "Base convex height: %.2f mm"
    % BASE_HEIGHT_MM
)

print(
    "Detail contribution: %.2f mm"
    % DETAIL_HEIGHT_MM
)

print(
    "Height map input precision: %s-bit"
    % height_depth
)

print("")
print("IMPORTANT:")
print("- One continuous surface mesh.")
print("- Editable Rhino geometry.")
print("- Preview colors indicate material regions.")
print("- No casting thickness yet.")
print("- Not a closed solid.")
print("======================================")

try:

    rs.ZoomExtents()

except Exception as zoom_error:

    print(
        "Zoom warning: " + str(zoom_error)
    )

doc.Views.Redraw()

print("DONE.")