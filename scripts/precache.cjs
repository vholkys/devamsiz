const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const root = path.resolve(__dirname, '../dist');
const read = name => fs.readFileSync(path.join(root, name));
const template = fs.readFileSync(path.resolve(__dirname, '../public/sw.js'), 'utf8');
const files = fs.readdirSync(root, { recursive: true })
  .map(file => file.split(path.sep).join('/'))
  .filter(file => /^(?:_expo\/.*\.(?:js|css)|assets\/.*(?:Ionicons\..*\.ttf|\.png)|[^/]+\.(?:ico|png|json))$/.test(file))
  .sort();
const pages = { './': 'index.html', auth: 'auth.html', privacy: 'privacy.html' };
const manifest = [...Object.keys(pages), ...files];
for (const page of Object.values(pages)) {
  const scripts = read(page).toString().matchAll(/<script[^>]+src="\/?([^"]+\.js)"/g);
  for (const [, src] of scripts) {
    if (!files.includes(src)) throw new Error('Missing script: ' + src);
  }
}
const hash = createHash('sha256').update(template);
for (const file of manifest) hash.update(file).update(read(pages[file] ?? file));
const version = hash.digest('hex').slice(0, 16);
const worker = template.replace('__BUILD_ID__', version)
  .replace('/* precache */ []', JSON.stringify(manifest));
fs.writeFileSync(path.join(root, 'sw.js'), worker);
console.log('Offline cache', version, manifest.length, 'assets');
