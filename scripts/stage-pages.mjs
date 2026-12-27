import { writeFileSync, copyFileSync, lstatSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repository = fileURLToPath(new URL('../', import.meta.url));
const outputName = '_site';
const publicRoots = ['Assets', 'data', 'fonts', 'pages', 'scripts'];
const directoryName = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;
const fileName = /^[A-Za-z0-9][A-Za-z0-9_.-]*$/;
const privateDirectory = /^(?:credentials?|secrets?|private|internal|drafts?|raw|tmp|temp|backups?|logs?|node_modules)$/i;
const privateFilename = /^(?:credentials?|secrets?|service[-_]?account|client[-_]?secret|private[-_]?key|id_rsa|id_ed25519|oauth[-_]?tokens?|raw[-_]?transcripts?)(?:[._-]|$)/i;
const media = new Set(['png', 'jpg', 'jpeg', 'webp', 'avif', 'gif', 'svg']);

// Root entry points are stable application files, not a per-publication manifest.
const rootFiles = ['.nojekyll', 'favicon.ico', 'index.html', 'script.js', 'sitemap.xml', 'style.css', 'world-atlas.css'];
const verificationName = /^google[0-9a-f]{16}\.html$/;
const chars = (b, start, end) => b.subarray(start, end).toString('ascii');

function fail(path, message) {
  throw new Error(`${message}: ${JSON.stringify(path)}`);
}

function kind(path) {
  const parts = path.split('/');
  const root = parts[0];
  const basename = parts.at(-1);
  const extension = basename.split('.').at(-1).toLowerCase();
  if (parts.length === 1) {
    if (basename === '.nojekyll') return 'marker';
    if (verificationName.test(basename)) return 'verify';
    if (rootFiles.includes(basename)) return extension;
    return null;
  }
  if (!fileName.test(basename) || privateFilename.test(basename)) return null;
  if (root === 'Assets' && media.has(extension)) return extension;
  if (root === 'data' && extension === 'json') return extension;
  if (root === 'fonts' && (['ttf', 'otf', 'woff', 'woff2'].includes(extension) || /^(?:ofl|license)(?:[._-][a-z0-9_-]+)?\.txt$/i.test(basename))) return extension;
  if (root === 'pages' && extension === 'html') return extension;
  if (root === 'pages' && parts[1] === 'research' && extension === 'pdf' && parts.length >= 3) return extension;
  if (root === 'scripts' && parts.length === 2 && extension === 'js') return extension;
  return null;
}

function verify(path, type, b) {
  const sig = {
    marker: () => b.length === 0,
    ico: () => b.subarray(0, 4).equals(Buffer.from([0, 0, 1, 0])),
    png: () => b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
    jpg: () => b[0] === 255 && b[1] === 216 && b[2] === 255,
    jpeg: () => b[0] === 255 && b[1] === 216 && b[2] === 255,
    webp: () => chars(b, 0, 4) === 'RIFF' && chars(b, 8, 12) === 'WEBP',
    avif: () => chars(b, 4, 8) === 'ftyp' && /(?:avif|avis)/.test(chars(b, 8, 32)),
    gif: () => /^(GIF87a|GIF89a)/.test(chars(b, 0, 6)),
    pdf: () => chars(b, 0, 5) === '%PDF-',
    ttf: () => b.subarray(0, 4).equals(Buffer.from([0, 1, 0, 0])) || chars(b, 0, 4) === 'true',
    otf: () => chars(b, 0, 4) === 'OTTO',
    woff: () => chars(b, 0, 4) === 'wOFF',
    woff2: () => chars(b, 0, 4) === 'wOF2'
  };
  if (type in sig) {
    if (!sig[type]()) fail(path, 'File does not match the expected format');
    return;
  }
  let body;
  try { body = new TextDecoder('utf-8', { fatal: true }).decode(b); }
  catch { fail(path, 'Expected valid UTF-8'); }
  if (body.includes('\0')) fail(path, 'Unexpected binary content');
  if (type === 'verify' && body.trim() !== `google-site-verification: ${path}`) fail(path, 'Invalid site-verification file');
  if (type === 'svg' && !/<svg[\s>]/i.test(body)) fail(path, 'Invalid SVG');
  if (type === 'html' && !/^\s*<!doctype html\b/i.test(body)) fail(path, 'Expected an HTML document');
  if (type === 'xml' && !/<urlset[\s>]/i.test(body)) fail(path, 'Invalid sitemap');
  if (type === 'json') {
    try { JSON.parse(body); } catch { fail(path, 'Invalid JSON'); }
  }
  // Narrow offline guardrail for obvious credentials; never print matched values.
  if (/-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----|\b(?:github_pat_[A-Za-z0-9_]{40,}|gh[pousr]_[A-Za-z0-9]{36,}|xox[baprs]-[A-Za-z0-9-]{12,}|AIza[0-9A-Za-z_-]{35})(?![0-9A-Za-z_-])/i.test(body)) {
    fail(path, 'Possible credential in publishable text');
  }
}

export function stagePages(root = repository) {
  const files = [];
  function add(path, absolute, stats) {
    if (!stats.isFile() || stats.nlink !== 1) fail(path, 'Expected a regular, non-linked file');
    // Build-only Node modules live beside browser assets but are never published.
    if (/^scripts\/[A-Za-z0-9][A-Za-z0-9_.-]*\.mjs$/.test(path) && !privateFilename.test(path.split('/').at(-1))) return;
    const type = kind(path);
    if (!type) fail(path, 'Unexpected or private file in a public directory');
    verify(path, type, readFileSync(absolute));
    files.push(path);
  }
  function walk(relative) {
    const absolute = join(root, relative);
    const stats = lstatSync(absolute);
    if (stats.isSymbolicLink()) fail(relative, 'Symbolic links are not published');
    if (!stats.isDirectory()) { add(relative, absolute, stats); return; }
    const name = relative.split('/').at(-1);
    if ((!publicRoots.includes(relative) && !directoryName.test(name)) || privateDirectory.test(name)) fail(relative, 'Unexpected or private directory');
    for (const child of readdirSync(absolute).sort()) walk(`${relative}/${child}`);
  }
  for (const path of publicRoots) {
    const stats = lstatSync(join(root, path));
    if (!stats.isDirectory() || stats.isSymbolicLink()) fail(path, 'Expected a real source directory');
    walk(path);
  }
  for (const path of [...rootFiles, ...readdirSync(root).filter(p => verificationName.test(p))].sort()) {
    add(path, join(root, path), lstatSync(join(root, path)));
  }
  const output = join(root, outputName);
  mkdirSync(output); // Never reuse an output directory that may contain residual files.
  for (const path of files) {
    const dest = join(output, path);
    mkdirSync(dirname(dest), { recursive: true });
    if (path.startsWith('pages/lab-diaries/') && path.endsWith('.html')) {
      const html = readFileSync(join(root, path), 'utf8');
      const tag = '<script src="/granthana/scripts/analytics.js" defer></script>';
      const count = html.split(tag).length - 1;
      if (count > 1 || (!count && !/<html\b[^>]*>/i.test(html))) fail(path, 'Invalid Lab Diaries analytics placement');
      writeFileSync(dest, count ? html : html.replace(/<html\b[^>]*>/i, '$&' + tag));
      continue;
    }
    copyFileSync(join(root, path), dest);
  }
  return files.length;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    console.log(`Staged ${stagePages()} public files.`);
  } catch (error) {
    console.error(`Pages staging refused: ${error.message}`);
    process.exitCode = 1;
  }
}
