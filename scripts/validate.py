"""Validate the extension before distribution."""

import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EXTENSION = ROOT / "extension"

REQUIRED_FILES = (
    "manifest.json",
    "defaults.js",
    "physics.js",
    "renderer.js",
    "content.js",
    "popup.html",
    "popup.css",
    "popup.js",
    "icons/icon16.png",
    "icons/icon32.png",
    "icons/icon48.png",
    "icons/icon128.png",
)

EXPECTED_SCRIPT_ORDER = [
    "defaults.js",
    "physics.js",
    "renderer.js",
    "content.js",
]


def validate():
    print("\nValidating Snowfall extension...\n")

    for filename in REQUIRED_FILES:
        path = EXTENSION / filename

        if not path.is_file():
            raise RuntimeError(f"Missing file: {filename}")

        if path.stat().st_size == 0:
            raise RuntimeError(f"Empty file: {filename}")

        print(f"PASS: {filename}")

    manifest = json.loads(
        (EXTENSION / "manifest.json").read_text()
    )

    if manifest.get("manifest_version") != 3:
        raise RuntimeError("Manifest V3 required.")

    if manifest["content_scripts"][0]["js"] != EXPECTED_SCRIPT_ORDER:
        raise RuntimeError("Incorrect content script order.")

    if manifest["action"]["default_popup"] != "popup.html":
        raise RuntimeError("Invalid popup entry point.")

    for filename in REQUIRED_FILES:
        if filename.endswith(".js"):
            subprocess.run(
                ["node", "--check", str(EXTENSION / filename)],
                check=True
            )

    print("\nExtension validation passed.")
    return True


if __name__ == "__main__":
    validate()
