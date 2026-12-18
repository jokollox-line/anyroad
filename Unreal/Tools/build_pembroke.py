"""Build the practice layout in an open, duplicated Vehicle template map only."""
import json
from math import atan2, cos, degrees, dist, radians
from pathlib import Path

TARGET = "/Game/FinishLine/Maps/L_PembrokeLab"
PREFIX = "FLS_Lab_"
WAYS = Path(__file__).resolve().parents[1] / "Data/PembrokeWays.json"
HEIGHT = 80.0  # metres, separate from the template track below


def roads():
    ways = json.loads(WAYS.read_text(encoding="utf-8"))["ways"]
    approach = ways["22893637"]["points"]
    cross = ways["16281271"]["points"]
    lon0, lat0 = approach[-1]
    if approach[-1] not in cross:
        raise ValueError("The two roads no longer meet")
    def project(p):
        return ((p[1] - lat0) * 111320, (p[0] - lon0) * 111320 * cos(radians(lat0)))
    return [[project(p) for p in way] for way in (approach, cross)]


def layout():
    """Return blocks as label, centre xyz, size xyz, yaw, collision. All in metres."""
    approach, cross = roads()
    blocks = [("Floor", (50, 55, -0.5), (170, 430, 1), 0, True)]

    def frame(a, b):
        length = dist(a, b)
        dx, dy = ((b[i] - a[i]) / length for i in range(2))
        def local(s, offset, z):
            return a[0]+s*dx-offset*dy, a[1]+s*dy+offset*dx, z
        return local, degrees(atan2(dy, dx)), length

    # Both samples are almost straight. Use one frame per street to avoid
    # overlapping kerbs at tiny OSM segments near the intersection.
    south, heading, length = frame(approach[0], approach[-1])
    east, turn, width = frame(cross[0], cross[-1])
    junction = dist(cross[0], approach[-1])
    def edge(name, local, yaw, start, end, side):
        blocks.append((name, local((start+end)/2, side, .10),
                       (end-start, .30, .20), yaw, True))

    # Fictional widths. A garage opening, a loading bay and a client bay.
    edge("HomeWest", south, heading, 0, length-4.5, 4.5)
    edge("HomeEast1", south, heading, 0, 12, -4.5)
    edge("HomeEast2", south, heading, 24, length-8.5, -4.5)
    edge("South", east, turn, 0, width, 4.5)
    for i, (start, end) in enumerate([(0, junction-4.5), (junction+8.5, junction+52),
                                       (junction+66, junction+171), (junction+185, width)]):
        edge(f"North{i}", east, turn, start, end, -4.5)
    for name, pos, height in [("Depot", 59, 5), ("Client", 178, 7)]:
        s = junction + pos
        blocks.append((name, east(s, -15, height/2), (14, 8, height), turn, True))
        for i, sign in enumerate([-1, 1]):
            blocks.append((f"{name}Post{i}", east(s+sign*5, -9, 1), (.4,.4,2), turn, True))
        blocks.append((name+"Bay", east(s, -9, .06), (10,.25,.12), turn, True))
    for i, sign in enumerate([-1, 1]):
        blocks.append((f"GarageWall{i}", south(18+sign*4, -10, 1.65),
                       (.30, 10, 3.3), heading, True))
    blocks.append(("GarageRoof", south(18, -10, 3.45), (8.3,10,.3), heading, True))
    blocks.append(("Home", south(18, -19, 3.3), (12,8,6.6), heading, True))
    # Southbound, left side. PlayerStart capsule centre is above the floor.
    return blocks, (south(18, -2, 1.2), heading)


def cm(ue, position):
    x, y, z = position
    return ue.Vector(100*x, 100*y, 100*(HEIGHT+z))


def build(ue):
    world = ue.get_editor_subsystem(ue.UnrealEditorSubsystem).get_editor_world()
    if not world or world.get_path_name().split(".")[0] != TARGET:
        raise RuntimeError("Save a duplicate and open " + TARGET + " before running")
    editor = ue.get_editor_subsystem(ue.EditorActorSubsystem)
    actors = editor.get_all_level_actors()
    if any(a.get_actor_label().startswith(PREFIX) for a in actors):
        raise RuntimeError("Layout already present. Use a fresh duplicate to rebuild")
    starts = [a for a in actors if isinstance(a, ue.PlayerStart)]
    if len(starts) != 1:
        raise RuntimeError("Expected exactly one PlayerStart in the practice map")
    blocks, (position, yaw) = layout()
    cube = ue.load_asset("/Engine/BasicShapes/Cube.Cube")
    if not cube:
        raise RuntimeError("Engine cube unavailable")
    with ue.ScopedEditorTransaction("Create FinishLine Pembroke practice layout"):
        for name, centre, size, angle, solid in blocks:
            actor = editor.spawn_actor_from_object(cube, cm(ue, centre), ue.Rotator(yaw=angle))
            if not actor:
                raise RuntimeError("Spawn failed. Close the duplicate without saving")
            actor.set_actor_label(PREFIX + name)
            actor.set_actor_scale3d(ue.Vector(*size))
            actor.set_actor_enable_collision(solid)
        starts[0].modify()
        if not starts[0].set_actor_location_and_rotation(
                cm(ue, position), ue.Rotator(yaw=yaw), False, True):
            raise RuntimeError("PlayerStart move failed. Close without saving")
    ue.log("Practice layout created. Inspect and Play before saving. Map data © OpenStreetMap contributors.")


if __name__ == "__main__":
    import unreal
    build(unreal)
