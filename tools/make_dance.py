"""Turns a green-screen dance video of the mascot into one sprite sheet the page plays frame by frame.

    uv run --with numpy --with pillow python tools/make_dance.py <video.mp4> <out.webp> [fps] [height] [start] [seconds]

1. ffmpeg takes `fps` frames a second (from `start`, for `seconds` if given).
2. The green is keyed out with a soft edge and the green spill on her outline removed.
3. Every frame is cropped to the SAME box (the union of where she is in any frame), so she moves
   inside the frame exactly as in the video instead of being re-centred and jittering.
4. Frames are scaled to `height` px and laid out in a grid; a small JSON next to it tells the page
   the grid, the frame size and the speed.
"""
import json
import math
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image

video, out = Path(sys.argv[1]), Path(sys.argv[2])
fps = float(sys.argv[3]) if len(sys.argv) > 3 else 12
height = int(sys.argv[4]) if len(sys.argv) > 4 else 300
start = sys.argv[5] if len(sys.argv) > 5 else '0'
seconds = sys.argv[6] if len(sys.argv) > 6 else None

tmp = Path(tempfile.mkdtemp(prefix='dance_'))
cmd = ['ffmpeg', '-loglevel', 'error', '-ss', start, '-i', str(video)] + (['-t', seconds] if seconds else []) + ['-vf', f'fps={fps}', str(tmp / '%04d.png')]
subprocess.run(cmd, check=True)
paths = sorted(tmp.glob('*.png'))
assert paths, 'no frames'


def key(img):
    """RGBA with the green gone: alpha falls off as green dominates; leftover green tint is pulled back."""
    a = np.asarray(img.convert('RGB')).astype(np.float32) / 255
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    spill = g - np.maximum(r, b)
    alpha = np.clip(1 - (spill - .10) / .22, 0, 1)
    g2 = np.where(spill > 0, np.maximum(r, b), g)
    rgba = np.dstack([r, g2, b, alpha])
    return (rgba * 255).astype(np.uint8)


frames = [key(Image.open(p)) for p in paths]
mask = np.zeros(frames[0].shape[:2], bool)
for f in frames:
    mask |= f[..., 3] > 50
ys, xs = np.nonzero(mask)
pad = 6
y0, y1 = max(0, ys.min() - pad), min(mask.shape[0], ys.max() + pad)
x0, x1 = max(0, xs.min() - pad), min(mask.shape[1], xs.max() + pad)
w = round((x1 - x0) * height / (y1 - y0))
tiles = [Image.fromarray(f[y0:y1, x0:x1]).resize((w, height), Image.LANCZOS) for f in frames]
cols = min(len(tiles), max(1, int(math.sqrt(len(tiles) * height / w)) + 1))
rows = math.ceil(len(tiles) / cols)
sheet = Image.new('RGBA', (cols * w, rows * height), (0, 0, 0, 0))
for i, tile in enumerate(tiles):
    sheet.paste(tile, ((i % cols) * w, (i // cols) * height))
sheet.save(out, 'WEBP', quality=82, method=6)
meta = {'frames': len(tiles), 'cols': cols, 'rows': rows, 'w': w, 'h': height, 'fps': fps}
out.with_suffix('.json').write_text(json.dumps(meta))
print('dance sheet', out, sheet.size, meta, round(out.stat().st_size / 1024), 'KB')
