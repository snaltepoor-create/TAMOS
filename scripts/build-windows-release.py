"""Build the Windows x64 installer from local, verified build inputs."""

import argparse
import base64
import hashlib
import io
import json
import re
import shutil
import subprocess
import tarfile
import zipfile
from pathlib import Path
from urllib.parse import urlsplit


def build():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--electron", type=Path, required=True)
    parser.add_argument("--ws-package", type=Path, required=True)
    parser.add_argument("--native-modules", type=Path, required=True)
    parser.add_argument("--makensis", type=Path, required=True)
    parser.add_argument("--build-dir", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--version", required=True)
    parser.add_argument("--origin", required=True)
    args = parser.parse_args()
    origin = urlsplit(args.origin)
    if origin.scheme != "https" or not origin.hostname or origin.username or origin.password or origin.path or origin.query or origin.fragment:
        parser.error("--origin must be an HTTPS origin without a path")
    if not re.fullmatch(r"\d+\.\d+\.\d+", args.version):
        parser.error("--version must contain three numeric components")

    repo = Path(__file__).resolve().parents[1]
    metadata = json.loads((repo / "package.json").read_text(encoding="utf-8"))
    output = args.output.resolve()
    if output.exists():
        raise FileExistsError(output)
    desktop = args.build_dir.resolve() / "desktop"
    desktop.mkdir(parents=True, exist_ok=False)
    app_dir = desktop / "resources/app"
    with zipfile.ZipFile(args.electron) as electron:
        assert electron.read("version").decode().strip() == metadata["devDependencies"]["electron"]
        electron.extractall(desktop)
    (desktop / "electron.exe").rename(desktop / "TAMOS.exe")
    (desktop / "resources/default_app.asar").unlink(missing_ok=True)
    app_dir.mkdir()

    roots = ("core/", "public/", "migrations/")
    entry_points = {"desktop.cjs", "preload.cjs", "server.cjs", "LICENSE", "NOTICE"}
    files = subprocess.check_output(
        ["git", "-C", str(repo), "ls-files", "-z"]
    ).decode("utf-8").split("\0")
    for name in files:
        if name in entry_points or name.startswith(roots):
            target = app_dir / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(repo / name, target)

    lock = json.loads((repo / "package-lock.json").read_text(encoding="utf-8"))
    algorithm, digest = lock["packages"]["node_modules/ws"]["integrity"].split("-", 1)
    ws_package = args.ws_package.read_bytes()
    if hashlib.new(algorithm, ws_package).digest() != base64.b64decode(digest):
        raise ValueError("ws archive does not match package-lock.json")
    ws_temp = desktop.parent / "ws"
    ws_temp.mkdir()
    with tarfile.open(fileobj=io.BytesIO(ws_package), mode="r:gz") as archive:
        archive.extractall(ws_temp, filter="data")
    (app_dir / "node_modules").mkdir()
    (ws_temp / "package").rename(app_dir / "node_modules/ws")

    native_dir = app_dir / "core/network/native"
    native_lock = json.loads((native_dir / "package-lock.json").read_text(encoding="utf-8"))["packages"]
    for name in ("@primno/dpapi", "node-gyp-build"):
        source = args.native_modules / name
        version = json.loads((source / "package.json").read_text(encoding="utf-8"))["version"]
        if version != native_lock[f"node_modules/{name}"]["version"]:
            raise ValueError(f"Unexpected version of {name}")
        shutil.copytree(source, native_dir / "node_modules" / name)

    package = {"name": metadata["name"], "productName": "TAMOS", "version": args.version,
               "license": metadata["license"], "main": metadata["main"], "tamosServerOrigin": args.origin}
    (app_dir / "package.json").write_text(json.dumps(package, indent=2) + "\n", encoding="utf-8")
    output.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([str(args.makensis.resolve()), "/V2", f"/DAPP_DIR={desktop}",
                    f"/DSETUP_FILE={output}", f"/DRELEASE_VERSION={args.version}",
                    str(repo / "scripts/windows-release.nsi")], check=True)
    print(output)


if __name__ == "__main__":
    build()
