/**
 * Adds what a static site needs beside its pages, after `ng build`:
 * robots.txt, sitemap.xml and the page served at unknown addresses. A
 * server would answer these itself; here they have to be files.
 *
 * Also checks what was built, and fails the build if a page search engines
 * will be sent to is missing or the redirects are wrong.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { EXERCISE_METAS } from '../src/exercises/chapters';
import {
  parseRedirects,
  redirectProblems,
  robotsTxt,
  sitemapPaths,
  sitemapXml,
  withNoindex,
} from '../src/shared/seo-files';

const DIST = 'dist/kandrexercises/browser';

const paths = sitemapPaths(EXERCISE_METAS.map(({ id }) => id));
const problems: string[] = [];

// Every page in the sitemap was built, as the file its address is served from.
for (const path of paths) {
  if (!existsSync(join(DIST, path, 'index.html'))) {
    problems.push(`${path} is in the sitemap but wasn't built`);
  }
}

problems.push(
  ...redirectProblems(
    parseRedirects(readFileSync(join(DIST, '_redirects'), 'utf8')),
    paths,
  ),
);

if (problems.length > 0) {
  console.error(problems.map((problem) => `✘ ${problem}`).join('\n'));
  process.exit(1);
}

writeFileSync(join(DIST, 'robots.txt'), robotsTxt());
writeFileSync(join(DIST, 'sitemap.xml'), sitemapXml(paths));

// Unknown addresses get the app with nothing prerendered into it, so it
// draws the not-found page itself; Cloudflare serves 404.html with a 404.
writeFileSync(
  join(DIST, '404.html'),
  withNoindex(readFileSync(join(DIST, 'index.csr.html'), 'utf8')),
);

console.log(
  `robots.txt, sitemap.xml (${paths.length} pages) and 404.html written`,
);
