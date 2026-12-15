"""Isolated Git/HTTP launcher tests (no user repository modifications)."""
import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import subprocess
import sys
import socket
sys.dont_write_bytecode=True
spec=importlib.util.spec_from_file_location("launcher",Path(__file__).with_name("launcher.py"))
L=importlib.util.module_from_spec(spec);spec.loader.exec_module(L)
class UpdateTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory(prefix="Malta test ")
        self.root=Path(self.temp.name)
        (self.root/".git").mkdir()
        self.rootpatch=patch.object(L,"ROOT",self.root);self.rootpatch.start()
        self.calls=[]
        self.head="local";self.remote="remote";self.base="local";self.branch="main";self.dirty="";self.origin="https://github.com/jokollox-line/anyroad.git";self.failfetch=False
    def tearDown(self):
        self.rootpatch.stop();self.temp.cleanup()
    def fakegit(self,*a):
        self.calls.append(a)
        if a==("rev-parse","--show-toplevel"):return str(self.root)
        if a==("remote","get-url","origin"):return self.origin
        if a==("branch","--show-current"):return self.branch
        if a[0]=="status":return self.dirty
        if a[0]=="fetch":
            if self.failfetch:raise RuntimeError("offline")
            return ""
        if a==("rev-parse","HEAD"):return self.head
        if a==("rev-parse","origin/main"):return self.remote
        if a[0]=="merge-base":return self.base
        if a==("merge","--ff-only",self.remote):self.head=self.remote;return ""
        raise AssertionError(a)
    def check(self):
        with patch.object(L,"git",self.fakegit):return L.check_update()
    def test_fast_forward(self):
        self.assertEqual(self.check(),self.remote);self.assertIn(("merge","--ff-only","remote"),self.calls)
    def test_already_current(self):
        self.head=self.remote;self.assertEqual(self.check(),self.remote);self.assertFalse(any(c[0]=="merge" for c in self.calls))
    def test_refusals(self):
        for attr,value in [("dirty","?? private.txt"),("branch","feature"),("origin","https://example.com/other.git"),("base","different"),("failfetch",True)]:
            old=getattr(self,attr);setattr(self,attr,value);self.calls=[]
            with self.assertRaises(RuntimeError):self.check()
            self.assertFalse(any(c[0]=="merge" for c in self.calls));setattr(self,attr,old)
    def test_zip(self):
        (self.root/".git").rmdir()
        with self.assertRaisesRegex(RuntimeError,"not a Git clone"):self.check()
    def test_port_collision(self):
        (self.root/"malta-highway").mkdir();(self.root/"malta-highway/index.html").touch()
        with socket.socket() as sock:
            sock.bind(("127.0.0.1",0));sock.listen()
            with patch.object(L,"PORT",sock.getsockname()[1]):
                with self.assertRaisesRegex(RuntimeError,"already in use"):L.play()
    def test_failed_update_does_not_play(self):
        with patch.object(sys,"argv",["launcher","update-play"]),patch.object(L,"occupied",return_value=False),patch.object(L,"version",return_value="local"),patch.object(L,"check_update",side_effect=RuntimeError("offline")),patch.object(subprocess,"call") as call:
            self.assertEqual(L.main(),1);call.assert_not_called()
if __name__=="__main__":unittest.main()
