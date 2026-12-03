from PIL import Image
import pathlib

root = pathlib.Path(__file__).resolve().parents[1]
src_dir = root / "images"
out_dir = root / "img"
out_dir.mkdir(exist_ok=True)

ui = {
    "viber_изображение_2026-12-03_12-32-44-609.jpg",
    "viber_изображение_2026-12-03_12-32-45-373.jpg",
    "viber_изображение_2026-12-03_12-32-45-582.jpg",
    "viber_изображение_2026-12-03_12-32-45-798.jpg",
    "viber_изображение_2026-12-03_12-32-46-876.png",
    "viber_изображение_2026-12-03_12-32-47-081.png",
    "viber_изображение_2026-12-03_12-32-46-011.jpg",
}


def save_webp(path: pathlib.Path, name: str, max_w: int, quality: int = 82) -> int:
    im = Image.open(path).convert("RGB")
    if im.width > max_w:
        ratio = max_w / im.width
        im = im.resize((max_w, int(im.height * ratio)), Image.Resampling.LANCZOS)
    out = out_dir / name
    im.save(out, "WEBP", quality=quality, method=6)
    return out.stat().st_size


hero_path = src_dir / "viber_изображение_2026-12-03_12-34-55-168.jpg"
if hero_path.exists():
    save_webp(hero_path, "hero.webp", 1400, 78)

fleet = sorted(
    p
    for p in src_dir.iterdir()
    if p.name not in ui and p.suffix.lower() in {".jpg", ".jpeg", ".png"}
)

for i, p in enumerate(fleet[:8], 1):
    save_webp(p, f"gallery-{i:02d}.webp", 1100 if i <= 3 else 900)

for f in sorted(out_dir.glob("gallery-*.webp")):
    print(f.name, f.stat().st_size)
if (out_dir / "hero.webp").exists():
    print("hero.webp", (out_dir / "hero.webp").stat().st_size)