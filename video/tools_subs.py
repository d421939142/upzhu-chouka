# Subtitle units for every narration line: edge-tts gives sentence timings; sentences longer than MAXC
# characters split at their commas / dashes, the time shared by character count. Output: src/subs.json
import json, re
MAXC = 9
def srt(path):
    out = []
    for blk in open(path, encoding='utf-8').read().strip().split('\n\n'):
        ln = blk.strip().split('\n'); a, b = ln[1].split(' --> ')
        ts = lambda s: int(s[:2]) * 3600 + int(s[3:5]) * 60 + float(s[6:].replace(',', '.'))
        out.append((ts(a), ts(b), ''.join(ln[2:])))
    return out
def pieces(text):
    parts = re.findall(r'[^，；：、——…]+[，；：、]?|——|…+', text)
    parts = [p for p in parts if p.strip()]
    units, cur = [], ''
    for p in parts:
        if p in ('——',) or re.fullmatch(r'…+', p): cur += p; continue
        if cur and len(re.sub(r'[，。；：！？、—…]', '', cur + p)) > MAXC: units.append(cur); cur = p
        else: cur += p
    if cur: units.append(cur)
    return units
subs = {}
for l in json.load(open('vo_lines.json')):
    res = []
    for a, b, text in srt(f"public/vo/{l['id']}.srt"):
        us = pieces(text); n = [max(1, len(re.sub(r'[，。；：！？、—…]', '', u))) for u in us]; tot = sum(n); t = a
        for u, k in zip(us, n):
            d = (b - a) * k / tot
            clean = re.sub(r'[，；、：。]$', '', u).strip()
            clean = re.sub(r'(?i)up(?=[主池])', 'UP', clean)   # the voice reads lowercase up; the screen shows UP
            res.append({'from': round(t, 3), 'to': round(t + d, 3), 'text': clean}); t += d
    subs[l['id']] = res
json.dump(subs, open('src/subs.json', 'w'), ensure_ascii=False, indent=1)
for k, v in subs.items(): print(k, ' | '.join(f"{x['from']:.2f} {x['text']}" for x in v))
