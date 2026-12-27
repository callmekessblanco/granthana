import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { stagePages } from '../scripts/stage-pages.mjs';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'granthana-stage-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const put = (file, content) => {
    const path = join(root, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  };
  for (const dir of ['Assets', 'data', 'fonts', 'pages', 'scripts']) mkdirSync(join(root, dir));
  put('.nojekyll', '');
  put('favicon.ico', Buffer.from([0, 0, 1, 0, 1, 0]));
  put('index.html', '<!doctype html><html lang="en"><title>Root</title></html>');
  put('script.js', 'console.log("local");');
  put('sitemap.xml', '<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>');
  put('style.css', 'body { color: black; }');
  put('world-atlas.css', 'body { color: black; }');
  put('data/world-atlas.json', '{"regions":[]}');
  put('fonts/OFL.txt', 'Sil Open Font License');
  put('scripts/analytics.js', '"use strict";');
  return { root, put, output: file => join(root, '_site', file) };
}

test('new standard publication works without updating policy or listing files', t => {
  const f = fixture(t);
  const files = {
    'pages/research/new-paper.html': '<!doctype html><html lang="en"><title>Title</title></html>',
    'pages/research/GRANTHANA_New_Paper_EN_Publication_v1.0.pdf': '%PDF-1.7',
    'Assets/publications/new-paper.png': Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  };
  for (const [path, bytes] of Object.entries(files)) f.put(path, bytes);
  f.put('scripts/build-helper.mjs', '// local-only build helper');
  f.put('README.md', 'Not a site file');
  assert.equal(stagePages(f.root), 13);
  for (const [path, bytes] of Object.entries(files)) assert.deepEqual(readFileSync(f.output(path)), Buffer.from(bytes));
  for (const path of ['scripts/build-helper.mjs', 'README.md', '.git']) assert(!existsSync(f.output(path)));
});

for (const [name, path, bytes, error] of [
  ['unapproved archive', 'Assets/publications/backup.zip', '', /Unexpected or private file/],
  ['dotfile', 'data/.env', '', /Unexpected or private file/],
  ['private directory with allowed extension', 'data/private/example.json', '{}', /Unexpected or private directory/],
  ['private filename with allowed extension', 'data/service-account.json', '{}', /Unexpected or private file/],
  ['PDF outside research', 'pages/example.pdf', '%PDF-1.7', /Unexpected or private file/],
  ['mislabelled PDF', 'pages/research/mislabelled.pdf', 'not a PDF', /expected format/],
  ['non-JSON dataset', 'data/broken.json', '{', /Invalid JSON/],
  ['detectable credential marker in text', 'data/public.json', JSON.stringify({ placeholder: '-----BEGIN ' + 'PRIVATE KEY-----' }), /Possible credential/]
]) {
  test(`refuses ${name} without partial output`, t => {
    const f = fixture(t);
    f.put(path, bytes);
    assert.throws(() => stagePages(f.root), error);
    assert(!existsSync(f.output('')));
  });
}
test('refuses symbolic links and hard links', t => {
  const f = fixture(t);
  const source = join(f.root, 'data/world-atlas.json');
  const target = join(f.root, 'data/new.json');
  symlinkSync(source, target);
  assert.throws(() => stagePages(f.root), /Symbolic links/);
  rmSync(target);
  linkSync(source, target);
  assert.throws(() => stagePages(f.root), /non-linked file/);
  assert(!existsSync(f.output('')));
});
test('refuses to reuse an existing staging output', t => {
  const f = fixture(t);
  f.put('_site/should-not-survive', 'stale data');
  assert.throws(() => stagePages(f.root), /EEXIST/);
  assert.equal(readFileSync(f.output('should-not-survive'), 'utf8'), 'stale data');
});

test('Lab Diaries pages include the shared consent gate exactly once', t => {
  const f = fixture(t);
  const gate = '<script src="/granthana/scripts/analytics.js" defer></script>';
  for (const name of ['existing', 'future']) {
    f.put('pages/lab-diaries/' + name + '.html', '<!doctype html><html><head>' + (name === 'existing' ? gate : '') + '</head><body></body></html>');
  }
  stagePages(f.root);
  for (const name of ['existing', 'future']) {
    const html = readFileSync(f.output('pages/lab-diaries/' + name + '.html'), 'utf8');
    assert.equal(html.split(gate).length, 2);
  }
});
