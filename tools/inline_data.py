"""Puts the card list into a page (between the /*UPS*/ markers), compactly.
    python3 tools/inline_data.py <page.html>
data/ups.json is already sorted by followers, so a card's number is its place in the list and its rarity
follows from its followers (the page works both out). Each entry: [uid, nickname, fans, zone, certification,
videos, likes, signature, avatar]; an avatar on B站's usual face path is shortened to its host digit + file
name ('1abc….jpg' = https://i1.hdslb.com/bfs/face/abc….jpg), anything else keeps its address without 'https:'."""
import json, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
FACE = re.compile(r'^https?://i(\d)\.hdslb\.com/bfs/face/(.+)$')


def short_face(url):
    m = FACE.match(url or '')
    return m.group(1) + m.group(2) if m else re.sub(r'^https?:', '', url or '')


ups = json.loads((ROOT / 'data' / 'ups.json').read_text(encoding='utf-8'))
rows = [[u['mid'], u['name'], u['fans'], u['zone'], u['title'], u['videos'], u['likes'], u['sign'], short_face(u['face'])] for u in ups]
page = Path(sys.argv[1])
text = page.read_text(encoding='utf-8')
data = json.dumps(rows, ensure_ascii=False, separators=(',', ':'))
text, n = re.subn(r'/\*UPS\*/.*?/\*UPS\*/', lambda m: '/*UPS*/' + data + '/*UPS*/', text, flags=re.S)
assert n == 1, 'marker not found'
page.write_text(text, encoding='utf-8')
print('inlined', len(rows), 'uploaders,', len(data.encode('utf-8')) // 1024, 'KB')
