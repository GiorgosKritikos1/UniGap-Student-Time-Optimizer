import { test, expect } from '@playwright/test';

const button = (page, name) => page.getByRole('button', { name, exact: true });
const chatInput = page => page.getByRole('textbox', { name: 'Μήνυμα στον Βοηθό' });

test.beforeEach(async ({ page }) => {
  // Exercise the real models and the local OSM layer without hitting public tiles on every run.
  await page.route('https://tile.openstreetmap.org/**', route => route.abort());
  await page.goto('/');
  await button(page, 'Μεσημέρι (12:30)').click();
  await expect(page.getByRole('button', { name: /Βρες πλάνο \([1-9]/ })).toBeVisible();
});

test('Greeklish → exact ML plan → two stops → walking directions and acceptance', async ({ page }) => {
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await button(page, 'Βοηθός UniGap').click();
  await expect(chatInput(page)).toBeFocused();
  await expect(button(page, 'Αποστολή')).toBeDisabled();
  await chatInput(page).fill('exo 90 lepta gia kafe me 4 euro stis 12:30');
  const response = page.waitForResponse('**/api/chat');
  await chatInput(page).press('Enter');
  const reply = await (await response).json();
  const best = reply.recommendations[0];
  expect(reply.context.mood).toBe('coffee');
  expect(best.stops.length).toBe(2);
  await expect(page.getByRole('log')).toContainText(reply.answer);
  await button(page, 'Δείξε στον Χάρτη').click();
  await expect(page.locator('.route-summary')).toContainText(best.title);
  await expect(page.locator('.ug-pin.stop')).toHaveCount(2);
  await expect(page.locator('.plan-route')).toHaveAttribute('d', /L/);
  await expect(page.locator('.local-street')).toHaveAttribute('d', /L/);
  await expect(page.locator('.leaflet-control-attribution')).toContainText('OpenStreetMap');
  const href = await page.getByRole('link', { name: /Οδηγίες με τα πόδια/ }).getAttribute('href');
  expect(new URL(href).searchParams.get('waypoints').split('|')).toHaveLength(2);
  await button(page, 'Επιλογή ' + best.stops[1].name).click();
  await expect(page.locator('.place-details h2')).toContainText(best.stops[1].name);
  await button(page, 'Ενεργοποίηση σκοτεινού θέματος').click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await button(page, 'Βοηθός UniGap').click();
  await button(page.getByRole('dialog'), 'Άνοιξε το πλάνο').click();
  await expect(page.getByRole('article', { name: best.title })).toBeVisible();
  await button(page, 'Αποδοχή ' + best.title).click();
  await expect(page.locator('.selected-plan')).toContainText(best.title);
  await button(page, 'Αρχική').click();
  await button(page, 'ΠΑΠΕΙ').click();
  await expect(page.locator('.active-summary')).toContainText('ΟΠΑ');
  await button(page.locator('.active-summary'), 'Δες στον Χάρτη').click();
  await expect(page.locator('.route-summary')).toContainText('Ενεργή διαδρομή · ΟΠΑ');
  await expect(page.locator('.ug-pin.stop')).toHaveCount(2);
  expect(errors).toEqual([]);
});

test('Greek chat keeps the requested budget, time and a different gap', async ({ page }) => {
  await button(page, 'Βοηθός UniGap').click();
  await chatInput(page).fill('Θέλω καφέ με 4€ σε 60 λεπτά στις 12:30');
  await button(page, 'Αποστολή').click();
  await expect(page.getByRole('log')).toContainText('Έως 4 €');
  await button(page, 'Άνοιξε το πλάνο').click();
  await expect(page.locator('.chat-plan')).toContainText('12:30 · 60′');
  await expect(page.locator('.time-summary')).toContainText('/ 60′');
  await page.getByRole('button', { name: /^Αποδοχή / }).click();
  await button(page, 'Αρχική').click();
  await expect(page.locator('.active-summary')).toContainText('13:30');
});

test('invalid prompt, disconnected chat, retry, quick questions and Escape', async ({ page }) => {
  await button(page, 'Βοηθός UniGap').click();
  await expect(page.locator('.chat-quick button')).toHaveCount(3);
  await chatInput(page).fill('άσχετο');
  await chatInput(page).press('Enter');
  await expect(page.getByRole('log')).toContainText('Πες μου');
  await expect(button(page, 'Άνοιξε το πλάνο')).toHaveCount(0);
  await page.route('**/api/chat', route => route.abort(), { times: 1 });
  await button(page, 'Τι χωράει στο κενό μου;').click();
  await expect(page.getByRole('alert')).toContainText('στείλε ξανά');
  await expect(chatInput(page)).toHaveValue('Τι χωράει στο κενό μου;');
  await button(page, 'Αποστολή').click();
  await expect(button(page, 'Άνοιξε το πλάνο')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button(page, 'Βοηθός UniGap')).toBeFocused();
});

test('all campuses, map filters, profile and normal recommendation flow', async ({ page }) => {
  for (const name of ['ΠΑΠΕΙ', 'Νομική ΕΚΠΑ', 'Πάντειο', 'ΟΠΑ']) {
    await button(page, 'Αρχική').click();
    await button(page, name).click();
    await button(page, 'Χάρτης').click();
    await expect(page.locator('.ug-pin.university')).toHaveCount(1);
    await expect(page.locator('.local-street')).toHaveAttribute('d', /L/);
    await expect(page.locator('.map-screen')).toContainText(name);
    await button(page, 'Καφές').click();
    await expect(page.locator('.place-button').first()).toContainText('Καφέ');
    await expect(page.getByRole('link', { name: /Άνοιγμα στο Google/ })).toHaveAttribute('href', /maps\/search/);
    await button(page, 'Επαναφορά προβολής χάρτη').click();
    expect(await page.locator('main').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThan(2);
  }
  await button(page, 'Προφίλ').click();
  await expect(page.getByText('Προφίλ διαλείμματος', { exact: true })).toBeVisible();
  await button(page, 'Πλάνα').click();
  await page.getByRole('button', { name: /^Αποδοχή / }).first().click();
  await button(page, 'Χάρτης').click();
  await expect(page.locator('.route-summary')).toContainText('Ενεργή διαδρομή');
  await button(page, 'Αρχική').click();
  await button(page, 'Ολοκληρώθηκε').click();
  await expect(page.locator('.active-summary')).toHaveCount(0);
});

test('one failed service stays visible until a successful retry', async ({ page }) => {
  await page.route('**/api/recommend', route => route.abort());
  await button(page, 'Απόγευμα (16:30)').click();
  await expect(page.getByRole('alert')).toContainText('Δεν φορτώθηκαν');
  await page.unroute('**/api/recommend');
  await button(page.getByRole('alert'), 'Δοκίμασε ξανά').click();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Βρες πλάνο \([1-9]/ })).toBeVisible();
});

test('keyboard navigation and tile recovery keep the selected stop', async ({ page }) => {
  await button(page, 'Χάρτης').click();
  await expect(page.locator('.local-street')).toHaveAttribute('d', /L/);
  const pin = page.locator('.ug-pin[aria-pressed=false]').first();
  const label = await pin.getAttribute('aria-label');
  await pin.focus();
  await pin.press('Enter');
  await expect(page.locator('.place-details h2')).toContainText(label.replace('Επιλογή ', ''));
  // Simulate a recovered network without fetching third-party images in CI.
  await page.route('https://tile.openstreetmap.org/**', route => route.fulfill({
    contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>',
  }));
  await button(page, 'Επανάληψη').click();
  await expect(page.locator('.leaflet-tile-loaded').first()).toBeVisible();
  await expect(page.locator('.place-details h2')).toContainText(label.replace('Επιλογή ', ''));
});
