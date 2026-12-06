"""The link-preview picture (og:image, 1200×630) for when the site's address is shared.

    uv run --with pillow python tools/make_cover.py [count]

The painted night sky, 鲸喜 waving on the left, the title and a line about how many uploaders are in it.
Writes site-assets/share-cover.jpg next to the page (build_site.py copies it into site/).
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PAGE = ROOT / 'prototypes' / '特效小样'
count = sys.argv[1] if len(sys.argv) > 1 else ''
W, H = 1200, 630
bg = Image.open(PAGE / 'bg.jpg').convert('RGB')
k = W / bg.width
bg = bg.resize((W, round(bg.height * k)), Image.LANCZOS)
top = round(bg.height * .12)
cover = bg.crop((0, top, W, top + H))
shade = Image.new('RGBA', (W, H))
d = ImageDraw.Draw(shade)
for x in range(W):   # darker on the right, where the words go
    a = int(40 + 150 * max(0, x - 380) / (W - 380))
    d.line([(x, 0), (x, H)], fill=(8, 8, 34, a))
cover = Image.alpha_composite(cover.convert('RGBA'), shade)
# 鲸喜: the first (happy, waving) frame of the mascot strip
strip = Image.open(PAGE / 'mascot.webp').convert('RGBA')
fw = round(strip.height * .78)
me = strip.crop((0, 0, fw, strip.height))
mh = 520
me = me.resize((round(me.width * mh / me.height), mh), Image.LANCZOS)
glow = Image.new('RGBA', (W, H))
ImageDraw.Draw(glow).ellipse((40, 90, 520, 600), fill=(255, 200, 230, 90))
cover = Image.alpha_composite(cover, glow.filter(ImageFilter.GaussianBlur(60)))
cover.alpha_composite(me, (70, H - mh - 20))
d = ImageDraw.Draw(cover)
serif = ImageFont.truetype('/System/Library/Fonts/Supplemental/Songti.ttc', 118, index=1)
sans = ImageFont.truetype('/System/Library/Fonts/Hiragino Sans GB.ttc', 38, index=1)
small = ImageFont.truetype('/System/Library/Fonts/Hiragino Sans GB.ttc', 30, index=0)
x0 = 520
d.text((x0 + 4, 150 + 5), 'UP主抽卡', font=serif, fill=(20, 10, 40, 200))
d.text((x0, 150), 'UP主抽卡', font=serif, fill=(255, 246, 226), stroke_width=2, stroke_fill=(241, 212, 142))
d.text((x0 + 6, 312), '星幕开播 · 流星出金 · 十连保底', font=sans, fill=(255, 214, 230))
line = f'{count} 位 B 站 UP 主，抽到你的本命' if count else '抽一张 B 站 UP 主卡，收集你的本命'
d.text((x0 + 6, 372), line, font=sans, fill=(241, 212, 142))
d.text((x0 + 6, 470), '非官方粉丝作品 · upzhu-chouka.pages.dev', font=small, fill=(200, 205, 230))
d.rounded_rectangle((14, 14, W - 14, H - 14), radius=26, outline=(241, 212, 142), width=3)
out = PAGE / 'share-cover.jpg'
cover.convert('RGB').save(out, quality=86)
print(out, cover.size, out.stat().st_size // 1024, 'KB')
