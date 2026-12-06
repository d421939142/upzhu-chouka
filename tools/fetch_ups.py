"""Collects public profile data of well-known Bilibili uploaders, slowly.

    python3 tools/fetch_ups.py            # resumes where it stopped
    python3 tools/fetch_ups.py --max 700  # how many profiles to fetch at most

1. Candidates: owners of the videos on each zone's ranking, plus 入站必刷 (classic videos).
2. Profiles: for each candidate, the public card (nickname, avatar URL, fans, signature, videos,
   likes, certification). Institutional accounts (官方媒体、政务、企业、游戏官方号) are skipped later.
Requests are spaced 2.5-4 s apart, like a person browsing; on a risk-control reply it waits a minute
and tries again a few times, then stops. Everything is saved as it goes (data/raw/), so it can resume.
Only stdlib.
"""
import argparse
import http.cookiejar
import json
import random
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / 'data' / 'raw'
UA = ('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) '
      'Chrome/130.0 Safari/537.36')
# main zones (old ids, which the ranking still accepts) -> the zone name shown on cards
ZONES = {
    1: '动画', 168: '国创', 3: '音乐', 129: '舞蹈', 4: '游戏', 36: '知识', 188: '科技', 234: '运动',
    223: '汽车', 160: '生活', 211: '美食', 217: '动物圈', 119: '鬼畜', 155: '时尚', 5: '娱乐', 181: '影视',
}

jar = http.cookiejar.CookieJar()
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))


def get(url, referer='https://www.bilibili.com/'):
    request = urllib.request.Request(url, headers={'User-Agent': UA, 'Referer': referer})
    with opener.open(request, timeout=20) as response:
        return json.loads(response.read().decode('utf-8'))


def polite(url):
    """One request after a human-like pause; waits out risk control a few times, then gives up."""
    for attempt in range(4):
        time.sleep(random.uniform(2.5, 4.0))
        try:
            data = get(url)
        except Exception as error:  # network hiccup
            print('  network:', error, flush=True)
            time.sleep(20)
            continue
        if data.get('code') == 0:
            return data
        if data.get('code') in (-352, -412, -509, -799):
            print('  risk control', data.get('code'), '- waiting a minute', flush=True)
            time.sleep(60 + attempt * 60)
            warm_up()
            continue
        return data  # e.g. account closed: let the caller skip it
    print('stopped: risk control did not clear', flush=True)
    sys.exit(2)


def warm_up():
    """Visit the home page first, as a browser would, to get the normal visitor cookie."""
    request = urllib.request.Request('https://www.bilibili.com/', headers={'User-Agent': UA})
    opener.open(request, timeout=20).read()


def load(name, default):
    path = RAW / name
    return json.loads(path.read_text(encoding='utf-8')) if path.exists() else default


def save(name, value):
    RAW.mkdir(parents=True, exist_ok=True)
    tmp = RAW / (name + '.tmp')
    tmp.write_text(json.dumps(value, ensure_ascii=False, indent=1), encoding='utf-8')
    tmp.replace(RAW / name)


def collect_candidates():
    candidates = load('candidates.json', {})   # mid -> {name, zones: {zone: count}, precious}
    done = set(load('candidate_sources.json', []))

    def add(owner, zone, precious=False):
        mid = str(owner['mid'])
        c = candidates.setdefault(mid, {'name': owner['name'], 'zones': {}, 'precious': False})
        if zone:
            c['zones'][zone] = c['zones'].get(zone, 0) + 1
        c['precious'] = c['precious'] or precious

    if 'precious' not in done:
        data = polite('https://api.bilibili.com/x/web-interface/popular/precious?page_size=100&page=1')
        for v in (data.get('data') or {}).get('list', []):
            add(v['owner'], None, True)
        done.add('precious')
        save('candidates.json', candidates)
        save('candidate_sources.json', sorted(done))
        print('入站必刷:', len(candidates), 'uploaders', flush=True)
    for rid, zone in ZONES.items():
        key = 'rank%d' % rid
        if key in done:
            continue
        data = polite('https://api.bilibili.com/x/web-interface/ranking/v2?rid=%d&type=all' % rid)
        for v in (data.get('data') or {}).get('list', []):
            add(v['owner'], zone)
        done.add(key)
        save('candidates.json', candidates)
        save('candidate_sources.json', sorted(done))
        print('%s区排行: now %d uploaders' % (zone, len(candidates)), flush=True)
    return candidates


def fetch_cards(candidates, limit):
    cards = load('cards.json', {})
    # classic-video uploaders first, then whoever shows up on most rankings
    order = sorted(candidates, key=lambda m: (not candidates[m]['precious'], -sum(candidates[m]['zones'].values())))
    todo = [m for m in order if m not in cards][:max(0, limit - len(cards))]
    print('profiles: %d saved, %d to fetch' % (len(cards), len(todo)), flush=True)
    for i, mid in enumerate(todo):
        data = polite('https://api.bilibili.com/x/web-interface/card?mid=%s' % mid)
        if data.get('code') != 0:
            cards[mid] = {'skip': data.get('code')}
        else:
            d = data['data']
            card = d['card']
            official = card.get('Official') or {}
            cards[mid] = {
                'name': card.get('name'), 'face': card.get('face'), 'sign': card.get('sign', ''),
                'fans': d.get('follower') or card.get('fans'), 'videos': d.get('archive_count'),
                'likes': d.get('like_num'), 'official_type': official.get('type', -1),
                'official_title': official.get('title', ''), 'level': (card.get('level_info') or {}).get('current_level'),
            }
        if i % 10 == 9 or i == len(todo) - 1:
            save('cards.json', cards)
            print('  %d/%d  %s' % (i + 1, len(todo), cards[mid].get('name')), flush=True)
    save('cards.json', cards)
    return cards


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--max', type=int, default=700)
    args = parser.parse_args()
    warm_up()
    found = collect_candidates()
    fetch_cards(found, args.max)
    print('done', flush=True)
