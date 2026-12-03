import pathlib, sys
import cairosvg

root = pathlib.Path.cwd()
source = root / "assets" / "royal-arena-app-icon.svg"
res = root / "android" / "app" / "src" / "main" / "res"
if not source.exists():
    raise SystemExit("Royal Arena launcher icon SVG is missing.")
sizes = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
for density, size in sizes.items():
    folder = res / ("mipmap-" + density)
    folder.mkdir(parents=True, exist_ok=True)
    for name in ("ic_launcher.png", "ic_launcher_round.png"):
        cairosvg.svg2png(url=str(source), write_to=str(folder / name), output_width=size, output_height=size)
print("Generated all Android launcher icon densities from the dedicated Royal Arena app icon.")
