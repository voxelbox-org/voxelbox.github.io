// Run with tools/preview.py on its default port. All submissions stay local.
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';

const baseURL = 'http://127.0.0.1:4173';
const islands = ['/studio-island', '/automation-lab', '/arcade'];
const routes = ['/', '/home', ...islands, '/games', '/work', '/about', '/contact'];
const browser = await (process.env.WEBKIT ? webkit : chromium).launch();
const failures = [];

async function preview(width, options = {}) {
  const page = await browser.newPage({ baseURL, viewport: { width, height: 850 }, ...options });
  // The city opens after dark in the evening, so every check runs at midday.
  await page.addInitScript(() => { Date.prototype.getHours = () => 12; });
  page.setDefaultTimeout(7000);
  // Leaving a page before its arrival transition ends skips that transition.
  // The browser reports the skip, and it is not a fault in the page.
  page.on('pageerror', err => err.message === 'Transition was skipped' || failures.push(err.message));
  page.on('response', response => {
    if (response.url().startsWith(baseURL) && response.status() >= 400) failures.push(response.url());
  });
  await page.route('**/*', route => {
    const url = route.request().url();
    if (!url.startsWith(baseURL + '/')) return route.abort();
    if (url.endsWith('/showcase-status/current.json')) {
      return route.fulfill({ json: {
        checked_at: options.reducedMotion ? 1 : Date.now() / 1000,
        worlds: { paladise: { state: 'online', players: 2 } },
      } });
    }
    if (route.request().method() !== 'GET') {
      failures.push('Unexpected request to ' + url);
      return route.abort();
    }
    return route.continue();
  });
  return page;
}

try {
  for (const width of [320, 390, 768, 1024, 1440]) {
    const page = await preview(width, { reducedMotion: 'reduce' });
    for (const path of routes) {
      const response = await page.goto(path);
      assert.equal(response.status(), 200);
      await page.evaluate(() => document.fonts.ready);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path + ' at ' + width);
      assert.equal(await page.locator('h1').count(), 1);
      assert.equal(await page.locator('main#main').getAttribute('tabindex'), '-1');
      assert.equal(await page.locator('a').first().getAttribute('href'), '#main');
      const logos = page.locator('.vb-logo img');
      assert.equal(await logos.count(), 3);
      await page.waitForFunction(() => [...document.querySelectorAll('.vb-logo img')].every(img => img.naturalWidth > 0));
      assert.equal(await logos.first().evaluate(img => {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        context.drawImage(img, 0, 0);
        return context.getImageData(0, 0, 1, 1).data[3];
      }), 0, 'The wordmark should have a transparent background');
      await page.locator('.menu-toggle').click();
      await page.locator('#site-menu').waitFor({ state: 'visible' });
      await page.keyboard.press('Escape');
      await page.locator('#site-menu').waitFor({ state: 'hidden' });
    }
    await page.goto('/');
    assert.ok(await page.locator('.feed-note').isVisible());
    assert.ok(await page.locator('[data-motion]').isHidden());
    // With reduced motion the city is a plain list of its project cards.
    assert.ok(await page.locator('.city canvas').isHidden());
    assert.equal(await page.locator('.city .stop:visible').count(), 7);
    await page.locator('.menu-toggle').click();
    await page.locator('dialog a[href="#systems"]').click();
    assert.ok(page.url().endsWith('#systems'));
    assert.ok(await page.locator('dialog').isHidden());
    await page.goto('/work');
    for (const [category, count] of Object.entries({ web: 1, tools: 1, games: 3, all: 5 })) {
      await page.locator('[data-filter=' + category + ']').click();
      assert.equal(await page.locator('[data-category]:visible').count(), count);
    }
    await page.goto('/contact');
    assert.equal(await page.locator('input[name=project], #contact-budget, #contact-timing').count(), 0);
    await page.locator('#contact-name').fill('Preview Test');
    await page.locator('#contact-email').fill('studio@example.invalid');
    await page.locator('#contact-message').fill('Testing locally.');
    await page.locator('button[type=submit]').click();
    assert.match(await page.locator('.form-status').innerText(), /local preview/);
    await page.close();
    console.log('Navigation, gallery, filters, and preview contact form passed at', width);
  }

  const traveler = await preview(390);
  const visit = async index => {
    await traveler.locator('.waymark').nth(index).evaluate(el => el.scrollIntoView());
    await traveler.waitForFunction(index =>
      document.querySelectorAll('.waypoint')[index].hasAttribute('aria-current') &&
      document.querySelectorAll('.island:not([hidden])').length === 1 &&
      document.querySelector('.island:not([inert]) img')?.naturalWidth > 0, index);
  };
  let discoveries = 0;
  for (const [index, island] of islands.entries()) {
    // The home page leads to each island by name, at the end of the city walk.
    await traveler.goto('/');
    // The islands keep the night sky for the rest of the visit once it is chosen.
    if (index === 0) await traveler.evaluate(() => sessionStorage.setItem('voxelbox-night', 'true'));
    await traveler.evaluate(() => {
      const city = document.querySelector('.city');
      scrollTo(0, city.offsetTop + city.offsetHeight - innerHeight);
    });
    // Without the live city the closing words are simply on the page.
    await traveler.waitForFunction(() => !document.querySelector('.city-outro').inert);
    // The link is checked here and followed directly: a click in the middle of
    // the page transition is sometimes swallowed, which is not what is tested.
    assert.ok(await traveler.locator('.city-more a[href="' + island + '"]').isVisible());
    await traveler.goto(island);
    await traveler.locator('.world-view[data-night]').waitFor();
    // The page transition swallows clicks until it has finished.
    await traveler.waitForFunction(() => {
      try { return !document.documentElement.matches(':active-view-transition'); } catch { return true; }
    });
    await traveler.locator('.pin[data-go="1"]').click();
    for (const room of [1, 2]) {
      await visit(room);
      const pins = traveler.locator('.island:not([inert]) .pin');
      assert.ok(await pins.count() >= 2);
      for (const pin of await pins.all()) {
        const id = await pin.getAttribute('aria-controls');
        await pin.click();
        const details = traveler.locator('#' + id + '[open]');
        await details.waitFor();
        assert.ok(await details.locator('.discovery-copy a').getAttribute('href'));
        if (discoveries++ % 2) await traveler.keyboard.press('Escape');
        else await details.locator('.close-discovery').click();
        await details.waitFor({ state: 'hidden' });
        assert.equal(await traveler.locator('.waypoint[aria-current]').getAttribute('data-go'), String(room));
      }
    }
    await traveler.locator(island === '/arcade' ? '.portal' : '.entry').click();
    await traveler.waitForURL(baseURL + island + '#island-map');
    assert.equal(await traveler.locator('#island-map .map-link').count(), 3);
  }
  assert.equal(discoveries, 13);
  await traveler.close();
  console.log('Scroll through three islands, six rooms and', discoveries, 'discoveries passed');

  const page = await preview(1280);
  await page.goto('/');
  await page.locator('[data-world-status=paladise][data-state=online]').waitFor();
  assert.match(await page.locator('[data-world-status=paladise]').innerText(), /2 players/);
  // The city's Game servers card carries the same numbers.
  assert.equal(await page.locator('#city-servers .city-live').textContent(), '1 world online · 2 playing now');
  // Where the browser can draw it, the city is live: a marker walks the
  // camera to its building and that project's card opens.
  if (await page.locator('.city[data-live]').count()) {
    // The train can be boarded and left again, by button or by keyboard.
    const train = page.locator('.city-ride');
    await train.click();
    assert.equal(await train.textContent(), 'Get off');
    await page.waitForFunction(() => document.querySelector('.city-intro').inert);
    await page.keyboard.press('Escape');
    assert.equal(await train.textContent(), 'Ride the train');
    // At the wheel of the van the arrow keys steer, and don't scroll the page.
    const van = page.locator('.city-drive');
    await van.click();
    assert.equal(await van.textContent(), 'Park the van');
    assert.match(await page.locator('.city-note').textContent(), /First parcel: /);
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.evaluate(() => scrollY), 0);
    await page.keyboard.press('Escape');
    assert.equal(await van.textContent(), 'Drive a van');
    // A postcard of the view can be saved.
    const [card] = await Promise.all([page.waitForEvent('download'), page.locator('.city-postcard').click()]);
    assert.equal(card.suggestedFilename(), 'voxelbox-postcard.jpg');
    // The hunt for the golden cubes gives a clue, and sound is only fetched when asked for.
    assert.equal(await page.locator('.city-gold').textContent(), 'Cubes 0/7');
    await page.locator('.city-gold').click();
    assert.match(await page.locator('.city-note').textContent(), /^One /);
    const sound = page.locator('.city-sound');
    if (await sound.count()) {
      assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').some(one => one.name.includes('city-sound'))), false);
      await Promise.all([page.waitForResponse(/city-sound\.js/), sound.click()]);
      assert.equal(await sound.textContent(), 'Mute');
      await sound.click();
      assert.equal(await sound.textContent(), 'Sound');
    }
    await page.locator('.city-route button').nth(2).click();
    await page.waitForFunction(() => document.querySelector('#city-lanternmarch').inert === false);
    assert.equal(await page.locator('.city .stop:not([inert])').count(), 1);
    assert.ok(await page.locator('#city-lanternmarch a').isVisible());
    await page.locator('.city-night').click();
    assert.equal(await page.locator('.city-night').getAttribute('aria-pressed'), 'true');
    await page.locator('.city-night').click();
    assert.equal(await page.locator('.city-night').getAttribute('aria-pressed'), 'false');
    // On the opening view a building's name walks the camera to it, and by the
    // end of the walk night has fallen, which the button then says.
    await page.goto('/work');
    await page.goto('/');
    await page.locator('.city-intro:not([inert])').waitFor();
    // The names sway with the camera, so this clicks where one is just now.
    const name = page.locator('.city-tag', { hasText: 'Cretaceous Co.' });
    await page.waitForFunction(() => [...document.querySelectorAll('.city-tag')].some(tag => tag.textContent === 'Cretaceous Co.' && +tag.style.opacity > .5));
    const spot = await name.boundingBox();
    await page.mouse.click(spot.x + spot.width / 2, spot.y + spot.height / 2);
    await page.waitForFunction(() => document.querySelector('#city-cretaceous').inert === false);
    assert.equal(await page.locator('.city-night').getAttribute('aria-pressed'), 'false');
    await page.evaluate(() => {
      const city = document.querySelector('.city');
      scrollTo(0, city.offsetTop + city.offsetHeight - innerHeight);
    });
    await page.locator('.city-night[aria-pressed=true]').waitFor();
    // Visitors can finish the last building, and it is still there next time.
    const builder = page.locator('.city-build');
    assert.equal(await builder.textContent(), 'Add a floor');
    await builder.click();
    assert.equal(await builder.textContent(), 'Add another floor');
    assert.match(await page.evaluate(() => localStorage.getItem('voxelbox-tower')), /^1,\d$/);
    console.log('City walk passed');
  } else {
    assert.equal(await page.locator('.city .stop:visible').count(), 7);
    console.log('WebGL unavailable, city listed');
  }
  await page.evaluate(() => scrollTo(0, 0));
  await page.locator('.menu-toggle').click();
  await page.locator('[data-motion]').click();
  await page.reload();
  assert.equal(await page.locator('html').getAttribute('data-motion-on'), null);
  assert.equal(await page.locator('.city[data-live]').count(), 0);
  assert.equal(await page.locator('.city .stop:visible').count(), 7);
  if (await page.locator('[data-watch]').isVisible()) {
    await page.locator('[data-watch]').click();
    await page.waitForFunction(() => document.querySelector('video').currentTime > 0);
    console.log('Gameplay played');
  } else {
    assert.ok(await page.locator('.clip img').isVisible());
    console.log('WebM unavailable, gameplay poster shown');
  }
  await page.close();

  const staticPage = await preview(390, { javaScriptEnabled: false });
  await staticPage.goto('/');
  assert.ok(await staticPage.locator('.vb-nav').isVisible());
  assert.equal(await staticPage.locator('.city .stop:visible').count(), 7);
  for (const island of islands) {
    await staticPage.goto(island);
    assert.equal(await staticPage.locator('.unassisted article:visible').count(), 2);
  }
  await staticPage.goto('/contact');
  assert.ok(await staticPage.locator('button[type=submit]').isDisabled());
  assert.ok(await staticPage.locator('main a[href^="mailto:"]').isVisible());
  await staticPage.close();
  assert.deepEqual(failures, []);
  console.log('Status, motion, and static fallback checks passed');
} finally {
  await browser.close();
}
