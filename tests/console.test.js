// Sign in, map, riders, zones, reports and settings.
const { BASE, launch, check, done } = require('./helpers');
(async () => {
  for (const [w, h, label] of [[1280, 800, 'desktop'], [390, 844, 'mobile']]) {
    console.log(label);
    const { browser, ctx, page, errs } = await launch(w, h);
    const toast = async () => (await page.textContent('.toast')).trim();

    /* ---- sign in ---- */
    await page.addInitScript(() => sessionStorage.setItem('nosess', '1'));
    await ctx.clearCookies(); await page.goto(BASE + 'overview.html'); await page.evaluate(() => localStorage.clear()); await page.goto(BASE + 'overview.html'); await page.waitForTimeout(300);
    check('signed-out visit to a console page redirects to sign in', /index\.html$|\/$/.test(page.url()), page.url());
    await page.click('button[type=submit]');
    check('empty form shows both errors', (await page.locator('.field.bad').count()) === 2);
    await page.fill('#email', 'nope'); await page.fill('#pass', '123456'); await page.click('button[type=submit]');
    check('bad email is rejected', await page.isVisible('#e-email') && !(await page.isVisible('#e-pass')));
    await page.fill('#email', 'sara.khan@company.pk'); await page.fill('#pass', '123'); await page.click('button[type=submit]');
    check('short password is rejected', await page.isVisible('#e-pass'));
    await page.fill('#pass', 'secret1'); await page.click('button[type=submit]'); await page.waitForURL('**/overview.html');
    check('signed in and landed on Overview', /Sara Khan/.test(await page.textContent('.me b')), await page.textContent('.me b'));
    if (w < 700) await page.click('#menu'); await page.click('#signout'); await page.waitForURL('**/index.html'); check('sign out returns to sign in', true);
    await page.click('#demo'); await page.waitForURL('**/overview.html'); check('demo button signs in', /Maryam/.test(await page.textContent('.me b')));

    /* ---- shell: nav + theme ---- */
    if (w < 700) { await page.click('#menu'); check('menu opens on mobile', await page.isVisible('.side.open')); await page.click('.scrim', { position: { x: 360, y: 400 } }); check('scrim closes the menu', !(await page.isVisible('.side.open'))); }
    if (w < 700 && !(await page.isVisible('.side.open'))) await page.click('#menu'); await page.click('.nav a[href="map.html"]'); await page.waitForURL('**/map.html'); check('navigation works', /Live map/.test(await page.textContent('h1')));
    const before = await page.getAttribute('html', 'data-theme'); await page.click('#theme');
    check('theme toggle flips theme', (await page.getAttribute('html', 'data-theme')) !== before);
    await page.reload(); check('theme survives reload', (await page.getAttribute('html', 'data-theme')) !== before);
    await page.click('#theme');

    /* ---- map ---- */
    await page.waitForTimeout(300);
    check('10 zones drawn', (await page.locator('.zone').count()) === 10);
    check('riders drawn for all 24', (await page.locator('.rider').count()) === 24);
    await page.click('#rf [data-f="route"]'); const nr = await page.locator('.rider').count();
    check('on-route filter', nr > 0 && nr < 24 && (await page.locator('.rider:not(.k-route)').count()) === 0, nr);
    await page.click('#rf [data-f="all"]');
    await page.locator('.rider').first().focus(); await page.keyboard.press('Enter');
    check('keyboard selects a rider and shows their panel', (await page.locator('.rider.on').count()) === 1 && (await page.locator('#detail #back').count()) === 1);
    await page.click('#back'); check('back returns to the rider list', (await page.locator('#detail .rlist li').count()) === 24);
    await page.locator('.zone').nth(3).click(); check('zone click shows zone detail', /Orders today/.test(await page.textContent('#detail')));
    await page.click('#motion'); check('pause movement toggles', (await page.getAttribute('#motion', 'aria-pressed')) === 'true' && /Resume/.test(await page.textContent('#motion')));
    const t1 = await page.getAttribute('.k-route', 'transform'); await page.waitForTimeout(500); check('paused riders hold still', (await page.getAttribute('.k-route', 'transform')) === t1);
    await page.click('#motion'); await page.waitForTimeout(700); check('resumed riders move', (await page.getAttribute('.k-route', 'transform')) !== t1);

    /* ---- riders ---- */
    await page.goto(BASE + 'riders.html'); await page.waitForTimeout(250);
    check('24 riders listed', (await page.locator('#rows tr').count()) === 24);
    await page.click('#chips [data-s="offline"]'); check('offline filter', (await page.locator('#rows tr').count()) === (await page.locator('#rows .st-offline').count()) && (await page.locator('#rows tr').count()) > 0);
    await page.click('#chips [data-s=""]'); await page.fill('#q', 'bilal'); check('search by name', (await page.locator('#rows tr').count()) === 1); await page.fill('#q', '');
    await page.selectOption('#veh', 'Van'); check('vehicle filter', (await page.locator('#rows tr td:nth-child(3)').allTextContents()).every(t => t === 'Van')); await page.selectOption('#veh', '');
    await page.click('#tbl thead [data-k="delivered"]'); const dv = (await page.locator('#rows td:nth-child(5)').allTextContents()).map(Number); check('sort by delivered (high first)', dv[0] >= dv[1] && dv[1] >= dv[dv.length - 1], dv.slice(0, 4));
    await page.click('#rows [data-id]'); await page.waitForTimeout(350);
    check('rider drawer opens with a 7-bar chart', (await page.locator('#wk .bar').count()) === 7);
    await page.selectOption('#d-status', 'break'); await page.selectOption('#d-zone', 'dha'); await page.click('#d-save'); await page.waitForTimeout(300);
    check('rider changes saved', /Saved changes/.test(await toast()));
    await page.keyboard.press('Escape'); await page.waitForTimeout(250);
    await page.click('#chips [data-s=""]');
    check('on break count went up', /On break\s*3/.test((await page.textContent('#chips')).replace(/\s+/g, ' ')) || /On break\s*2/.test((await page.textContent('#chips')).replace(/\s+/g, ' ')), await page.textContent('#chips'));
    await page.click('#add'); await page.click('#addf button[type=submit]'); check('add rider: empty form errors', (await page.locator('#addf .field.bad').count()) === 2);
    await page.fill('#f-name', 'Asad'); await page.fill('#f-phone', '12345'); await page.click('#addf button[type=submit]'); check('add rider: one-word name and bad phone rejected', (await page.locator('#addf .field.bad').count()) >= 1 && (await page.locator('#rows tr').count()) === 24);
    await page.fill('#f-name', 'Asad Mehmood'); await page.fill('#f-phone', '0301 2345678'); await page.selectOption('#f-zone', 'cantt'); await page.click('#addf button[type=submit]'); await page.waitForTimeout(300);
    check('rider added', (await page.locator('#rows tr').count()) === 25 && /R-125/.test(await toast()), await toast());
    await page.reload(); await page.waitForTimeout(250); check('added rider persists', (await page.locator('#rows tr').count()) === 25);

    /* ---- zones ---- */
    await page.goto(BASE + 'zones.html'); await page.waitForTimeout(250);
    check('10 zones in the table', (await page.locator('#rows tr').count()) === 10);
    const over0 = await page.locator('#rows .st-over').count(); check('some zones are over capacity', over0 > 0, over0);
    await page.locator('[data-z]').first().click(); check('move dialog lists riders', (await page.locator('#mv-rider option').count()) > 0);
    await page.click('#mvf button[type=submit]'); await page.waitForTimeout(300); check('rider moved', /moved to/.test(await toast()), await toast());
    check('table redrawn after the move', (await page.locator('#rows tr').count()) === 10);

    /* ---- reports ---- */
    await page.goto(BASE + 'reports.html'); await page.waitForTimeout(300);
    check('default range is 14 days', (await page.locator('#c-vol .bar').count()) === 14);
    await page.click('#range [data-d="7"]'); check('7-day range', (await page.locator('#c-vol .bar').count()) === 7);
    await page.click('#range [data-d="30"]'); check('30-day range', (await page.locator('#c-vol .bar').count()) === 30);
    check('stats say 30 days', /Over 30 days/.test(await page.textContent('#stats')));
    await page.click('#p-ot .viewtoggle [data-v="t"]'); check('table view shows 30 rows', (await page.locator('#p-ot .datatable tbody tr').count()) === 30 && (await page.isHidden('#c-ot')));
    await page.click('#p-ot .viewtoggle [data-v="c"]'); check('chart view returns', await page.isVisible('#c-ot'));
    await page.locator('#c-ot svg rect').first().hover({ position: { x: 100, y: 60 } }); check('line tooltip appears on hover', await page.locator('#c-ot .tip.on').count() === 1);
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#export')]); check('report csv', dl.suggestedFilename() === 'dispatch-report-30-days.csv');

    /* ---- settings ---- */
    await page.goto(BASE + 'settings.html'); await page.waitForTimeout(250);
    await page.fill('#p-name', ''); await page.click('#prof button[type=submit]'); check('profile needs a name', await page.isVisible('#g-name .err'));
    await page.fill('#p-name', 'Sara Khan'); await page.fill('#p-mail', 'sara@company.pk'); await page.selectOption('#p-role', 'Operations manager'); await page.click('#prof button[type=submit]');
    check('profile saved and sidebar updated', /Sara Khan/.test(await page.textContent('.me b')) && /Operations manager/.test(await page.textContent('.me')));
    await page.fill('#h-open', '18:00'); await page.fill('#h-close', '09:00'); await page.click('#hours button[type=submit]'); check('closing before opening is rejected', await page.isVisible('#g-close .err'));
    await page.fill('#h-close', '22:00'); await page.click('#days [data-d="0"]'); await page.click('#hours button[type=submit]'); check('hours saved', /hours saved/i.test(await toast()));
    await page.uncheck('#notif [data-k="delayed"]'); check('notification toggle', /Turned off: Delayed/.test(await toast()));
    await page.reload(); await page.waitForTimeout(250);
    check('settings persist', (await page.inputValue('#h-open')) === '18:00' && !(await page.isChecked('#notif [data-k="delayed"]')) && (await page.getAttribute('#days [data-d="0"]', 'aria-pressed')) === 'true');
    await page.click('#theme-seg [data-t="dark"]'); check('theme choice applies', (await page.getAttribute('html', 'data-theme')) === 'dark' && (await page.getAttribute('#theme-seg [data-t="dark"]', 'aria-checked')) === 'true');
    await page.click('#theme-seg [data-t="system"]');
    check('reset enabled after changes', !(await page.isDisabled('#reset')));
    await page.click('#reset'); await page.click('#r-x'); check('reset cancel keeps data', !(await page.isDisabled('#reset')));
    await page.click('#reset'); await page.click('#rf button[type=submit]'); await page.waitForTimeout(250);
    check('reset clears changes', (await page.isDisabled('#reset')));
    await page.goto(BASE + 'riders.html'); await page.waitForTimeout(250); check('reset removed the added rider', (await page.locator('#rows tr').count()) === 24);

    /* ---- every page: no overflow ---- */
    for (const pg of ['overview', 'deliveries', 'map', 'riders', 'zones', 'reports', 'settings']) {
      await page.goto(BASE + pg + '.html'); await page.waitForTimeout(250);
      check('no horizontal overflow: ' + pg, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    }
    await browser.close(); if (label === 'mobile') done(errs); else if (errs.length) check('no console errors (desktop)', false, errs);
  }
})();
