import { assemble } from '../capture/rec.mjs';
for (const n of ['idle', 'poke', 'single_sr', 'ten', 'hundred', 'rates', 'lr', 'cons', 'dex', 'ach', 'shop', 'uppool', 'lang']) { assemble(n); console.log('reassembled', n); }
