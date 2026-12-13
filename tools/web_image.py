"""Allow only the single-frame WebP format used by the reviewed web artwork and previews."""
import re
from struct import unpack_from


def artwork(name):
    return re.fullmatch(r"examples/[a-z][a-z0-9-]*/(?:hero|plates)\.webp", name) is not None


def preview(name):
    return re.fullmatch(r"examples/previews/[a-z][a-z0-9-]*-(?:desktop|mobile)\.webp", name) is not None


def inspect_webp(data):
    # A single VP8 chunk, no extended container, animation or metadata.
    if not (30 <= len(data) <= 2_000_000 and data[:4] == b"RIFF" and
            data[8:16] == b"WEBPVP8 " and data[23:26] == b"\x9d\x01\x2a" and
            unpack_from("<I", data, 4)[0] + 8 == len(data)):
        raise ValueError("Unexpected WebP header or length")
    size = unpack_from("<I", data, 16)[0]
    width, height = unpack_from("<HH", data, 26)
    if size + (size % 2) + 20 != len(data) or not (1 <= width <= 4096 and 1 <= height <= 8192):
        raise ValueError("Unexpected WebP chunk or dimensions")
    return width, height
