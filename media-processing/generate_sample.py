from pathlib import Path
from PIL import Image

target = Path("data/media/sample.png")
target.parent.mkdir(parents=True, exist_ok=True)
Image.new("RGB", (640, 360), (35, 105, 170)).save(target, "PNG")
print(f"Created {target.resolve()}")
