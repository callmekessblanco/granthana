
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const base = new URL('https://callmekessblanco.github.io/granthana/');
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const file = join(dir, entry.name);
  return entry.isDirectory() ? walk(file) : [file];
});
const pages = ['index.html', ...walk(join(root, 'pages'))
  .filter((path) => path.endsWith('.html')).map((path) => relative(root, path).replaceAll('\\', '/')).sort()];
const errors = [];
const checks = new Map(pages.map((path) => [path, readFileSync(join(root, path), 'utf8')]));
const urlFor = (path) => new URL(path === 'index.html' ? '' : path.split('/').map(encodeURIComponent).join('/'), base).href;
const meta = (html, name) => [...html.matchAll(/<meta\s+name="([^"]+)"\s+content="([^"]*)"/gi)]
  .filter((match) => match[1].toLowerCase() === name).map((match) => match[2]);
const canIndex = (html) => !['robots', 'googlebot'].some((name) =>
  meta(html, name).some((value) => /\b(?:noindex|none)\b/i.test(value)));
const find = (path) => {
  const relativePath = path === '' ? 'index.html' : path;
  let current = root;
  for (const segment of relativePath.split('/')) {
    if (!existsSync(current) || !statSync(current).isDirectory() || !readdirSync(current).includes(segment)) return;
    current = join(current, segment);
  }
  return statSync(current).isFile() ? current : undefined;
};
const researchIndex = checks.get('pages/research.html');
const titles = new Set();
let papers = 0;

for (const [path, html] of checks) {
  const url = urlFor(path);
  const canonical = [...html.matchAll(/<link\s+rel="canonical"\s+href="([^"]+)"/gi)];
  if (canonical.length !== 1 || canonical[0][1] !== url) errors.push(path + ': canonical must equal ' + url);
  const title = html.match(/<title>([^<]+)<\/title>/i)?.[1];
  if (!title || titles.has(title) || !meta(html, 'description')[0]) errors.push(path + ': missing or duplicate title, or missing description');
  titles.add(title);

  for (const match of html.matchAll(/\b(?:href|src|srcset)="([^"]+)"/gi)) {
    const target = new URL(match[1].replaceAll('&amp;', '&'), url);
    if (target.origin !== base.origin) continue;
    if (!target.pathname.startsWith(base.pathname)) {
      errors.push(path + ': link leaves deployment path: ' + match[1]);
      continue;
    }
    const targetPath = decodeURIComponent(target.pathname.slice(base.pathname.length));
    const file = find(targetPath);
    if (!file) {
      errors.push(path + ': link target missing or mis-cased: ' + match[1]);
      continue;
    }
    if (target.hash && file.endsWith('.html')) {
      const id = decodeURIComponent(target.hash.slice(1));
      const ids = [...readFileSync(file, 'utf8').matchAll(/\bid="([^"]+)"/g)].map((item) => item[1]);
      if (!ids.includes(id)) errors.push(path + ': missing fragment ' + match[1]);
    }
  }

  if (!path.startsWith('pages/research/')) continue;
  papers++;
  for (const name of ['citation_title', 'citation_author', 'citation_publication_date', 'citation_pdf_url', 'citation_doi']) {
    if (!meta(html, name).some(Boolean)) errors.push(path + ': missing ' + name);
  }
  if (!/^\d{4}\/\d{2}\/\d{2}$/.test(meta(html, 'citation_publication_date')[0] ?? '')) errors.push(path + ': invalid citation date format');
  const pdf = URL.canParse(meta(html, 'citation_pdf_url')[0] ?? '') && new URL(meta(html, 'citation_pdf_url')[0]);
  if (!pdf || pdf.protocol !== 'https:' || pdf.origin !== base.origin || dirname(pdf.pathname) !== dirname(new URL(url).pathname)) {
    errors.push(path + ': use an absolute HTTPS PDF URL in the same directory');
  } else {
    const file = find(decodeURIComponent(pdf.pathname.slice(base.pathname.length)));
    if (!file?.endsWith('.pdf') || statSync(file).size > 5_000_000 ||
        !readFileSync(file).subarray(0, 5).equals(Buffer.from('%PDF-'))) errors.push(path + ': invalid or oversized citation PDF');
    const filename = decodeURIComponent(pdf.pathname.split('/').at(-1));
    if (!html.includes('href="' + filename + '"')) errors.push(path + ': missing direct full text link');
  }
  if (!/<section class="paper-abstract"[\s\S]*?<p>[^<]+<\/p>/i.test(html) || !canIndex(html)) errors.push(path + ': missing static abstract or indexing disabled');
  if (!researchIndex.includes('href="' + path.slice('pages/'.length) + '"')) errors.push(path + ': no HTML link from Research');
}

const indexable = pages.filter((path) => canIndex(checks.get(path)));
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  indexable.map((path) => '  <url><loc>' + urlFor(path) + '</loc></url>').join('\n') + '\n</urlset>\n';
const output = join(root, 'sitemap.xml');
if (process.argv.includes('--write-sitemap') && errors.length === 0) writeFileSync(output, sitemap);
if (!existsSync(output) || readFileSync(output, 'utf8').replaceAll('\r\n', '\n') !== sitemap) {
  errors.push('sitemap.xml does not match the indexable canonical URLs. Run with --write-sitemap.');
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Search checks passed: ' + indexable.length + ' sitemap URLs, ' + papers + ' research articles, and internal links.');
}
