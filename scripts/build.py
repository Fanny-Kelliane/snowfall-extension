"""Build the distributable Snowfall extension."""

import json
import hashlib
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

from validate import validate, REQUIRED_FILES

ROOT = Path(__file__).resolve().parents[1]
EXTENSION = ROOT / "extension"
DIST = ROOT / "dist"


def build():
    validate()

    manifest = json.loads(
        (EXTENSION / "manifest.json").read_text()
    )

    version = manifest["version"]

    DIST.mkdir(parents=True, exist_ok=True)

    destination = DIST / f"snowfall-v{version}.zip"

    print("\nBuilding distribution package...\n")

    with ZipFile(destination, "w", ZIP_DEFLATED) as archive:
        for filename in sorted(REQUIRED_FILES):
            archive.write(
                EXTENSION / filename,
                arcname=filename
            )

            print(f"Packaged: {filename}")

    with ZipFile(destination) as archive:
        if archive.testzip() is not None:
            raise RuntimeError("Archive integrity check failed.")

        if "manifest.json" not in archive.namelist():
            raise RuntimeError("Manifest missing from archive root.")

    checksum = hashlib.sha256(
        destination.read_bytes()
    ).hexdigest()

    checksum_path = destination.with_suffix(".zip.sha256")

    checksum_path.write_text(
        f"{checksum}  {destination.name}\n"
    )

    print("\nBUILD SUCCESSFUL")
    print(f"Version: {version}")
    print(f"Package: {destination}")
    print(f"Size: {destination.stat().st_size / 1024:.2f} KB")
    print(f"SHA256: {checksum}")

    return destination


if __name__ == "__main__":
    build()
