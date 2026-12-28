// Exercise the production PWA in a clean, temporary Chrome profile.
const { chromium } = require('playwright-core');
const { createServer } = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../dist');
const mime = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json',
  '.png': 'image/png', '.ttf': 'font/ttf', '.css': 'text/css', '.ico': 'image/x-icon' };
let release = 'first';
const server = createServer((req, res) => {
  const page = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const name = page === '/' ? 'index.html' : ['/auth', '/privacy'].includes(page)
    ? page.slice(1) + '.html' : page.slice(1);
  const file = path.resolve(root, name);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader('Content-Type', mime[path.extname(file)] ?? 'application/octet-stream');
  res.setHeader('Cache-Control', 'no-store');
  if (name === 'sw.js' && release !== 'first') {
    let worker = fs.readFileSync(file, 'utf8').replace('devamsiz-', 'devamsiz-' + release + '-');
    if (release === 'broken') worker = worker.replace('const ASSETS = [', 'const ASSETS = ["missing.js",');
    res.end(worker);
    return;
  }
  fs.createReadStream(file).pipe(res);
});

async function run() {
  const browser = await chromium.launch({ channel: process.env.TEST_BROWSER || 'chrome', headless: true });
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const origin = 'http://127.0.0.1:' + server.address().port;
    const errors = [];
    const externalRequests = [];
    const context = await browser.newContext({ locale: 'tr-TR', viewport: { width: 375, height: 760 } });
    context.setDefaultTimeout(8000);
    context.on('page', page => {
      page.on('pageerror', e => errors.push(e.message));
      page.on('request', req => {
        try {
          const reqOrigin = new URL(req.url()).origin;
          if (reqOrigin !== origin && reqOrigin !== 'null') externalRequests.push(req.url());
        } catch {}
      });
    });
    let page = await context.newPage();
    const exact = text => page.getByText(text, { exact: true });
    const see = text => exact(text).first().waitFor({ state: 'visible' });
    const tap = text => exact(text).first().click();
    const fill = (i, value) => page.locator('input').nth(i).fill(value);
    const plus = () => page.getByLabel('Fizik devamsızlık artır').click();
    try {
      await page.goto(origin);
      await see('İlk Dersini Ekle');
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
      await tap('İlk Dersini Ekle');
      await fill(0, 'Fizik');
      await fill(1, '0,25');
      await tap('Kaydet');
      await page.getByText(/0,5 ile 9999/).waitFor();
      await fill(1, '2');
      await fill(2, '2');
      await tap('Kaydet');
      await see('Kritik');
      await plus();
      await see('Son sınırda');
      await plus();
      await see('Limit aşıldı');
      await tap('Geri al');
      await see('Son sınırda');
      await tap('Fizik');
      await tap('Düzenle');
      await see('Geçmiş kayıtların birimi değiştirilemez.');
      await tap('Vazgeç');
      console.log('PASS: TR form, invalid fraction, risk thresholds, undo, unit lock');
      await page.close();
      await context.setOffline(true);
      page = await context.newPage();
      await page.goto(origin);
      await see('Son sınırda');
      await plus();
      await see('Limit aşıldı');
      await tap('Geri al');
      await see('Son sınırda');
      console.log('PASS: offline cold reopen, saved data and counter');
      await context.setOffline(false);
      const install = async () => page.evaluate(async () => {
        const reg = await navigator.serviceWorker.ready;
        await reg.update();
        const worker = reg.installing || reg.waiting;
        if (!worker) return 'none';
        return new Promise(resolve => {
          const report = () => {
            if (['installed', 'redundant'].includes(worker.state)) resolve(worker.state);
          };
          worker.addEventListener('statechange', report);
          report();
        });
      });
      release = 'broken';
      assert.equal(await install(), 'redundant');
      await context.setOffline(true);
      await page.reload();
      await see('Son sınırda');
      await context.setOffline(false);
      release = 'second';
      assert.equal(await install(), 'installed');
      await page.close();
      page = await context.newPage();
      await page.goto(origin);
      await see('Son sınırda');
      await page.waitForFunction(async () => (await caches.keys()).some(k => k.startsWith('devamsiz-second-')));
      console.log('PASS: failed update retained working cache, successful update retained data');
      const en = await browser.newContext({ locale: 'en-US', viewport: { width: 360, height: 740 } });
      const english = await en.newPage();
      await english.goto(origin);
      await english.getByText('Add First Course').click();
      await english.locator('input').nth(0).fill('Lab');
      await english.locator('input').nth(2).fill('0.25');
      await english.getByText('Save', { exact: true }).click();
      await english.getByText(/0.5 to 999\.9/).waitFor();
      console.log('PASS: English step validation');
      // Verify default 100% local-only mode: no cloud login UI, working privacy modal, JSON backup/restore, disabled /auth, 0 external requests
      await page.getByRole('button', { name: 'Ayarlar' }).click();
      assert.equal(await exact('Yedekle / Cihazlar arası eşitle').count(), 0);
      await see('Tüm verilerin yalnızca bu cihazda saklanır; hesap yok, sunucuya veri gönderilmez.');
      await tap('Gizlilik Politikası');
      await see('1. Kişisel Veri Toplanmaz');
      await page.getByRole('button', { name: 'Kapat' }).last().click();
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        tap('Yedek İndir (.json)'),
      ]);
      const backupPath = await download.path();
      assert.ok(backupPath);
      await see('Yedek dosyası hazırlandı.');
      const [chooser] = await Promise.all([
        page.waitForEvent('filechooser'),
        tap('Yedekten Geri Yükle'),
      ]);
      await chooser.setFiles(backupPath);
      await see('Yedek yüklendi (1 ders).');
      await page.goto(origin + '/auth');
      assert.equal(await page.locator('input').count(), 0);
      await see('Bu sürüm yalnızca cihaz içinde çalışır. Hesap veya e-posta toplanmaz; verilerin hiçbir sunucuya gönderilmez.');
      assert.deepEqual(externalRequests, []);
      assert.deepEqual(errors, []);
      console.log('PASS: local-only mode (no cloud UI, 0 external requests, privacy modal, JSON backup/restore, /auth disabled)');
      if (process.env.EXPO_PUBLIC_CLOUD_SYNC_ENABLED === 'true') {
        await require('./web-account-test.cjs')(browser, origin);
      }
    } catch (e) {
      console.error(errors, await page.locator('body').innerText({ timeout: 1000 }).catch(() => ''));
      throw e;
    }
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
