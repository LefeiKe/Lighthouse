"""Shrink Lighthouse texture files in place. Run from the repository root."""
from pathlib import Path
from PIL import Image, ImageFilter
import io
import json
import struct
import os

ROOT = Path(__file__).resolve().parent
LIMIT = 1_000_000

def optimize(data, name, max_side):
    with Image.open(io.BytesIO(data)) as im:
        if max(im.size) <= max_side and len(data) <= LIMIT:
            return data
        # Preserve aspect ratio (especially the equirectangular sky).
        im = im.convert("RGB" if im.mode not in ("L", "RGBA") else im.mode)
        im.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
        # Sharpen only diffuse/color images, not normal or packed data maps.
        lower = name.lower()
        if not any(k in lower for k in ("normal", "_nrm", "_nor", "_rough", "_arm", "_ao", "_disp", "_bump", "_gloss", "_refl")):
            im = im.filter(ImageFilter.UnsharpMask(radius=0.7, percent=65, threshold=3))
        out = io.BytesIO()
        if lower.endswith((".jpg", ".jpeg")):
            im.convert("RGB").save(out, format="JPEG", quality=88, subsampling=0, optimize=True)
        else:
            im.save(out, format="PNG", optimize=True)
        return out.getvalue()

def atomic_write(path, data):
    temp = path.with_name(path.name + ".tmp")
    temp.write_bytes(data)
    os.replace(temp, path)

def optimize_glb(path):
    # Rebuild embedded image buffer views without changing model geometry.
    raw = path.read_bytes()
    magic, version, length = struct.unpack_from("<4sII", raw)
    if magic != b"glTF" or version != 2 or length != len(raw):
        raise ValueError("Unexpected GLB header")
    pos = 12
    chunks = []
    while pos < len(raw):
        size, kind = struct.unpack_from("<I4s", raw, pos)
        chunks.append((kind, raw[pos+8:pos+8+size]))
        pos += 8 + size
    doc = json.loads(next(data for kind,data in chunks if kind == b"JSON"))
    binary = next(data for kind,data in chunks if kind == b"BIN\x00")
    if len(doc.get("buffers", [])) != 1:
        raise ValueError("Expected one embedded buffer")
    views = doc.get("bufferViews", [])
    replacements = {}
    for img in doc.get("images", []):
        if "bufferView" not in img or img.get("mimeType") not in ("image/jpeg", "image/png"):
            continue
        idx = img["bufferView"]
        view = views[idx]
        offset = view.get("byteOffset", 0)
        data = binary[offset:offset+view["byteLength"]]
        ext = ".jpg" if img["mimeType"] == "image/jpeg" else ".png"
        new = optimize(data, "_normal" + ext, 512)
        if len(new) < len(data):
            replacements[idx] = new
    if not replacements:
        return
    # Append new images to original buffer and then compact all buffer views,
    # preserving their indices and alignment. Reject overlapping views.
    ordered = sorted(enumerate(views), key=lambda v: v[1].get("byteOffset", 0))
    output = bytearray()
    previous_end = 0
    for idx, view in ordered:
        offset = view.get("byteOffset", 0)
        end = offset + view["byteLength"]
        if offset < previous_end or view.get("buffer", 0) != 0:
            raise ValueError("Overlapping or external buffer views")
        previous_end = end
        output.extend(b"\0" * (-len(output) % 4))
        view["byteOffset"] = len(output)
        data = replacements.get(idx, binary[offset:end])
        view["byteLength"] = len(data)
        output.extend(data)
    doc["buffers"][0]["byteLength"] = len(output)
    output.extend(b"\0" * (-len(output) % 4))
    encoded = json.dumps(doc, separators=(",", ":")).encode()
    encoded += b" " * (-len(encoded) % 4)
    payload = struct.pack("<I4s", len(encoded), b"JSON") + encoded
    payload += struct.pack("<I4s", len(output), b"BIN\x00") + output
    new = struct.pack("<4sII", b"glTF", 2, 12+len(payload)) + payload
    if len(new) < len(raw):
        atomic_write(path, new)
        print(f"{path.relative_to(ROOT)}: {len(raw):,} -> {len(new):,} bytes")

def main():
    for folder in ("images", "models"):
        for path in sorted((ROOT / folder).rglob("*")):
            if not path.is_file() or path.stat().st_size <= LIMIT:
                continue
            if path.suffix.lower() not in (".jpg", ".jpeg", ".png"):
                continue
            before = path.read_bytes()
            # 2048-wide sky, 512 for close surfaces and color maps, 256 for data maps.
            name = path.name.lower()
            if "sky" in name:
                size = 2048
            elif any(k in name for k in ("normal", "_nrm", "_nor", "_rough", "_arm")):
                size = 256
            else:
                size = 512
            after = optimize(before, name, size)
            if len(after) < len(before):
                atomic_write(path, after)
                print(f"{path.relative_to(ROOT)}: {len(before):,} -> {len(after):,} bytes")
    for path in sorted((ROOT / "models").glob("*.glb")):
        try:
            optimize_glb(path)
        except (ValueError, KeyError, StopIteration, struct.error) as exc:
            print(f"Skipped {path.name}: {exc}")

if __name__ == "__main__":
    main()
