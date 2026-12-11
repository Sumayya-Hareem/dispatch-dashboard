// Shared by the Dispatch tests. Run a static server in the site folder first:  python3 -m http.server 8803
const { chromium } = require(process.env.PLAYWRIGHT_PATH || '/opt/npm-tools/node_modules/playwright');
exports.BASE = process.env.BASE || 'http://localhost:8803/';
exports.launch = async (w = 1280, h = 800, scheme = 'light') => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme });
  await ctx.addInitScript(() => { try { if (!localStorage.getItem('dsp-session') && !sessionStorage.getItem('nosess')) localStorage.setItem('dsp-session', JSON.stringify({ name: 'Maryam Siddiqui', role: 'Shift lead' })); } catch (e) {} });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|fonts\.g|net::ERR/.test(m.text())) errs.push('CONSOLE ' + m.text()); });
  return { browser, ctx, page, errs };
};
let fails = 0;
exports.check = (name, ok, extra) => { if (ok) console.log('  ok   ' + name); else { fails++; console.log('  FAIL ' + name + (extra !== undefined ? '  -> ' + JSON.stringify(extra) : '')); } };
exports.done = (errs) => { exports.check('no console errors', errs.length === 0, errs); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0); };
