import { spawn } from 'node:child_process';
const jobs = [['test/combos.mjs'], ['test/layers.mjs'], ['test/ui.mjs', 'masaustu'], ['test/ui.mjs', 'iphone'], ['test/ui.mjs', 'android']], extra = process.argv.slice(2);
const go = j => new Promise(r => spawn(process.execPath, j[0].includes('ui') ? [...j, ...extra] : j, { stdio: 'inherit' }).on('exit', r));
const code = [...await Promise.all(jobs.slice(0, 2).map(go)), ...await Promise.all(jobs.slice(2).map(go))]; // iki grup: makineyi boğmadan paralel
process.exit(code.some(Boolean) ? 1 : 0);
