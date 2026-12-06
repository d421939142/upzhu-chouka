import { open, record, vw } from './rec.mjs';
const only = process.argv.slice(2);
// A demo collection (fixed seed): ~270 cards across the rarities, some duplicates for 命座, one SSR at 6 copies
// (its next copy makes it 满命), a few already 满命; achievements/milestones already earned are marked done.
const seed = () => {
  let s = 20261201; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const owned = {}, want = { N: 130, R: 80, SR: 40, SSR: 16, UR: 5, LR: 1 };
  for (const [tier, n] of Object.entries(want)) {
    const pool = BY_TIER[tier].slice();
    for (let i = 0; i < n && pool.length; i++) {
      const u = pool.splice(Math.floor(rnd() * pool.length), 1)[0], r = rnd();
      owned[u.mid] = r < .5 ? 1 : r < .7 ? 2 : r < .8 ? 3 : r < .88 ? 4 : r < .94 ? 5 : 7;
    }
  }
  const ssr = Object.keys(owned).map(Number).filter(m => UP_BY_MID.get(m).tier === 'SSR');
  owned[ssr[0]] = 6; localStorage.setItem('demo-c6', ssr[0]);
  const d = new Date(), today = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  save = upgradeSave({ v: 1, points: 0, pulls: 0, owned, daily: { day: today, streak: 3 } });
  const st = save.stats; let pulls = 0;
  for (const [mid, k] of Object.entries(owned)) { const u = UP_BY_MID.get(+mid); st.tiers[u.tier] += k; pulls += k;
    for (let i = 0; i < k; i++) save.history.push([Date.now() - Math.floor(rnd() * 6e8), +mid, TIERS.indexOf(u.tier), i ? 0 : 1, rnd() < .7 ? 10 : 1]); }
  save.history.sort((a, b) => b[0] - a[0]); save.history.length = Math.min(300, save.history.length);
  save.pulls = pulls; st.singles = 60; st.multis = 41; st.earned = 9800; st.pokes = 12; st.maxDry = 74; st.langs = ['zh'];
  checkAch(); checkMilestones(); achQueue.length = 0;
  save.achSeen = Object.keys(save.ach).length; save.points = 3280; persist();
  localStorage.setItem('gacha-track', '1'); localStorage.setItem('gacha-music', '1');
};
const idle = page => page.evaluate(() => {
  closeSheets(); closeAll(); $('#dex').hidden = true; document.body.classList.remove('sheeted', 'over');
  forced = null; mascotHush(); achQueue.length = 0;
});
const tap = async (page, sel) => { const el = await page.waitForSelector(sel, { visible: true, timeout: 20000 }); const b = await el.boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
const tapAt = (page, x, y) => page.mouse.click(x, y);

const ctx = await open({ seedFn: seed });
const { page } = ctx;
await tapAt(page, 60, 30);   // a first tap: the page may make sound now (the music chip shows the song playing)
await vw(1500);
await page.evaluate(() => mascotHush());

const takes = {
  async idle({ page, mark }) { await vw(1200); await page.evaluate(() => mascotSay('这位客官，挂机是要收费的～', 'smug')); mark('say'); await vw(7500); },
  async poke({ page, mark }) {
    await page.evaluate(() => mascotHush()); await vw(600);
    for (let i = 0; i < 9; i++) { await tap(page, '#mascot'); mark('poke' + i); await vw(i < 3 ? 900 : 650); }
    await vw(1800);
    for (let i = 0; i < 4; i++) { await tap(page, '#mascot'); mark('poke-sulk' + i); await vw(700); }
    await vw(3500);
  },
  async single_sr({ page, mark }) { await page.evaluate(() => { forced = 'SR'; }); await vw(500); await tap(page, '#one'); mark('press'); await vw(9000); },
  async ten({ page, mark }) {
    await page.evaluate(() => { forced = 'SSR'; }); await vw(400); await tap(page, '#ten'); mark('press');
    for (let i = 0; i < 40; i++) {   // gold cards wait for a tap: give each one a moment, then tap on
      await vw(500);
      const waiting = await page.evaluate(() => !!tapWaiter && phase === 'reveal');
      if (waiting) { await vw(1400); await tap(page, '#catcher'); mark('tap'); }
      if (await page.evaluate(() => !busy)) break;
    }
    mark('done'); await vw(3500);
  },
  async hundred({ page, mark }) {
    await tap(page, '#multi button[data-n="100"]'); await vw(900); mark('chip');
    await tap(page, '#ten'); mark('press'); await vw(1600); await tap(page, '#skip'); mark('skip');
    for (let i = 0; i < 30 && await page.evaluate(() => busy); i++) await vw(300);
    mark('done'); await vw(4000);
    await page.evaluate(() => { multiN = 10; store.set('gacha-multi', 10); syncMulti(); });
  },
  async rates({ page, mark }) { await vw(500); await tap(page, '#rates'); mark('open'); await vw(4500); },
  async lr({ page, mark }) { await page.evaluate(() => { forced = 'LR'; }); await vw(400); await tap(page, '#one'); mark('press'); await vw(11000); },
  async cons({ page, mark }) {
    await vw(400); await page.evaluate(() => { const up = UP_BY_MID.get(+localStorage.getItem('demo-c6')); single({ up }); }); mark('press'); await vw(10000);
  },
  async dex({ page, mark }) {
    await tap(page, '#dexBtn'); mark('open'); await vw(1600);
    await page.evaluate(() => { const l = $('#dexList'); l.style.scrollBehavior = 'smooth'; });
    for (let i = 0; i < 6; i++) { await page.evaluate(() => $('#dexList').scrollBy({ top: 260, behavior: 'smooth' })); await vw(700); }
    await vw(1200);
  },
  async ach({ page, mark }) {
    await tap(page, '#dexBtn'); await vw(500); await tap(page, '#dexTabs [data-tab="ach"]'); mark('ach'); await vw(2600);
    await tap(page, '#dexTabs [data-tab="stats"]'); mark('stats'); await vw(3000);
  },
  async shop({ page, mark }) { await tap(page, '#ptsBtn'); mark('open'); await vw(3200); await page.evaluate(() => { const s = $('#shop'); (s.querySelector('.sheetBody') || s).scrollBy({ top: 300, behavior: 'smooth' }); }); await vw(2200); },
  async uppool({ page, mark }) { await tap(page, '#poolTabs [data-pool="up"]'); mark('open'); await vw(3800); },
  async lang({ page, mark }) {
    await vw(600); await tap(page, '#nowPlay'); mark('song'); await vw(2600);
    await tap(page, '#langBtn'); mark('sheet'); await vw(1200); await tap(page, '#langList [data-l="ja"]'); mark('ja'); await vw(1800);
    await tap(page, '#langBtn'); await vw(900); await tap(page, '#langList [data-l="en"]'); mark('en'); await vw(1800);
    await tap(page, '#langBtn'); await vw(900); await tap(page, '#langList [data-l="zh"]'); mark('zh'); await vw(1500);
  },
};
for (const [name, fn] of Object.entries(takes)) {
  if (only.length && !only.includes(name)) continue;
  await idle(page); await vw(700);
  await record(ctx, name, fn);
}
await ctx.browser.close();
