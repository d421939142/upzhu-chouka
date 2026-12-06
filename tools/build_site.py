"""Builds the public site from the preview page.

    python3 tools/build_site.py

Writes site/index.html (what goes to Cloudflare Pages): the preview page with the card list inlined,
avatars loaded straight from B站 instead of the avatar sheet, the real site address for sharing,
the cheat switch removed, and link-preview tags. The preview page itself is not changed.
"""
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'prototypes' / '特效小样' / 'index.html'
OUT = ROOT / 'site'
SITE = 'https://upzhu-chouka.pages.dev'
TAKEDOWN = None   # how an uploader asks to be removed, e.g. an email; None keeps the placeholder text

subprocess.run([sys.executable, str(ROOT / 'tools' / 'inline_data.py'), str(SOURCE)], check=True)
s = SOURCE.read_text(encoding='utf-8')


def swap(old, new):
    global s
    assert s.count(old) == 1, old
    s = s.replace(old, new)


swap("const AVATAR_MODE = 'atlas';", "const AVATAR_MODE = 'url';")
s, n = re.subn(r"const SITE_URL = '[^']*';[^\n]*", "const SITE_URL = '%s';" % SITE, s)
assert n == 1
# the cheat switch and its panel are cut out of the public page entirely
s, n1 = re.subn(r'/\*DEBUG\*/.*?/\*/DEBUG\*/', '', s, flags=re.S)
s, n2 = re.subn(r'<!--DEBUG-->.*?<!--/DEBUG-->', '', s, flags=re.S)
assert n1 == 5 and n2 == 2, (n1, n2)
assert '调试' not in s and 'dbgBtn' not in s and "id=\"force\"" not in s
swap('<meta name="description"', '''<meta property="og:type" content="website">
<meta property="og:title" content="UP主抽卡">
<meta property="og:description" content="星幕开播、流星出金：抽一张 B 站 UP 主卡。支持简体、繁體、日本語、English。">
<meta property="og:url" content="%s/">
<meta property="og:image" content="%s/share-cover.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="%s/share-cover.jpg">
<meta name="description"''' % (SITE, SITE, SITE))
if TAKEDOWN:
    # without data-i18n the contact stays as written in every language
    swap('<span id="takedown" data-i18n="contactTbd">联系方式待补充</span>', '<span id="takedown">%s</span>' % TAKEDOWN)
OUT.mkdir(exist_ok=True)
(OUT / 'index.html').write_text(s, encoding='utf-8')
shutil.copy(SOURCE.parent / 'bg.jpg', OUT / 'bg.jpg')   # the painted background
shutil.copy(SOURCE.parent / 'mascot.webp', OUT / 'mascot.webp')   # 鲸喜, the mascot's poses
shutil.copy(SOURCE.parent / 'share-cover.jpg', OUT / 'share-cover.jpg')   # the link-preview picture (tools/make_cover.py)
shutil.copytree(SOURCE.parent / 'music', OUT / 'music', dirs_exist_ok=True)   # the owner's songs (the synth loop needs no file)
# some chat apps (older WeChat) take the first big picture on the page as the link's thumbnail: put the cover first, off screen
s = s.replace('<div id="scene"', '<img src="share-cover.jpg" alt="" aria-hidden="true" width="300" height="158" style="position:fixed;left:-9999px;top:0">\n<div id="scene"', 1)
(OUT / 'index.html').write_text(s, encoding='utf-8')
(OUT / '_headers').write_text('/*\n  Referrer-Policy: no-referrer\n  X-Content-Type-Options: nosniff\n/music/*\n  Cache-Control: public, max-age=604800\n', encoding='utf-8')
print('site/index.html', len(s.encode('utf-8')) // 1024, 'KB')
