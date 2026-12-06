// Records the real page as smooth footage: the page's clock runs K× slower (JS time, timers, rAF, CSS/WAAPI
// animations), the screencast grabs frames as fast as Chrome paints them, and assemble() lays them back out
// on the page's own (slowed) clock at 30 fps — so a take gets ~K× the frames Chrome could paint in real time.
import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

export const K = +(process.env.K || 4);
export const BASE = process.env.BASE || 'http://127.0.0.1:8790/';
const SLOW = `(() => {
  const K = ${K}; window.__K = K;
  const rp = performance.now.bind(performance), rd = Date.now, p0 = rp(), d0 = rd();
  performance.now = () => p0 + (rp() - p0) / K;
  Date.now = () => Math.round(d0 + (rd() - d0) / K);
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = cb => raf(() => cb(performance.now()));
  const st = window.setTimeout.bind(window), si = window.setInterval.bind(window);
  window.setTimeout = (f, ms, ...a) => st(f, (+ms || 0) * K, ...a);
  window.setInterval = (f, ms, ...a) => si(f, (+ms || 0) * K, ...a);
})();`;

export async function open({ seedFn, lang = 'zh' } = {}) {
  const browser = await puppeteer.launch({ headless: true, args: ['--hide-scrollbars', '--mute-audio', '--force-color-profile=srgb'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument(SLOW);
  await page.evaluateOnNewDocument(`(() => { try {
    localStorage.setItem('gacha-lang', '${lang}'); localStorage.setItem('gacha-mute', '0'); localStorage.setItem('gacha-multi', '10');
  } catch (e) {} })();`);
  const cdp = await page.createCDPSession();
  await cdp.send('Animation.enable');
  const slowCss = () => cdp.send('Animation.setPlaybackRate', { playbackRate: 1 / K });
  page.on('framenavigated', f => { if (f === page.mainFrame()) slowCss().catch(() => {}); });
  page.on('console', m => { if (m.type() === 'error') console.log('  [page error]', m.text()); });
  page.on('pageerror', e => console.log('  [page exception]', e.message));
  await page.goto(BASE + `?lang=${lang}`, { waitUntil: 'networkidle2', timeout: 90000 });
  await slowCss();
  if (seedFn) { await page.evaluate(seedFn); await page.reload({ waitUntil: 'networkidle2', timeout: 90000 }); await slowCss(); }
  await page.evaluate(() => document.fonts.ready);
  return { browser, page, cdp };
}
// wait in page time
export const vw = ms => new Promise(r => setTimeout(r, ms * K));

export async function record(ctx, name, script) {
  const dir = path.join('capture/takes', name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const frames = []; let n = 0;
  const onFrame = async ({ data, metadata, sessionId }) => {
    const f = `${String(n++).padStart(5, '0')}.jpg`; fs.writeFileSync(path.join(dir, f), Buffer.from(data, 'base64'));
    frames.push({ f, t: metadata.timestamp }); ctx.cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  };
  ctx.cdp.on('Page.screencastFrame', onFrame);
  await ctx.cdp.send('Page.startScreencast', { format: 'jpeg', quality: 94, everyNthFrame: 1, maxWidth: 1170, maxHeight: 2532 });
  const marks = []; const t0 = Date.now() / 1000;
  const mark = label => marks.push({ label, t: (Date.now() / 1000 - t0) / K });
  await vw(150);
  await script({ ...ctx, mark });
  await ctx.cdp.send('Page.stopScreencast'); ctx.cdp.off('Page.screencastFrame', onFrame);
  const base = frames.length ? frames[0].t : 0;
  const span = frames.length ? (frames[frames.length - 1].t - base) / K : 0;
  fs.writeFileSync(path.join(dir, 'frames.json'), JSON.stringify({ K, frames: frames.map(x => ({ f: x.f, t: (x.t - base) / K })), marks }, null, 1));
  console.log(`${name}: ${frames.length} frames over ${span.toFixed(2)}s page time = ${(frames.length / Math.max(span, 1e-6)).toFixed(1)} fps`);
  assemble(name);
}
// lay the frames out on the page clock at 30 fps (each output frame = the newest grabbed frame at that moment).
// Written as an exact numbered sequence (hard links) read at -framerate 30, so no output frame is ever duplicated
// or dropped by timestamp rounding (an earlier concat-with-durations build repeated every 6th frame).
export function assemble(name, fps = 30) {
  const dir = path.join('capture/takes', name), meta = JSON.parse(fs.readFileSync(path.join(dir, 'frames.json')));
  const fr = meta.frames; if (!fr.length) return;
  const end = fr[fr.length - 1].t + 0.2, seq = path.join(dir, 'seq');
  fs.rmSync(seq, { recursive: true, force: true }); fs.mkdirSync(seq);
  let j = 0;
  for (let i = 0; i / fps < end; i++) {
    const t = i / fps; while (j + 1 < fr.length && fr[j + 1].t <= t) j++;
    fs.linkSync(path.join(dir, fr[j].f), path.join(seq, `${String(i).padStart(5, '0')}.jpg`));
  }
  fs.mkdirSync('public/clips', { recursive: true });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(fps), '-i', path.join(seq, '%05d.jpg'), '-vf', 'scale=1170:2532:flags=lanczos,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-movflags', '+faststart', `public/clips/${name}.mp4`]);
  fs.rmSync(seq, { recursive: true, force: true });
}
