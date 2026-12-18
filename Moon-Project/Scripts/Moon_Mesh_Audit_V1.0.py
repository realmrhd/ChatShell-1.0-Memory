# ============================================================
# MOON PROJECT - RHINO 9
# MESH TOPOLOGY AUDIT - VERSION 1.0
#
# Purpose:
# Audit the selected Moon relief mesh after generation.
# This script does NOT repair or modify the mesh.
#
# Expected V1.2 polar-disk topology:
# - One connected open disk surface
# - Euler characteristic = 1
# - Boundary edges = ANGULAR_SEGMENTS (normally 540)
# - Non-manifold edges = 0
# - No zero-area faces
# - Face normals should point generally upward (+Z)
#
# Output:
# F:\Moon-Project\Reports\Moon_Mesh_Audit_*.txt
# F:\Moon-Project\Reports\Moon_Mesh_Audit_*.json
# ============================================================

import os
import json
import datetime
import Rhino
import rhinoscriptsyntax as rs

EXPECTED_ANGULAR_SEGMENTS = 540
EXPECTED_EULER_CHARACTERISTIC = 1
EXPECTED_BOUNDARY_EDGES = EXPECTED_ANGULAR_SEGMENTS
PROJECT_DIR = r"F:\Moon-Project"
REPORT_DIR = os.path.join(PROJECT_DIR, "Reports")


def get_selected_mesh():
    object_id = rs.GetObject(
        "Select the Moon relief mesh to audit",
        rs.filter.mesh,
        preselect=True,
        select=False
    )
    if not object_id:
        return None, None

    doc = Rhino.RhinoDoc.ActiveDoc
    rhino_object = doc.Objects.FindId(object_id)
    if rhino_object is None:
        raise Exception("The selected Rhino object could not be found.")

    geometry = rhino_object.Geometry
    if not isinstance(geometry, Rhino.Geometry.Mesh):
        raise Exception("The selected object is not a Mesh.")

    return rhino_object, geometry


def triangle_area(a, b, c):
    ab = b - a
    ac = c - a
    cross = Rhino.Geometry.Vector3d.CrossProduct(ab, ac)
    return 0.5 * cross.Length


def face_area(mesh, face):
    a = mesh.Vertices.Point3dAt(face.A)
    b = mesh.Vertices.Point3dAt(face.B)
    c = mesh.Vertices.Point3dAt(face.C)

    area = triangle_area(a, b, c)
    if face.IsQuad:
        d = mesh.Vertices.Point3dAt(face.D)
        area += triangle_area(a, c, d)
    return area


def audit_mesh(mesh, object_name):
    mesh_topology = mesh.TopologyEdges
    topology_vertex_count = mesh.TopologyVertices.Count
    topology_edge_count = mesh_topology.Count
    face_count = mesh.Faces.Count

    boundary_edges = 0
    nonmanifold_edges = 0
    isolated_edges = 0
    face_adjacency = [[] for _ in range(face_count)]

    for edge_index in range(topology_edge_count):
        connected_faces = mesh_topology.GetConnectedFaces(edge_index)
        face_use_count = len(connected_faces)

        if face_use_count == 1:
            boundary_edges += 1
        elif face_use_count == 0:
            isolated_edges += 1
        elif face_use_count > 2:
            nonmanifold_edges += 1

        if face_use_count == 2:
            face_a, face_b = connected_faces[0], connected_faces[1]
            face_adjacency[face_a].append(face_b)
            face_adjacency[face_b].append(face_a)

    visited_faces = set()
    connected_components = 0
    for start_face in range(face_count):
        if start_face in visited_faces:
            continue
        connected_components += 1
        stack = [start_face]
        visited_faces.add(start_face)
        while stack:
            current_face = stack.pop()
            for neighbor in face_adjacency[current_face]:
                if neighbor not in visited_faces:
                    visited_faces.add(neighbor)
                    stack.append(neighbor)

    euler_characteristic = (
        topology_vertex_count - topology_edge_count + face_count
    )

    mesh.FaceNormals.ComputeFaceNormals()
    downward_faces = 0
    for face_index in range(face_count):
        if mesh.FaceNormals[face_index].Z < 0.0:
            downward_faces += 1

    bbox = mesh.GetBoundingBox(True)
    dimensions = {
        "x": bbox.Max.X - bbox.Min.X,
        "y": bbox.Max.Y - bbox.Min.Y,
        "z": bbox.Max.Z - bbox.Min.Z
    }

    diagonal = bbox.Diagonal.Length
    area_tolerance = max(1e-18, diagonal * diagonal * 1e-12)
    zero_area_faces = 0
    minimum_face_area = None

    for face_index in range(face_count):
        area = face_area(mesh, mesh.Faces[face_index])
        if minimum_face_area is None or area < minimum_face_area:
            minimum_face_area = area
        if area <= area_tolerance:
            zero_area_faces += 1

    checks = {
        "mesh_is_valid": bool(mesh.IsValid),
        "euler_characteristic_is_one": (
            euler_characteristic == EXPECTED_EULER_CHARACTERISTIC
        ),
        "boundary_edge_count_matches_expected": (
            boundary_edges == EXPECTED_BOUNDARY_EDGES
        ),
        "one_connected_component": connected_components == 1,
        "no_nonmanifold_edges": nonmanifold_edges == 0,
        "no_isolated_edges": isolated_edges == 0,
        "no_zero_area_faces": zero_area_faces == 0,
        "no_downward_faces": downward_faces == 0
    }

    result = {
        "audit_version": "1.0",
        "timestamp_local": datetime.datetime.now().isoformat(),
        "object_name": object_name,
        "expected_topology": {
            "surface_type": "single open disk",
            "euler_characteristic": EXPECTED_EULER_CHARACTERISTIC,
            "boundary_edges": EXPECTED_BOUNDARY_EDGES
        },
        "counts": {
            "mesh_vertices": mesh.Vertices.Count,
            "topology_vertices": topology_vertex_count,
            "topology_edges": topology_edge_count,
            "faces": face_count,
            "boundary_edges": boundary_edges,
            "nonmanifold_edges": nonmanifold_edges,
            "isolated_edges": isolated_edges,
            "connected_components": connected_components,
            "downward_faces": downward_faces,
            "zero_area_faces": zero_area_faces
        },
        "euler_characteristic": euler_characteristic,
        "dimensions_document_units": dimensions,
        "minimum_face_area_document_units_squared": minimum_face_area,
        "area_tolerance": area_tolerance,
        "checks": checks,
        "all_checks_passed": all(checks.values()),
        "notes": [
            "This is a topology and basic face-area audit, not a solid-validity certificate.",
            "An open boundary is expected for the current front-surface prototype.",
            "This script does not test self-intersections, thickness, casting suitability, or repair geometry.",
            "A boundary-edge count of 540 is expected only for the untrimmed V1.2 polar disk.",
            "Connected components are counted by face adjacency across two-face topology edges."
        ]
    }
    return result


def write_reports(result):
    if not os.path.isdir(REPORT_DIR):
        os.makedirs(REPORT_DIR)

    stamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    base_name = "Moon_Mesh_Audit_" + stamp
    json_path = os.path.join(REPORT_DIR, base_name + ".json")
    text_path = os.path.join(REPORT_DIR, base_name + ".txt")

    with open(json_path, "w") as report_file:
        json.dump(result, report_file, indent=2, sort_keys=True)

    lines = []
    lines.append("MOON PROJECT - MESH TOPOLOGY AUDIT 1.0")
    lines.append("Object: " + str(result["object_name"]))
    lines.append("Timestamp: " + result["timestamp_local"])
    lines.append("")
    lines.append("COUNTS")
    for key, value in result["counts"].items():
        lines.append("  {0}: {1}".format(key, value))
    lines.append("")
    lines.append("Euler characteristic: {0}".format(
        result["euler_characteristic"]))
    lines.append("Dimensions (document units): {0}".format(
        result["dimensions_document_units"]))
    lines.append("")
    lines.append("CHECKS")
    for key, value in result["checks"].items():
        lines.append("  {0}: {1}".format(
            key, "PASS" if value else "FAIL"))
    lines.append("")
    lines.append("OVERALL: " + (
        "PASS" if result["all_checks_passed"] else "REVIEW REQUIRED"
    ))
    lines.append("")
    lines.append("LIMITATIONS")
    for note in result["notes"]:
        lines.append("  - " + note)

    with open(text_path, "w") as report_file:
        report_file.write("\n".join(lines))

    return text_path, json_path


print("")
print("==============================================")
print("MOON PROJECT - MESH TOPOLOGY AUDIT 1.0")
print("Read-only audit; mesh will not be modified.")
print("==============================================")

rhino_object, moon_mesh = get_selected_mesh()
if moon_mesh is None:
    print("Audit cancelled: no mesh was selected.")
else:
    result = audit_mesh(moon_mesh, rhino_object.Attributes.Name)
    text_report, json_report = write_reports(result)

    print("")
    print("Object: " + str(result["object_name"]))
    print("Vertices: " + str(result["counts"]["mesh_vertices"]))
    print("Topology edges: " + str(result["counts"]["topology_edges"]))
    print("Faces: " + str(result["counts"]["faces"]))
    print("Boundary edges: " + str(result["counts"]["boundary_edges"]))
    print("Non-manifold edges: " + str(result["counts"]["nonmanifold_edges"]))
    print("Euler characteristic: " + str(result["euler_characteristic"]))
    print("Zero-area faces: " + str(result["counts"]["zero_area_faces"]))
    print("Downward faces: " + str(result["counts"]["downward_faces"]))
    print("")
    for key, passed in result["checks"].items():
        print("{0}: {1}".format(key, "PASS" if passed else "FAIL"))

    print("")
    print("OVERALL: " + (
        "PASS" if result["all_checks_passed"] else "REVIEW REQUIRED"
    ))
    print("Text report: " + text_report)
    print("JSON report: " + json_report)
    print("")
    print("This audit does not certify a closed solid or casting readiness.")
    print("==============================================")
