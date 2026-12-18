"""Read-only local checks for FinishLine Simulator. Python 3.9+, no packages."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import struct
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "malta-highway/assets"
MODELS = {
    "street/streetlight_01": ("1d890898083dace75ba375eaa5e2a2887642d9631c5549cae41d0cd003ed25d9", 4),
    "vehicles/finishline_service_van": ("e4c006baced0fc6556591a7ec231beae77d531b1b4aef75b2a84f4faa97ac59f", 33),
}


def inspect_model(data, model):
    digest, meshes = MODELS[model]
    if len(data) < 20 or struct.unpack_from("<4sII", data) != (b"glTF", 2, len(data)):
        raise ValueError("invalid GLB 2 header or incomplete download")
    size, tag = struct.unpack_from("<I4s", data, 12)
    if tag != b"JSON" or size > len(data) - 20:
        raise ValueError("invalid JSON chunk")
    gltf = json.loads(data[20:20+size])
    if len(gltf["meshes"]) != meshes:
        raise ValueError("mesh count differs from baseline")
    if model.startswith("vehicles/"):
        names = {node.get("name") for node in gltf["nodes"]}
        if not {"wheel_FL", "wheel_FR", "wheel_RL", "wheel_RR"} <= names:
            raise ValueError("missing wheel nodes")
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError("file changed since baseline ea8dfc13, review before import")
    return f"{meshes} meshes, {len(gltf.get('skins', []))} skins, original GLB verified"


def run(*args):
    try:
        proc = subprocess.run(args, cwd=ROOT, capture_output=True, text=True,
                              errors="replace", timeout=15)
        return proc.stdout.strip() if proc.returncode == 0 else ""
    except (OSError, subprocess.TimeoutExpired):
        return ""


def editor_paths(custom):
    if custom:
        roots = [custom]
    else:
        roots = sorted((Path(os.getenv("ProgramFiles", r"C:\Program Files")) /
                        "Epic Games").glob("UE_5.*"))
    return [p for root in roots for p in [root / "Engine/Binaries/Win64/UnrealEditor.exe"]
            if p.is_file()]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ue", type=Path, help="custom UE_5.x installation folder")
    args = parser.parse_args()
    print("FinishLine Simulator | workstation check")
    print("Python", sys.version.split()[0], "| Free on workspace drive",
          shutil.disk_usage(ROOT).free // (1024**3), "GiB")
    if os.name == "nt":
        hardware = run("powershell.exe", "-NoProfile", "-NonInteractive", "-Command",
                       "(Get-CimInstance Win32_Processor).Name; "
                       "'RAM GiB: ' + [math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory/1GB); "
                       "(Get-CimInstance Win32_VideoController).Name")
        print(hardware or "Hardware details unavailable. Check Task Manager > Performance.")
    pending = []
    def check(title, result, tip):
        if not result:
            pending.append(title)
        print("[OK]" if result else "[CHECK]", title, "-", result or tip)

    branch = run("git", "branch", "--show-current")
    check("Git", run("git", "--version"), "Install Git for Windows")
    check("Branch", branch if branch == "unreal-development" else "",
          f"Expected unreal-development, found {branch or 'no local branch'}")
    check("LFS", run("git", "lfs", "version"), "Install Git LFS before adding UE assets")
    for model in MODELS:
        try:
            result = inspect_model((ASSETS / f"models/{model}.glb").read_bytes(), model)
        except (OSError, ValueError, KeyError, TypeError) as error:
            check(model, "", str(error))
        else:
            check(model, result, "")
    check("Editor", ", ".join(map(str, editor_paths(args.ue))),
          'Finish installing UE5 or specify --ue "D:\\Epic Games\\UE_5.x"')
    vswhere = Path(os.getenv("ProgramFiles(x86)", r"C:\Program Files (x86)")) / (
        "Microsoft Visual Studio/Installer/vswhere.exe")
    check("MSVC", run(str(vswhere), "-latest", "-products", "*", "-requires",
                      "Microsoft.VisualStudio.Component.VC.Tools.x86.x64",
                      "-property", "installationPath"),
          "Check the Game development with C++ workload in Visual Studio Installer")
    project = ROOT / "Unreal/FinishLineSimulator/FinishLineSimulator.uproject"
    check("Project", str(project) if project.is_file() else "",
          "Expected on first run. Create the Vehicle project using Unreal/README.md")
    print("Review " + ", ".join(pending) if pending else "All local checks passed.")
    print("Verify SDK compatibility and driving inside the editor separately.")
    return int(bool(pending))


if __name__ == "__main__":
    sys.exit(main())
