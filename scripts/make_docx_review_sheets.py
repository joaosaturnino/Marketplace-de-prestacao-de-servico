from pathlib import Path

from PIL import Image, ImageDraw, ImageOps


def main() -> None:
    src = Path.home() / "AppData/Local/Temp/praja-docx-pages"
    out = Path.home() / "AppData/Local/Temp/praja-docx-review"
    out.mkdir(exist_ok=True)

    for old in out.glob("review-*.png"):
        old.unlink()

    images = sorted(src.glob("page-*.png"))
    for batch_start in range(0, len(images), 4):
        batch = images[batch_start : batch_start + 4]
        thumbs = []

        for path in batch:
            image = Image.open(path).convert("RGB")
            image.thumbnail((850, 1100))

            canvas = Image.new("RGB", (900, 1180), "white")
            canvas.paste(image, ((900 - image.width) // 2, 45))

            draw = ImageDraw.Draw(canvas)
            draw.text((24, 16), path.stem.replace("-", " "), fill="black")
            thumbs.append(ImageOps.expand(canvas, border=1, fill=(210, 210, 210)))

        sheet = Image.new("RGB", (1804, 2364), (245, 245, 245))
        for index, thumb in enumerate(thumbs):
            x = (index % 2) * 902
            y = (index // 2) * 1182
            sheet.paste(thumb, (x, y))

        target = out / f"review-{batch_start // 4 + 1}.png"
        sheet.save(target)
        print(target)


if __name__ == "__main__":
    main()
