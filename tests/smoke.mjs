import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const url = 'https://marcosornelas147-dot.github.io/SiteLocal-AI/';
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  assert.equal(response.status(), 200, 'site must return HTTP 200');
  assert.match(response.headers()['content-type'] || '', /text\/html/i, 'site must be served as HTML');
  await page.waitForFunction(() => typeof document.querySelector('#signin')?.onclick === 'function', { timeout: 30000 });
  await page.setViewportSize({ width: 390, height: 844 });
  const state = await page.evaluate(() => ({
    title: document.title,
    authVisible: !document.querySelector('#auth').classList.contains('hide'),
    appHidden: document.querySelector('#app').classList.contains('hide'),
    signinBound: typeof document.querySelector('#signin').onclick === 'function',
    signupBound: typeof document.querySelector('#signup').onclick === 'function',
    searchBound: typeof document.querySelector('#search').onclick === 'function',
    generateFunctionPresent: document.documentElement.innerHTML.includes('action:\'generate\''),
    tailwindGridLoaded: getComputedStyle(document.querySelector('.grid')).display === 'grid',
    horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
  }));
  assert.equal(state.title, 'SiteLocal AI');
  assert.equal(state.authVisible, true);
  assert.equal(state.appHidden, true);
  assert.equal(state.signinBound, true);
  assert.equal(state.signupBound, true);
  assert.equal(state.searchBound, true);
  assert.equal(state.generateFunctionPresent, true);
  assert.equal(state.tailwindGridLoaded, true, 'Tailwind layout CSS must load');
  assert.equal(state.horizontalOverflow, false, 'mobile layout must not overflow horizontally');
  assert.deepEqual(pageErrors, [], `browser JavaScript errors: ${pageErrors.join('; ')}`);
  const renderPage = await browser.newPage();
  const renderResponse = await renderPage.goto(url + 'site.html?slug=test-page', { waitUntil: 'domcontentloaded', timeout: 60000 });
  assert.equal(renderResponse.status(), 200, 'public site renderer must return HTTP 200');
  await renderPage.waitForFunction(() => document.querySelector('#site')?.style.display === 'block', { timeout: 30000 });
  const siteFrame = renderPage.frames().find(frame => frame.url() === 'about:srcdoc');
  assert.ok(siteFrame, 'published HTML must render inside the isolated iframe');
  assert.equal(await siteFrame.locator('#ready').textContent(), 'Render OK');
  await renderPage.close();
  console.log('PASS', JSON.stringify(state), 'PUBLIC_RENDERER=PASS');
} finally {
  await browser.close();
}
