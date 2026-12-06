"""Builds the card list from everything fetched.

    python3 tools/build_list.py

Reads data/raw/ (cards.json from fetch_ups.py: profiles with likes and ranking zones; search_users.json from
fetch_search.py: thousands of uploaders from the user search) and writes
- data/ups.json   every uploader on the cards, most followers first (what the page loads)
- 名单初稿.md      a summary for a person to look through: the top rarities in full, counts for the rest

Rules:
- at least MIN_FANS followers and MIN_VIDEOS videos (drops accounts that only repost or never upload)
- institutional accounts (B站 certification type 1: media, government, companies, game studios) and
  names with 官方 are left out; so is anyone in data/exclude.txt (one UID or nickname per line)
- rarity by fans: LR ≥1000万, UR ≥500万, SSR ≥200万, SR ≥100万, R ≥50万, N ≥10万 (the page works it out again)
- signatures lose contact details (emails, WeChat, business enquiries); what is left is cut to 30 chars
- zone: from the zone rankings when known, else from the B站 certification, else from a topic word in
  the name (美食, 游戏 …), else 综合
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / 'data' / 'raw'
MIN_FANS = 100_000
MIN_VIDEOS = 5
TIERS = [('LR', 10_000_000), ('UR', 5_000_000), ('SSR', 2_000_000), ('SR', 1_000_000), ('R', 500_000), ('N', MIN_FANS)]
TITLE_ZONES = [('游戏', '游戏'), ('动漫', '动画'), ('动画', '动画'), ('音乐', '音乐'), ('舞蹈', '舞蹈'), ('科技', '科技'), ('数码', '科技'), ('科普', '知识'),
               ('知识', '知识'), ('历史', '知识'), ('财经', '知识'), ('军事', '知识'), ('鬼畜', '鬼畜'), ('影视', '影视'), ('搞笑', '娱乐'),
               ('娱乐', '娱乐'), ('汽车', '汽车'), ('美食', '美食'), ('时尚', '时尚'), ('美妆', '时尚'), ('运动', '运动'), ('健身', '运动'),
               ('生活', '生活'), ('萌宠', '动物圈'), ('动物', '动物圈'), ('国创', '国创')]
CONTACT = re.compile(r'@|合作|商务|商单|vx|VX|Vx|微信|wechat|wx|QQ|qq|邮箱|\d{5,}|\.com|\.cn|淘宝|店铺|小店|公众号|微博|抖音|粉丝群|群号|私信|联系|工作|小号|官方账号|假冒|认准|唯一|wb|WB|Wb')
SPLIT = re.compile(r'[｜|丨/\n\r。；;！!]+|\s{2,}')


def zone_of(ranked, title, topics):
    if ranked:
        return max(ranked.items(), key=lambda z: z[1])[0]
    for word, zone in TITLE_ZONES:
        if word in (title or ''):
            return zone
    if topics:
        return max(topics.items(), key=lambda z: z[1])[0]
    return '综合'


def clean_sign(sign):
    kept = [part.strip(' ，,。；;·~') for part in SPLIT.split(sign or '') if part.strip() and not CONTACT.search(part)]
    text = '，'.join(p for p in kept if p)
    return text[:30] + ('…' if len(text) > 30 else '')


def clean_title(title):
    title = (title or '').replace('bilibili ', '').replace('bilibili', '').strip()
    return title.split('、')[0] if title else ''


def tier_of(fans):
    for tier, least in TIERS:
        if fans >= least:
            return tier
    return None


def load(name, default):
    path = RAW / name
    return json.loads(path.read_text(encoding='utf-8')) if path.exists() else default


def main():
    candidates = load('candidates.json', {})
    cards = {m: c for m, c in load('cards.json', {}).items() if 'skip' not in c}
    searched = load('search_users.json', {})
    exclude_file = ROOT / 'data' / 'exclude.txt'
    exclude = {line.strip() for line in exclude_file.read_text(encoding='utf-8').splitlines() if line.strip()} if exclude_file.exists() else set()
    left_out = {'机构账号': 0, '名字带官方': 0, '手动排除': 0, '视频太少': 0}
    people = []
    for mid in set(cards) | set(searched):
        card, found = cards.get(mid, {}), searched.get(mid, {})
        p = dict(card)
        for key in ('name', 'face', 'sign', 'fans', 'videos', 'official_type', 'official_title'):   # the search is newer
            if found.get(key) not in (None, ''):
                p[key] = found[key]
        fans, name = p.get('fans') or 0, p.get('name') or ''
        if fans < MIN_FANS:
            continue
        if p.get('official_type') == 1:
            left_out['机构账号'] += 1; continue
        if '官方' in name:
            left_out['名字带官方'] += 1; continue
        if mid in exclude or name in exclude:
            left_out['手动排除'] += 1; continue
        if (p.get('videos') or 0) < MIN_VIDEOS:
            left_out['视频太少'] += 1; continue
        title = clean_title(p.get('official_title'))
        people.append({
            'mid': int(mid), 'name': name, 'face': re.sub(r'^(https?:)?//', 'https://', p.get('face') or ''), 'fans': fans, 'tier': tier_of(fans),
            'zone': zone_of((candidates.get(mid) or {}).get('zones'), title, found.get('topics')), 'sign': clean_sign(p.get('sign')),
            'title': title, 'videos': p.get('videos') or 0, 'likes': card.get('likes') or 0,
        })
    people.sort(key=lambda u: (-u['fans'], u['mid']))
    for i, u in enumerate(people):
        u['no'] = i + 1
    (ROOT / 'data' / 'ups.json').write_text(json.dumps(people, ensure_ascii=False, indent=0), encoding='utf-8')
    write_review(people, left_out)
    print('cards:', len(people), {t: sum(1 for u in people if u['tier'] == t) for t, _ in TIERS}, 'left out:', left_out)


def fans_text(n):
    return '%.2f亿' % (n / 1e8) if n >= 1e8 else '%d万' % round(n / 1e4)


def write_review(people, left_out):
    names = {'LR': '神话', 'UR': '传说', 'SSR': '特级', 'SR': '超稀有', 'R': '稀有', 'N': '普通'}
    lines = ['# UP主抽卡 · 名单', '',
             '数据来自 B 站公开资料（各区排行榜、「入站必刷」、按粉丝数排序的用户搜索）。共 **%d** 位 UP 主，稀有度按粉丝数分：' % len(people),
             'LR ≥1000万 · UR ≥500万 · SSR ≥200万 · SR ≥100万 · R ≥50万 · N ≥10万。', '',
             '| 稀有度 | 人数 |', '|---|---|'] + ['| %s %s | %d |' % (t, names[t], sum(1 for u in people if u['tier'] == t)) for t, _ in TIERS] + ['',
             '**怎么改**：想去掉谁，把昵称或 UID 写进 `data/exclude.txt`（一行一个）告诉我就行。', '',
             '已经排除：机构账号 %d 个（官方媒体、政务、公司、游戏官方号），名字带「官方」的 %d 个，视频不到 %d 个的 %d 个。签名里的商务邮箱、微信等联系方式已去掉。' % (
                 left_out['机构账号'], left_out['名字带官方'], MIN_VIDEOS, left_out['视频太少']), '',
             '下面列出 LR、UR、SSR 的全部人和其余各档粉丝最多的 30 位。', '']
    for tier, _ in TIERS:
        group = [u for u in people if u['tier'] == tier]
        shown = group if tier in ('LR', 'UR', 'SSR') else group[:30]
        lines += ['## %s %s · %d 人' % (tier, names[tier], len(group)) + ('' if len(shown) == len(group) else '（列出前 %d）' % len(shown)), '',
                  '| 编号 | 昵称 | 粉丝 | 分区 | 认证 |', '|---|---|---|---|---|']
        for u in shown:
            lines.append('| %d | [%s](https://space.bilibili.com/%d) | %s | %s | %s |' % (
                u['no'], u['name'].replace('|', '｜'), u['mid'], fans_text(u['fans']), u['zone'], (u['title'] or '—').replace('|', '｜')))
        lines.append('')
    (ROOT / '名单初稿.md').write_text('\n'.join(lines), encoding='utf-8')


if __name__ == '__main__':
    main()
