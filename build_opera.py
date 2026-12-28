"""Generate a Chromium MV3 package from our shared, unminified shelf."""

import json
from pathlib import Path
import subprocess
import sys
import zipfile

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "extension"


def build(out):
    out.mkdir(parents=True, exist_ok=True)
    target = out / "position-shelf-opera-1.0.0.zip"
    app = json.loads((SRC / "manifest.json").read_text())
    assert app["manifest_version"] == 3 and app["version"] == "1.0.0"
    del app["browser_specific_settings"]
    app["background"] = {"service_worker": "open.js"}
    icons = {str(n): f"icon{n}.png" for n in (16, 32, 48, 64, 96, 128)}
    app["icons"] = icons
    app["action"]["default_icon"] = icons
    source = (SRC / "open.js").read_text().replace("browser.", "chrome.")
    assert "chrome.action.onClicked" in source and "browser." not in source
    files = {"manifest.json": json.dumps(app, indent=2) + "\n", "open.js": source}
    for f in ["shelf.html", "shelf.js", "style.css", "format.js"]:
        files[f] = (
            (SRC / f)
            .read_text()
            .replace("this Firefox profile", "this browser profile")
            .replace('src="icon.svg"', 'src="icon96.png"')
        )
    for n, name in icons.items():
        files[name] = subprocess.check_output(
            ["rsvg-convert", "-w", n, "-h", n, str(SRC / "icon.svg")]
        )
    with zipfile.ZipFile(target, "w") as z:
        for name, content in sorted(files.items()):
            entry = zipfile.ZipInfo(name, (2026, 12, 28, 0, 0, 0))
            entry.external_attr = 0o100644 << 16
            z.writestr(entry, content, compress_type=zipfile.ZIP_DEFLATED)
    print(target)


if __name__ == "__main__":
    build(Path(sys.argv[1]))
