"""Draw the HELPY PWA icons."""

from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1] / "public" / "icons"
ROOT.mkdir(parents=True, exist_ok=True)
RED = (227, 6, 19, 255)
WHITE = (255, 255, 255, 255)


def pin(draw: ImageDraw.ImageDraw, cx: int, cy: int, scale: float) -> None:
    """A white map pin with a small i badge, drawn as one filled shape."""
    r = 46 * scale
    top = cy - r * 1.15
    # Teardrop: circle plus a triangle that starts inside the circle.
    draw.ellipse((cx - r, top, cx + r, top + r * 2), fill=WHITE)
    draw.polygon(
        [
            (cx - r * 0.72, top + r * 1.15),
            (cx + r * 0.72, top + r * 1.15),
            (cx, top + r * 2.55),
        ],
        fill=WHITE,
    )
    badge_r = r * 0.38
    bx = cx + r * 0.72
    by = top + r * 0.15
    draw.ellipse((bx - badge_r, by - badge_r, bx + badge_r, by + badge_r), fill=WHITE)
    hole = badge_r * 0.42
    draw.ellipse((bx - hole, by - hole, bx + hole, by + hole), fill=RED)


def icon(size: int, pad: int) -> Image.Image:
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    radius = int(size * 0.22)
    draw.rounded_rectangle((pad, pad, size - pad - 1, size - pad - 1), radius=radius, fill=RED)
    pin(draw, size // 2 - int(size * 0.02), size // 2 + int(size * 0.04), size / 140)
    return image


def main() -> None:
    icon(192, 0).save(ROOT / "icon-192.png")
    icon(512, 0).save(ROOT / "icon-512.png")
    icon(180, 0).save(ROOT / "apple-touch-icon.png")
    icon(512, 64).save(ROOT / "icon-maskable-512.png")
    icon(32, 0).resize((32, 32), Image.Resampling.LANCZOS).save(ROOT.parent.parent / "app" / "icon.png")


if __name__ == "__main__":
    main()
