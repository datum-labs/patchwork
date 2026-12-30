#!/usr/bin/env python3
"""Pull base64 data-URI images out of a markdown draft into an assets folder.

Usage: extract_images.py DRAFT.md OUT_DIR

Handles both reference-style ([image1]: <data:image/png;base64,...>) and inline
(![alt](data:image/png;base64,...)) images. Prints one line per file written.
Never modifies the draft.
"""
import base64
import pathlib
import re
import sys

EXT = {"png": "png", "jpeg": "jpg", "jpg": "jpg", "gif": "gif", "webp": "webp", "svg+xml": "svg"}


def main(draft: str, out: str) -> None:
    text = pathlib.Path(draft).read_text(encoding="utf-8")
    out_dir = pathlib.Path(out)
    out_dir.mkdir(parents=True, exist_ok=True)
    found = []
    for name, kind, data in re.findall(r"^\[([^\]]+)\]:\s*<?data:image/([a-z+]+);base64,([A-Za-z0-9+/=\s]+)>?", text, re.M):
        found.append((name, kind, data))
    for i, (kind, data) in enumerate(re.findall(r"!\[[^\]]*\]\(data:image/([a-z+]+);base64,([A-Za-z0-9+/=\s]+)\)", text), 1):
        found.append((f"inline{i}", kind, data))
    if not found:
        print("no inline images")
        return
    for i, (name, kind, data) in enumerate(found, 1):
        safe = re.sub(r"[^A-Za-z0-9_-]", "-", name)
        path = out_dir / f"draft-{i:02d}-{safe}.{EXT.get(kind, 'bin')}"
        path.write_bytes(base64.b64decode(re.sub(r"\s", "", data)))
        print(f"{name} -> {path}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
