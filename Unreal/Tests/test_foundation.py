"""Offline geometry, source and editor guard tests. Run from the repository root."""
from contextlib import nullcontext
import math
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import Mock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "Tools"))
import build_pembroke as lab
import check_setup as setup


def inside(block, point, margin=0):
    _, centre, size, angle, _ = block
    x, y = point[0]-centre[0], point[1]-centre[1]
    c, s = math.cos(math.radians(angle)), math.sin(math.radians(angle))
    return abs(x*c+y*s) <= size[0]/2+margin and abs(y*c-x*s) <= size[1]/2+margin


class Geometry(unittest.TestCase):
    def setUp(self):
        self.blocks, self.spawn = lab.layout()

    def test_junction(self):
        approach, cross = lab.roads()
        self.assertIn((0, 0), cross)
        self.assertEqual(approach[-1], (0, 0))
        self.assertAlmostEqual(math.dist(*approach), 111.5, delta=.2)
        self.assertAlmostEqual(math.dist(cross[0], cross[-1]), 385, delta=1)
        self.assertLess(cross[0][1], 0)
        self.assertGreater(cross[-1][1], 230)

    def test_scale_and_containment(self):
        floor, *other = self.blocks
        self.assertEqual(floor[1][2]+floor[2][2]/2, 0)
        self.assertEqual(len(set(b[0] for b in self.blocks)), len(self.blocks))
        for name, pos, size, yaw, _ in other:
            self.assertTrue(all(dim > 0 for dim in size))
            a = math.radians(yaw)
            for x in (-size[0]/2, size[0]/2):
                for y in (-size[1]/2, size[1]/2):
                    self.assertTrue(inside(floor, (pos[0]+x*math.cos(a)-y*math.sin(a),
                                                   pos[1]+x*math.sin(a)+y*math.cos(a))), name)

    def test_route_clearance(self):
        # Sample a 2.4 m wide corridor around a possible driving line.
        pos, heading = self.spawn
        self.assertAlmostEqual(abs(heading), 180, delta=2)
        self.assertGreater(pos[1], 0)
        route = [pos[:2], (9,2.2), (6,2.7), (3.4,4.6), (2,8),
                 (.2,53), (4.4,59), (-.4,65), (-3.9,172), (.3,178)]
        for a,b in zip(route, route[1:]):
            for i in range(101):
                p = tuple(u+(v-u)*i/100 for u,v in zip(a,b))
                for block in self.blocks[1:]:
                    self.assertFalse(inside(block, p, 1.2), (p,block[0]))

    def test_van_turn(self):
        # Quarter circle on an 8 m radius. Project the entire trim envelope
        # and obstacle onto both pairs of axes (oriented rectangle test).
        for degree in range(91):
            angle = math.radians(degree)
            centre = (10-8*math.sin(angle), 10-8*math.cos(angle))
            for name, pos, size, yaw, _ in self.blocks[1:]:
                a = math.radians(yaw)
                x, y = centre[0]-pos[0], centre[1]-pos[1]
                dx = abs(x*math.cos(a)+y*math.sin(a))
                dy = abs(y*math.cos(a)-x*math.sin(a))
                c, s = abs(math.cos(angle+a)), abs(math.sin(angle+a))
                along = abs(x*math.cos(angle)-y*math.sin(angle))
                across = abs(x*math.sin(angle)+y*math.cos(angle))
                self.assertTrue(dx > size[0]/2+2.615*c+1.17*s or
                                dy > size[1]/2+2.615*s+1.17*c or
                                along > 2.615+(size[0]*c+size[1]*s)/2 or
                                across > 1.17+(size[0]*s+size[1]*c)/2, (name, degree))

    def test_garage(self):
        blocks = {b[0]:b for b in self.blocks}
        roof = blocks["GarageRoof"]
        self.assertGreater(roof[1][2]-roof[2][2]/2, 2.4)
        self.assertGreater(math.dist(blocks["GarageWall0"][1],blocks["GarageWall1"][1])-.3,5.23)


class EditorContract(unittest.TestCase):
    def setUp(self):
        self.ue = Mock()
        self.ue.PlayerStart = type("PlayerStart", (Mock,), {})
        self.start = self.ue.PlayerStart()
        self.start.get_actor_label.return_value = "PlayerStart"
        self.editor = self.ue.get_editor_subsystem.return_value
        self.world = self.editor.get_editor_world.return_value
        self.world.get_path_name.return_value = lab.TARGET + ".L_PembrokeLab"
        self.editor.get_all_level_actors.return_value = [self.start]
        self.ue.ScopedEditorTransaction.return_value = nullcontext()
        self.ue.Vector.side_effect = lambda *xyz: xyz

    def test_wrong_map(self):
        self.world.get_path_name.return_value = "/Game/Vehicle/Original.Original"
        with self.assertRaisesRegex(RuntimeError, "duplicate"):
            lab.build(self.ue)
        self.editor.spawn_actor_from_object.assert_not_called()

    def test_duplicate(self):
        self.start.get_actor_label.return_value = lab.PREFIX+"Floor"
        with self.assertRaisesRegex(RuntimeError, "already"):
            lab.build(self.ue)
        self.editor.spawn_actor_from_object.assert_not_called()

    def test_ambiguous_start(self):
        for starts in ([], [self.start, self.start]):
            self.editor.get_all_level_actors.return_value = starts
            with self.assertRaisesRegex(RuntimeError, "exactly one"):
                lab.build(self.ue)
        self.editor.spawn_actor_from_object.assert_not_called()

    def test_build(self):
        lab.build(self.ue)
        self.assertEqual(self.editor.spawn_actor_from_object.call_count,21)
        args = self.start.set_actor_location_and_rotation.call_args.args
        self.assertAlmostEqual(args[0][2], 8120)
        self.assertAlmostEqual(args[0][0], 9339, delta=2)


class Setup(unittest.TestCase):
    def test_models(self):
        for model in setup.MODELS:
            data = (setup.ASSETS / f"models/{model}.glb").read_bytes()
            self.assertIn("verified", setup.inspect_model(data, model))
            with self.assertRaisesRegex(ValueError, "invalid GLB"):
                setup.inspect_model(data[:-1], model)
            with self.assertRaisesRegex(ValueError, "changed"):
                setup.inspect_model(data[:-1]+bytes([data[-1]^1]), model)

    def test_nonstandard_editor_path(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            self.assertEqual(setup.editor_paths(root), [])
            editor = root / "Engine/Binaries/Win64/UnrealEditor.exe"
            editor.parent.mkdir(parents=True)
            editor.touch()
            self.assertEqual(setup.editor_paths(root), [editor])

    def test_missing_tool(self):
        with patch("subprocess.run", side_effect=FileNotFoundError):
            self.assertEqual(setup.run("vswhere.exe"), "")


if __name__ == "__main__":
    unittest.main()
