"""Generate Snowfall extension icons."""

import math
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
ICON_DIR = ROOT / "extension" / "icons"

SIZES = (16, 32, 48, 128)


def generate_icon(size):
    scale = 4
    dimension = size * scale

    image = Image.new(
        "RGBA",
        (dimension, dimension),
        (0, 0, 0, 0)
    )

    draw = ImageDraw.Draw(image)

    draw.rounded_rectangle(
        (0, 0, dimension - 1, dimension - 1),
        radius=int(dimension * 0.18),
        fill="#111111"
    )

    center = dimension / 2
    length = dimension * 0.33
    thickness = max(2, round(dimension * 0.045))

    for angle in range(0, 360, 60):
        radians = math.radians(angle)

        end_x = center + length * math.cos(radians)
        end_y = center + length * math.sin(radians)

        draw.line(
            (center, center, end_x, end_y),
            fill="#ffffff",
            width=thickness
        )

        branch_x = center + length * 0.55 * math.cos(radians)
        branch_y = center + length * 0.55 * math.sin(radians)

        for offset in (-45, 45):
            direction = math.radians(angle + offset)

            tip_x = branch_x + length * 0.4 * math.cos(direction)
            tip_y = branch_y + length * 0.4 * math.sin(direction)

            draw.line(
                (branch_x, branch_y, tip_x, tip_y),
                fill="#ffffff",
                width=thickness
            )

    image = image.resize(
        (size, size),
        Image.Resampling.LANCZOS
    )

    destination = ICON_DIR / f"icon{size}.png"
    image.save(destination)

    print(f"Generated: {destination.name}")


def main():
    ICON_DIR.mkdir(parents=True, exist_ok=True)

    for size in SIZES:
        generate_icon(size)


if __name__ == "__main__":
    main()
