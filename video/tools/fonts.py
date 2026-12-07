# Fetch font subsets containing exactly the characters used in src/ (Google Fonts css2 `text=` subsetting).
# Rerun after changing any on-screen text:  python3 tools/fonts.py
import re, urllib.request, urllib.parse, glob
txt = ''.join(open(f, encoding='utf-8').read() for f in glob.glob('src/**/*.tsx', recursive=True) + glob.glob('src/*.ts') + ['src/subs.json'])
text = ''.join(sorted(set(c for c in txt if ord(c) > 0x2000) | set(chr(c) for c in range(0x20, 0x7f))))
UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
def get(family, wght, out, t):
    css = urllib.request.urlopen(urllib.request.Request('https://fonts.googleapis.com/css2?' + urllib.parse.urlencode({'family': f'{family}:wght@{wght}', 'text': t, 'display': 'block'}), headers={'User-Agent': UA})).read().decode()
    src = re.findall(r"url\((https://[^)]+)\)", css)[0]
    open(f'public/fonts/{out}', 'wb').write(urllib.request.urlopen(urllib.request.Request(src, headers={'User-Agent': UA})).read())
for fam, w, out in [('Noto Serif SC', 900, 'serif-900.woff2'), ('Noto Sans SC', 700, 'sans-700.woff2'), ('Noto Sans SC', 500, 'sans-500.woff2')]: get(fam, w, out, text)
get('Cinzel', 900, 'cinzel-900.woff2', ''.join(chr(c) for c in range(0x20, 0x7f)) + '·×')
print(len(text), 'chars')
