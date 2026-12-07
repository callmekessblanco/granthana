# GRANTHANA official website v1.0

A buildless English-language website. Home presents the project, development
status, publication titles, and featured characters. Characters contains the
full nine-character catalogue with ages, roles, and links to individual
profiles. Research displays both publication covers and links to Zenodo.
World contains an interactive atlas of Shinkoku. Game, PERSONA Engine,
Media, and About have interim pages.

## Preview locally

Double-click `index.html` to open the site in a browser. The stylesheet, fonts,
and images load from this folder.

For an HTTP preview, run a static server from this folder. For example, if
Python 3 is installed:

```sh
python -m http.server 8080 --bind 127.0.0.1
```

Then open [http://127.0.0.1:8080/](http://127.0.0.1:8080/). Stop the server
with Ctrl+C.

## Publish on GitHub Pages

1. After the site content is approved, copy this folder's contents into the root
   of a dedicated site repository or a branch containing only the site. Include
   `.nojekyll`, `Assets/`, `fonts/`, and `pages/`. Preserve file-name case.
2. In **Settings → Pages**, select **Deploy from a branch**. Choose the site
   branch and **/(root)**. Save.
3. Open the URL shown in **Settings → Pages** and check Home, Characters, and
   the roadmap link.

If you use a GitHub Actions publishing workflow, upload this folder as the Pages
artifact so that `index.html` is at its root. Publish this folder by itself to
keep private project files outside the deployment.
[GitHub Pages publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Update site content

- Edit `index.html` to update milestones, publication titles, project copy,
  and the featured roster. Keep publication titles and cover paths in sync
  with `pages/research.html`. Each Home card links to its entry on Research.
  Store cover files under `Assets/publications/`.
- Edit `pages/characters.html` to update the catalogue. Adjust
  `--portrait-x`, `--portrait-y`, or `--portrait-width` in `style.css` to
  refine individual crops. The portrait layer clips to the central alpha
  opening of the original frame. Edit full biographies in
  `pages/characters/` and keep ages and roles in sync with the catalogue.
- Update navigation or footer entries on each page when their public
  destinations are approved. The header uses the story language names
  Severian (RU) and Aldenic (EN). Aldenic indicates the current English
  edition. Severian is marked unavailable until a Russian edition exists.
- Atlas content is in `pages/world.html` and mirrored as structured public
  data in `data/world-atlas.json`. Keep both in sync when editing. Marker
  positions are image pixels in the original 1122 × 1402 artwork, converted
  to percentages in the HTML. Inland road distances and travel durations
  follow the game's approved travel calibration.
- Typography is bundled locally. Cormorant Garamond is distributed under the
  [SIL Open Font License](fonts/OFL.txt).

## Add a research publication

1. Use an existing article HTML file in `pages/research/` as the template.
   Set the canonical URL, official title, author tags, exact publication date,
   DOI, and visible author-written abstract. Use one citation_author tag per
   author and use YYYY/MM/DD for citation_publication_date.
2. Confirm redistribution rights and copy the unchanged repository PDFs into
   the same directory as the HTML page. Verify the source checksum, the text
   layer on each page, and the 5 MB file limit. Credit the author, link the
   original record and license, and label any alternate language files.
3. Set citation_pdf_url to the absolute HTTPS address of the full text matching
   the landing page's language. Link all delivered versions in the body.
4. Add a normal HTML link in `pages/research.html` and the landing page's
   canonical URL in `sitemap.xml`. Verify the article and PDF URLs after
   deployment. The robots.txt that governs this Pages project lives at the
   root of the host, above the `/granthana/` directory.

## Search readiness before publishing

Run `node scripts/check-search.mjs --write-sitemap` after updating public pages.
Run `node scripts/check-search.mjs` to check sitemap coverage, canonical URLs,
relative links, and publication markup before pushing. The Search readiness
workflow runs the same read-only check on GitHub. GitHub Pages continues to
deploy from the root of the main branch.

### Google Search Console

Use a URL-prefix property for `https://callmekessblanco.github.io/granthana/`.
Keep the HTML verification file issued by Google at the project root. The
verification file is excluded from the sitemap. Once ownership is verified,
submit `sitemap.xml` in Sitemaps. In URL Inspection, test each new publication
landing page and use Request indexing. Use the live report to check crawl
access and the Google-selected canonical. Keep the original Zenodo record
and files as the bibliography and full-text source for every update.
