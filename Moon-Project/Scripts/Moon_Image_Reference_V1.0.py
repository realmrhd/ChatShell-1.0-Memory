# -*- coding: utf-8 -*-
# MOON PROJECT - RHINO 9
# VERSION 1.0 - SOURCE IMAGE REFERENCE FRAME
# Confirmed by user in Rhino 9 Python 3 Script Editor on 2026-12-18.
# Creates a 200 mm square image frame centered on World XY.
# The active Rhino document may use centimeters; dimensions are converted.

import Rhino
import Rhino.Geometry as rg
import scriptcontext as sc
import System
import os

IMAGE_PATH = r"F:\\Moon-Project\\moon_source_crop.png"
OBJECT_NAME = "MOON_IMAGE_REFERENCE"
DIAMETER_MM = 200.0

if not os.path.isfile(IMAGE_PATH):
    raise Exception("Image not found: " + IMAGE_PATH)

diameter = Rhino.RhinoMath.UnitScale(
    Rhino.UnitSystem.Millimeters,
    sc.doc.ModelUnitSystem
) * DIAMETER_MM

# Remove only the previous reference frame with this exact name.
for obj in list(sc.doc.Objects):
    if obj.Name == OBJECT_NAME:
        sc.doc.Objects.Delete(obj, True)

plane = rg.Plane.WorldXY
plane.Origin = rg.Point3d(-diameter / 2.0, -diameter / 2.0, 0.0)

image_id = sc.doc.Objects.AddPictureFrame(
    plane,
    IMAGE_PATH,
    False,
    diameter,
    diameter,
    True,
    True
)

if image_id == System.Guid.Empty:
    raise Exception("Picture frame creation failed.")

obj = sc.doc.Objects.FindId(image_id)
obj.Attributes.Name = OBJECT_NAME
obj.CommitChanges()

sc.doc.Views.Redraw()

print("SUCCESS: Moon image inserted.")
print("Reference diameter: 200 mm")
print("Document units: " + str(sc.doc.ModelUnitSystem))
