# Speed-remaps a take from its raw ~400 fps frames so a flash (rising edge of frame brightness, searched in
# [search0, search1]) lands exactly FLASH_OUT s into the output: START→SLOW_FROM plays at 0.7x, SLOW_FROM→flash at
# whatever speed fits, then 1x. Frames go out as an exact numbered sequence (no rounding duplicates).
#   uv run --with pillow python tools/remap.py <take> <out-name> <flash_out> <start> <slow_from> <search0> <search1>
import json, os, shutil, subprocess, sys
from PIL import Image, ImageStat
take, outname = sys.argv[1], sys.argv[2]
FLASH_OUT, START, SLOW_FROM, S0, S1 = map(float, sys.argv[3:8]); FPS = 30
D = f'capture/takes/{take}'; fr = json.load(open(f'{D}/frames.json'))['frames']
def lum(f):
    im = Image.open(f'{D}/{f}'); im.draft('L', (im.width // 8, im.height // 8)); return ImageStat.Stat(im.convert('L')).mean[0]
L = [(x['t'], lum(x['f'])) for x in fr if S0 <= x['t'] <= S1]
base = sum(v for _, v in L[:40]) / 40; peak = max(v for _, v in L)
t_edge = next(t for t, v in L if v >= base + 0.5 * (peak - base))
a = (SLOW_FROM - START) / 0.7; s2 = (t_edge - SLOW_FROM) / (FLASH_OUT - a)
print(f'{take}: flash edge at {t_edge:.3f}s page time; speeds 0.70x then {s2:.3f}x; flash at {FLASH_OUT}s out')
def page_t(o):
    if o < a: return START + o * 0.7
    if o < FLASH_OUT: return SLOW_FROM + (o - a) * s2
    return t_edge + (o - FLASH_OUT)
n = int((FLASH_OUT + (fr[-1]['t'] - t_edge) - 0.1) * FPS); seq = f'{D}/seq_{outname}'
shutil.rmtree(seq, ignore_errors=True); os.makedirs(seq); j = 0
for i in range(n):
    t = page_t(i / FPS)
    while j + 1 < len(fr) and fr[j + 1]['t'] <= t: j += 1
    os.link(f"{D}/{fr[j]['f']}", f'{seq}/{i:05d}.jpg')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(FPS), '-i', f'{seq}/%05d.jpg', '-vf', 'scale=1170:2532:flags=lanczos,format=yuv420p',
                '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-movflags', '+faststart', f'public/clips/{outname}.mp4'], check=True)
shutil.rmtree(seq)
json.dump({'flash_out': FLASH_OUT, 't_edge': t_edge, 'speeds': [0.7, s2], 'start': START}, open(f'{D}/remap_{outname}.json', 'w'))
