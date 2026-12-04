'use strict';
// Garante que nada que o app carrega ficou fora do instalador e que lockfile/appId continuam coerentes.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8'));
const listed = new Set(pkg.build.files);
const read = f => fs.readFileSync(f, 'utf8');

test('lockfile matches package.json and appId is preserved (user data survives updates)', () => {
  assert.equal(lock.version, pkg.version);
  assert.equal(lock.packages[''].version, pkg.version);
  assert.equal(pkg.build.appId, 'local.nexo.assistant');
});
test('every relative require() of a packaged script is itself packaged', () => {
  const missing = [];
  for (const file of pkg.build.files.filter(f => f.endsWith('.js'))) {
    for (const m of read(file).matchAll(/require\('\.\/([\w.-]+)'\)/g)) {
      const target = m[1].endsWith('.js') ? m[1] : m[1] + '.js';
      if (!listed.has(target)) missing.push(`${file} -> ${target}`);
    }
  }
  assert.deepEqual(missing, []);
});
test('every script, stylesheet and window file referenced by the HTML/main is packaged', () => {
  const missing = [];
  for (const html of pkg.build.files.filter(f => f.endsWith('.html'))) {
    for (const m of read(html).matchAll(/(?:src|href)="([\w./-]+\.(?:js|css|html))"/g)) if (!listed.has(m[1])) missing.push(`${html} -> ${m[1]}`);
  }
  for (const file of pkg.build.files.filter(f => f.endsWith('.js'))) {
    for (const m of read(file).matchAll(/loadFile\('([\w./-]+)'\)/g)) if (!listed.has(m[1])) missing.push(`${file} -> ${m[1]}`);
    for (const m of read(file).matchAll(/preload:\s*path\.join\(__dirname,\s*'([\w./-]+)'\)/g)) if (!listed.has(m[1])) missing.push(`${file} -> ${m[1]}`);
  }
  assert.deepEqual(missing, []);
});
test('test files and installers are not shipped inside the app', () => {
  assert.deepEqual(pkg.build.files.filter(f => /\.test\.js$|\.zip$|\.exe$/.test(f)), []);
});
test('index.html loads the daily scripts in dependency order', () => {
  const html = read('index.html');
  const at = s => html.indexOf(`src="${s}"`);
  assert.ok(at('renderer.js') < at('daily-flow.js') && at('daily-flow.js') < at('daily-map.js') && at('daily-map.js') < at('daily-ui.js'));
  assert.ok(html.includes('href="daily.css"'));
});
