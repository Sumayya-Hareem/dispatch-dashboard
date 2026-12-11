const { BASE, launch, check, done } = require('./helpers');
(async () => {
  for (const [w, h, label] of [[1280, 800, 'desktop'], [390, 844, 'mobile']]) {
    console.log(label);
    const { browser, page, errs } = await launch(w, h);
    await page.goto(BASE + 'overview.html'); await page.waitForTimeout(300);
    check('five stat tiles', (await page.locator('#stats .stat').count()) === 5);
    check('tiles show a comparison with yesterday', (await page.locator('#stats .d').allTextContents()).every(t => /yesterday/.test(t)));
    check('eight hourly bars (08:00 to 15:00)', (await page.locator('#c-hourly .bar').count()) === 8);
    check('status legend lists six statuses with icons', (await page.locator('#c-status .legend li').count()) === 6 && (await page.locator('#c-status .legend li svg').count()) === 6);
    check('legend icons are small', await page.$eval('#c-status .legend svg', s => s.getBoundingClientRect().width <= 16));
    check('ten zones in late chart', (await page.locator('#c-late .bar').count()) === 10);
    check('needs attention lists 7 orders', (await page.locator('#att tbody tr').count()) === 7);
    await page.locator('#c-hourly .bar').nth(4).hover(); check('bar tooltip', /Orders/.test(await page.textContent('#c-hourly .tip')));
    await page.click('#p-hourly .viewtoggle [data-v="t"]'); check('hourly table view', (await page.locator('#p-hourly .datatable tbody tr').count()) === 8);
    await page.click('#att a.rowbtn >> nth=0'); await page.waitForURL('**/deliveries.html?open=*'); await page.waitForTimeout(400);
    check('attention link opens that order in a drawer', (await page.textContent('#dr-t')).length > 3 && await page.isVisible('.drawer.on'));
    await page.goto(BASE + 'overview.html'); await page.click('#att + * , .panel a[href*="status=delayed"]');
    await page.waitForURL('**/deliveries.html?status=delayed'); check('See all delayed link filters', (await page.getAttribute('#chips [data-s="delayed"]', 'aria-pressed')) === 'true');
    await browser.close(); if (label === 'mobile') done(errs); else if (errs.length) check('no console errors (desktop)', false, errs);
  }
})();
