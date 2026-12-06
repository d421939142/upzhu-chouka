"""Collects many more uploaders through B站's public user search, sorted by followers.

    python3 tools/fetch_search.py              # resumes where it stopped
    python3 tools/fetch_search.py --target 12000

One search page gives 20 uploaders with their follower count, certification, video count and signature,
so this is ~20x faster than asking for profiles one by one (fetch_ups.py). Each keyword returns at most
1000 people (50 pages), highest followers first; a keyword is dropped once its page falls under MIN_FANS.
Keywords: topic words (they also hint the zone, e.g. a name with 美食 is probably a food channel), then
common characters in nicknames to sweep everyone else. Stops once TARGET uploaders with MIN_FANS+ are
saved. Requests are spaced 3-5 s apart; the first time B站 refuses (or sends an empty page) it stops
and saves; run it again another day to resume where it left off. Saves to data/raw/search_users.json as it goes. Only stdlib.
"""
import argparse
import hashlib
import http.cookiejar
import json
import random
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / 'data' / 'raw'
MIN_FANS = 100_000
UA = ('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) '
      'Chrome/130.0 Safari/537.36')
# topic words -> the zone a name containing them most likely belongs to
TOPICS = {
    '游戏': '游戏', '解说': '游戏', '电竞': '游戏', '实况': '游戏', '原神': '游戏', '我的世界': '游戏', '王者': '游戏', '主机': '游戏', '单机': '游戏',
    '科技': '科技', '数码': '科技', '评测': '科技', '测评': '科技', '极客': '科技', '编程': '科技', '程序员': '科技', '手机': '科技', '电脑': '科技',
    '知识': '知识', '科普': '知识', '历史': '知识', '财经': '知识', '读书': '知识', '老师': '知识', '教授': '知识', '博士': '知识', '英语': '知识',
    '法律': '知识', '心理': '知识', '军事': '知识', '地理': '知识', '学长': '知识', '学姐': '知识',
    '音乐': '音乐', '翻唱': '音乐', '吉他': '音乐', '钢琴': '音乐', '乐队': '音乐', '说唱': '音乐', '唱歌': '音乐', '歌手': '音乐', '弹唱': '音乐',
    '舞蹈': '舞蹈', '跳舞': '舞蹈', '宅舞': '舞蹈',
    '动画': '动画', '动漫': '动画', '二次元': '动画', '配音': '动画', '手书': '动画', '番剧': '动画', '声优': '动画', '漫画': '动画',
    '鬼畜': '鬼畜', '美食': '美食', '吃播': '美食', '料理': '美食', '厨房': '美食', '烘焙': '美食', '大胃王': '美食',
    '汽车': '汽车', '车评': '汽车', '赛车': '汽车', '摩托': '汽车',
    '健身': '运动', '篮球': '运动', '足球': '运动', '运动': '运动', '体育': '运动', '瑜伽': '运动', '跑步': '运动',
    '美妆': '时尚', '穿搭': '时尚', '时尚': '时尚', '化妆': '时尚', '仿妆': '时尚',
    '生活': '生活', '日常': '生活', 'vlog': '生活', '旅行': '生活', '摄影': '生活', '手工': '生活', '三农': '生活', '装修': '生活', '画画': '生活',
    '萌宠': '动物圈', '宠物': '动物圈', '喵星人': '动物圈', '汪星人': '动物圈', '动物': '动物圈',
    '影视': '影视', '电影': '影视', '影评': '影视', '剪辑': '影视', '导演': '影视', '追剧': '影视',
    '搞笑': '娱乐', '综艺': '娱乐', '段子': '娱乐', '相声': '娱乐', '娱乐': '娱乐',
}
COMMON = list('小大老阿君酱菌哥姐妹叔爷王李张陈刘杨黄林周吴徐孙马朱胡郭何罗高郑梁谢宋唐许韩冯邓曹彭曾萧田董袁潘蒋蔡余杜叶程苏魏吕丁任沈姚卢姜崔钟谭陆汪范金石廖贾夏韦付方白邹孟熊秦邱江尹薛闫段雷侯龙史陶黎贺顾毛郝龚邵万钱严覃武戴莫孔向汤'
              '一二三木鱼兔熊狐黑红蓝星月云风山水花子的了不是人天之猫狗喵糖酒茶夜雪雨光梦影野神仙') + [
    '先生', '同学', '少年', '姑娘', '桑', '丸', '仔', '君', 'a', 'e', 'i', 'o', 'u', 'x', 'z', 'k', 'n', 'm', 's', 't', '0', '1', '2', '3', '6', '7', '8', '9']
MIXIN = [46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35, 27, 43, 5, 49, 33, 9, 42, 19, 29, 28, 14, 39, 12, 38,
         41, 13, 37, 48, 7, 16, 24, 55, 40, 61, 26, 17, 0, 1, 60, 51, 30, 4, 22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11, 36, 20, 34, 44, 52]

jar = http.cookiejar.CookieJar()
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
mixin_key = ''
signed_at = 0


def get(url, referer='https://search.bilibili.com/'):
    request = urllib.request.Request(url, headers={'User-Agent': UA, 'Referer': referer, 'Origin': 'https://search.bilibili.com'})
    with opener.open(request, timeout=20) as response:
        return json.loads(response.read().decode('utf-8'))


def warm_up():
    """Home page first, as a browser would (visitor cookie), then today's signing key (WBI)."""
    global mixin_key, signed_at
    opener.open(urllib.request.Request('https://www.bilibili.com/', headers={'User-Agent': UA}), timeout=20).read()
    time.sleep(random.uniform(1.5, 2.5))
    img = get('https://api.bilibili.com/x/web-interface/nav', 'https://www.bilibili.com/')['data']['wbi_img']
    name = lambda u: u.rsplit('/', 1)[1].split('.')[0]
    orig = name(img['img_url']) + name(img['sub_url'])
    mixin_key = ''.join(orig[i] for i in MIXIN)[:32]
    signed_at = time.time()


def signed(params):
    params = dict(params, wts=int(time.time()))
    params = {k: ''.join(c for c in str(v) if c not in "!'()*") for k, v in sorted(params.items())}
    query = urllib.parse.urlencode(params)
    return query + '&w_rid=' + hashlib.md5((query + mixin_key).encode()).hexdigest()


def search(keyword, page):
    """One results page, or None when B站 says no. B站 sometimes answers 'OK' with an empty page instead
    of refusing; that is a refusal too (an empty page is only real past the last page). Either way we stop
    for the day rather than try to get around it. Only a network hiccup is retried."""
    for attempt in range(3):
        time.sleep(random.uniform(3.0, 5.0))
        if time.time() - signed_at > 3600:
            warm_up()
        url = 'https://api.bilibili.com/x/web-interface/wbi/search/type?' + signed(
            {'search_type': 'bili_user', 'keyword': keyword, 'order': 'fans', 'order_sort': 0, 'user_type': 1, 'page': page})
        try:
            data = get(url)
        except Exception as error:
            print('  network:', error, flush=True)
            time.sleep(20)
            continue
        if data.get('code') == 0:
            d = data.get('data') or {}
            if d.get('result') or page > (d.get('numPages') or 0) > 0:
                return d
            print('  empty page (%s p%d): B站 is holding back' % (keyword, page), flush=True)
            return None
        print('  refused', data.get('code'), data.get('message'), flush=True)
        return None
    return None


def load(name, default):
    path = RAW / name
    return json.loads(path.read_text(encoding='utf-8')) if path.exists() else default


def save(name, value):
    RAW.mkdir(parents=True, exist_ok=True)
    tmp = RAW / (name + '.tmp')
    tmp.write_text(json.dumps(value, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    tmp.replace(RAW / name)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--target', type=int, default=12000)
    args = parser.parse_args()
    users = load('search_users.json', {})        # mid -> profile
    done = load('search_done.json', {})          # keyword -> last page fetched, or 'end'
    enough = lambda: sum(1 for u in users.values() if u['fans'] >= MIN_FANS)
    warm_up()
    for keyword in list(TOPICS) + COMMON:
        if enough() >= args.target:
            break
        if done.get(keyword) == 'end':
            continue
        page = int(done.get(keyword, 0)) + 1
        while True:
            data = search(keyword, page)
            if data is None:
                save('search_users.json', users); save('search_done.json', done)
                print('stopped: B站 asked us to slow down; run again another day to resume', flush=True)
                sys.exit(2)
            result = data.get('result') or []
            for u in result:
                mid = str(u['mid'])
                official = u.get('official_verify') or {}
                kept = users.get(mid) or {'topics': {}}
                kept.update({'name': u.get('uname', ''), 'face': u.get('upic', ''), 'sign': u.get('usign', ''), 'fans': u.get('fans') or 0,
                             'videos': u.get('videos') or 0, 'official_type': official.get('type', -1), 'official_title': official.get('desc', ''),
                             'level': u.get('level')})
                if keyword in TOPICS:
                    kept['topics'][TOPICS[keyword]] = kept['topics'].get(TOPICS[keyword], 0) + 1
                users[mid] = kept
            last_fans = result[-1].get('fans', 0) if result else 0
            pages = data.get('numPages') or 0
            done[keyword] = page
            if not result or page >= pages or last_fans < MIN_FANS:
                done[keyword] = 'end'
            if page % 5 == 0 or done[keyword] == 'end':
                save('search_users.json', users); save('search_done.json', done)
                print('%s p%d  last %d fans  | %d uploaders, %d with %d+' % (keyword, page, last_fans, len(users), enough(), MIN_FANS), flush=True)
            if done[keyword] == 'end' or enough() >= args.target:
                break
            page += 1
    save('search_users.json', users); save('search_done.json', done)
    print('done:', len(users), 'uploaders,', enough(), 'with', MIN_FANS, '+ fans', flush=True)


if __name__ == '__main__':
    main()
