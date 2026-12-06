import { open, record, vw } from './rec.mjs';
const ctx = await open();
await record(ctx, 'test_idle', async () => { await vw(3000); });
await ctx.browser.close();
