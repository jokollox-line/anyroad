"""Import only the verified original Malta Highway asset archive. No map/code writes."""
import hashlib
import json
import pathlib
import stat
import struct
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
PREFIX = "malta-highway/assets/"
EXPECTED = "4611a667dff7937d4ba26731d6c94179de07715fb41f4959b2a27133f16a7d66"

def verify_and_import(archive, root):
    if hashlib.sha256(archive.read_bytes()).hexdigest() != EXPECTED:
        raise ValueError("Archive SHA-256 does not match the reviewed original package")
    with zipfile.ZipFile(archive) as z:
        files = [i for i in z.infolist() if not i.is_dir()]
        if len(files) != 465 or sum(i.file_size for i in files) > 32_000_000:
            raise ValueError("Unexpected package count or size")
        names = {i.filename for i in files}
        if len(names) != 465:
            raise ValueError("Duplicate archive paths")
        for i in files:
            p = pathlib.PurePosixPath(i.filename)
            if not i.filename.startswith(PREFIX) or p.is_absolute() or ".." in p.parts or chr(92) in i.filename or stat.S_ISLNK(i.external_attr >> 16):
                raise ValueError("Unsafe archive entry: " + i.filename)
        glbs = [i for i in files if i.filename.endswith(".glb")]
        if len(glbs) != 316 or z.testzip() is not None:
            raise ValueError("Model count or CRC failed")
        registry = json.loads(z.read(PREFIX + "config/assets.json"))["assets"]
        if len(registry) != 316 or {PREFIX + a["path"] for a in registry} != {i.filename for i in glbs}:
            raise ValueError("Registry does not match model files")
        for a in registry:
            b = z.read(PREFIX + a["path"])
            magic, version, length, chunk, kind = struct.unpack_from("<4sIIII", b)
            if magic != b"glTF" or version != 2 or length != len(b) or len(b) != a["bytes"] or kind != 0x4E4F534A or json.loads(b[20:20+chunk])["asset"]["version"] != "2.0":
                raise ValueError("Invalid GLB: " + a["path"])
        for i in files:
            target = root.joinpath(*pathlib.PurePosixPath(i.filename).parts)
            if not target.resolve().is_relative_to((root / PREFIX).resolve()):
                raise ValueError("Destination escapes asset directory")
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(z.read(i))
    print("Imported 465 files, including 316 GLB models, under malta-highway/assets/ only")

if __name__ == "__main__":
    archives = sorted((ROOT / "asset-inbox").glob("*.zip"))
    if len(archives) != 1:
        raise SystemExit("Upload exactly one original asset ZIP to asset-inbox/")
    verify_and_import(archives[0], ROOT)
