const { BASE, launch, check, done } = require('./helpers');
(async () => {
  for (const [w, h, label] of [[1280, 800, 'desktop'], [390, 844, 'mobile']]) {
    console.log(label);
    const { browser, page, errs } = await launch(w, h);
    await page.goto(BASE + 'deliveries.html'); await page.waitForTimeout(250);
    const rows = () => page.locator('#rows tr').count();
    check('15 rows on page 1', (await rows()) === 15);
    check('count text', /of 248 deliveries/.test(await page.textContent('#count')), await page.textContent('#count'));
    await page.click('#chips [data-s="delayed"]');
    const n = await page.locator('#rows tr').count();
    check('delayed filter shows only delayed', (await page.locator('#rows .st-delayed').count()) === n && n > 0);
    await page.fill('#q', 'DSP-48213'); check('search by order id', (await rows()) === 1);
    await page.fill('#q', 'zzzz'); check('empty state shown', await page.isVisible('#none'));
    await page.click('#clear'); check('clear filters resets', (await page.textContent('#count')).includes('248'));
    await page.selectOption('#zone', 'dha'); const dha = await rows(); check('zone filter', dha > 0 && (await page.locator('#rows tr td:nth-child(4)').allTextContents()).every(t => t === 'DHA'));
    await page.selectOption('#zone', ''); await page.check('#unas'); const un = await rows(); check('unassigned toggle', un > 0 && (await page.locator('#rows td:nth-child(7)').allTextContents()).every(t => /No rider/.test(t)));
    await page.uncheck('#unas');
    await page.click('#tbl thead [data-k="promised"]'); const t1 = await page.locator('#rows td:nth-child(8)').allTextContents(); check('sort by promised', t1.length > 1 && [...t1].sort().join() === t1.join() || [...t1].sort().reverse().join() === t1.join(), t1.slice(0, 4));
    await page.click('#next'); check('next page', /Page 2 of/.test(await page.textContent('#pg')));
    await page.click('#prev');
    // detail drawer
    await page.click('#chips [data-s="delayed"]');
    const first = (await page.locator('#rows [data-open]').first().textContent()).trim();
    await page.click('#rows [data-open]'); await page.waitForTimeout(300);
    check('drawer opens with the order', (await page.textContent('#dr-t')).includes(first));
    check('drawer has timeline', (await page.locator('.drawer .tl li').count()) >= 4);
    const sel = await page.$eval('#dr-rider', s => [...s.options].find(o => o.value).value);
    await page.selectOption('#dr-rider', sel); await page.click('#dr-assign'); await page.waitForTimeout(300);
    check('reassign adds a timeline line', /Assigned to/.test(await page.textContent('.drawer .tl')) && (await page.locator('.drawer .tl li').count()) >= 5);
    check('toast shown', /assigned to/.test(await page.textContent('.toast')));
    await page.click('#dr-done'); await page.waitForTimeout(300);
    check('marked delivered in drawer', /Delivered/.test(await page.textContent('.drawer dd, .drawer p')) && (await page.locator('#dr-done').count()) === 0);
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    check('drawer closed with Escape', !(await page.$eval('.drawer', d => d.classList.contains('on'))));
    check('delayed total dropped by one', /of 22 deliveries/.test(await page.textContent('#count')), await page.textContent('#count'));
    // fail flow
    await page.click('#rows [data-open]'); await page.waitForTimeout(250); await page.click('#dr-fail'); await page.waitForTimeout(200);
    check('fail dialog open', await page.isVisible('#fail-r')); await page.selectOption('#fail-r', 'Wrong address'); await page.click('#fail-ok'); await page.waitForTimeout(300);
    check('marked failed', /Wrong address/.test(await page.textContent('.drawer .kv')), await page.textContent('.drawer .kv'));
    await page.keyboard.press('Escape');
    // bulk assign
    await page.click('#chips [data-s="queued"]'); await page.check('#all'); check('bulk bar visible', await page.isVisible('#bulk'));
    const cnt = await rows(); check('bulk count text', (await page.textContent('#bulk-n')).startsWith(String(Math.min(cnt, 15))));
    await page.click('#bulk-go'); check('bulk assign needs rider', /Choose a rider first/.test(await page.textContent('.toast')));
    await page.selectOption('#bulk-rider', { index: 1 }); await page.click('#bulk-go'); await page.waitForTimeout(250);
    check('bulk cleared after assign', !(await page.isVisible('#bulk')));
    check('assigned rows have a rider', (await page.locator('#rows td:nth-child(7)').allTextContents()).filter(t => /No rider/.test(t)).length < cnt);
    // persistence
    await page.reload(); await page.waitForTimeout(250);
    await page.click('#chips [data-s="failed"]'); check('changes persist after reload', /of 11 deliveries/.test(await page.textContent('#count')), await page.textContent('#count'));
    // deep links
    await page.goto(BASE + 'deliveries.html?status=delivered'); await page.waitForTimeout(250);
    check('?status= deep link', (await page.getAttribute('#chips [data-s="delivered"]', 'aria-pressed')) === 'true');
    await page.goto(BASE + 'deliveries.html?open=DSP-48213'); await page.waitForTimeout(400);
    check('?open= deep link opens drawer', (await page.textContent('#dr-t')).includes('DSP-48213'));
    // csv
    await page.keyboard.press('Escape');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#export')]);
    check('csv download', dl.suggestedFilename() === 'dispatch-deliveries.csv');
    check('no horizontal overflow', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await browser.close(); if (label === 'mobile') done(errs); else if (errs.length) check('no console errors (desktop)', false, errs);
  }
})();
