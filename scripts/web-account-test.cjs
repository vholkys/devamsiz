// Use an isolated backend fixture. Never send test credentials to a real service.
const assert = require('node:assert/strict');

module.exports = async function testAccounts(browser, origin) {
  const context = await browser.newContext({
    locale: 'tr-TR', viewport: { width: 390, height: 844 }, serviceWorkers: 'block',
  });
  context.setDefaultTimeout(7000);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const old = '2025-01-01T00:00:00Z';
  const tables = {
    semesters: [{ id: 'semester', user_id: 'alice', name: 'Güz', is_active: true,
      created_at: old, updated_at: old, archived_at: null }],
    courses: [{ id: 'cloud', user_id: 'alice', semester_id: 'semester', name: 'Kimya',
      max_absences: 4, step: 1, unit: 'ders', sort_order: 0, created_at: old, updated_at: old, deleted_at: null }],
    absence_logs: [],
  };
  const session = id => ({
    access_token: 'test-' + id, refresh_token: 'fixture', expires_in: 3600, token_type: 'bearer',
    user: { id, email: id + '@example.test', app_metadata: {}, user_metadata: {} },
  });
  let removed = 0;
  let recovered = false;
  let changed = false;
  await context.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === origin) return route.continue();
    const reply = json => route.fulfill({ json, headers: { 'access-control-allow-origin': origin } });
    if (url.pathname === '/auth/v1/token') {
      if (url.searchParams.get('grant_type') === 'pkce') return reply(session('alice'));
      return reply(session(req.postDataJSON().email.split('@')[0]));
    }
    if (url.pathname === '/auth/v1/logout') return reply({});
    if (url.pathname === '/auth/v1/recover') {
      recovered = url.searchParams.get('redirect_to') === origin + '/auth';
      return reply({});
    }
    if (url.pathname === '/auth/v1/user') {
      if (req.method() === 'PUT') changed = Boolean(req.postDataJSON().password);
      return reply(session('alice').user);
    }
    if (url.pathname === '/functions/v1/delete-account') {
      removed++;
      return reply({ ok: true });
    }
    const table = tables[url.pathname.split('/').pop()];
    if (!Array.isArray(table)) return route.abort();
    const owner = req.headers().authorization?.replace('Bearer test-', '');
    if (req.method() === 'GET') {
      if (url.searchParams.get('user_id') !== 'eq.' + owner) errors.push('Incorrect read owner');
      return reply(table.filter(row => row.user_id === owner));
    }
    for (const row of req.postDataJSON()) {
      if (owner !== row.user_id) errors.push('Incorrect upload owner');
      const existing = table.find(item => item.id === row.id);
      if (existing) Object.assign(existing, row);
      else table.push(row);
    }
    return reply([]);
  });
  const exact = text => page.getByText(text, { exact: true }).first();
  const tap = text => exact(text).click();
  const see = text => exact(text).waitFor();
  const settings = () => page.getByRole('button', { name: 'Ayarlar' }).click();
  const login = async name => {
    await settings();
    assert.equal(await exact('Android APK İndir (GitHub)').count(), 0);
    await tap('Yedekle / Cihazlar arası eşitle');
    await page.locator('input').nth(0).fill(name + '@example.test');
    await page.locator('input').nth(1).fill('test-only');
    await tap('Giriş Yap');
  };
  try {
    await page.goto(origin);
    await tap('İlk Dersini Ekle');
    await page.locator('input').first().fill('Fizik');
    await tap('Kaydet');
    await login('alice');
    await tap('Ayrı tut');
    await see('Kimya');
    assert.equal(await exact('Fizik').count(), 0);
    assert.equal(tables.semesters.length, 1);
    assert.ok(tables.semesters[0].is_active);
    await page.getByLabel('Kimya devamsızlık artır').click();
    await settings();
    await see('Güncel');
    await tap('Çıkış Yap');
    await see('Fizik');
    assert.equal(await exact('Kimya').count(), 0);
    assert.equal(await exact('Geri al').count(), 0);
    await login('bob');
    await tap('Ekle');
    await see('Fizik');
    await settings();
    await see('Güncel');
    assert.equal(tables.courses.filter(row => row.user_id === 'bob').length, 1);
    await tap('Hesabımı ve verilerimi sil');
    await see('Bulut hesabını sil (yerel kopyayı koru)');
    await tap('Bulut + yerel veriyi sil');
    await see('İlk Dersini Ekle');
    assert.equal(removed, 1);
    console.log('PASS: simulated cloud login, decline/accept import, logout, two accounts and deletion');
    await settings();
    await tap('Yedekle / Cihazlar arası eşitle');
    await tap('Şifremi unuttum?');
    await page.locator('input').first().fill('alice@example.test');
    await tap('Sıfırlama Bağlantısı Gönder');
    await see('Şifre sıfırlama bağlantısını e-posta adresine gönderdik.');
    assert.ok(recovered);
    await page.goto(origin + '/auth?code=fixture');
    await see('Yeni Şifre Belirle');
    await page.locator('input').nth(0).fill('test-only-new');
    await page.locator('input').nth(1).fill('test-only-new');
    await tap('Şifreyi Güncelle');
    await see('Kimya');
    assert.ok(changed);
    assert.deepEqual(errors, []);
    console.log('PASS: simulated password recovery link and session');
  } catch (error) {
    console.error(errors, await page.locator('body').innerText({ timeout: 1000 }).catch(() => ''));
    throw error;
  } finally {
    await context.close();
  }
};
