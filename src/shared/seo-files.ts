import { SITE_URL } from './site';

/**
 * robots.txt. Crawlers are kept out of the API only: a page that shouldn't
 * be indexed says so itself (noindex), which a Disallow would stop them
 * from seeing.
 */
export function robotsTxt(): string {
  return [
    'User-agent: *',
    'Disallow: /api/',
    '',
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    '',
  ].join('\n');
}

/** sitemap.xml listing `paths` (each starting with "/") on the site's main address. */
export function sitemapXml(paths: readonly string[]): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...paths.map(
      (path) => `  <url><loc>${escapeXml(SITE_URL + path)}</loc></url>`,
    ),
    '</urlset>',
    '',
  ].join('\n');
}

/**
 * The pages search engines should index: the home page and every exercise.
 * The home page's path is "/", an exercise's has no trailing slash, as in
 * their canonical links.
 */
export function sitemapPaths(exerciseIds: readonly string[]): string[] {
  return ['/', ...exerciseIds.map((id) => `/exercises/${id}`)];
}

/**
 * Marks a page as one search engines should leave out, for the page served
 * at unknown addresses: the app only adds this itself once it has started.
 */
export function withNoindex(html: string): string {
  return html.replace(
    '</head>',
    '  <meta name="robots" content="noindex" />\n  </head>',
  );
}

export type Redirect = { from: string; to: string; status: number };

/** The rules in a Cloudflare _redirects file, skipping comments and blanks. */
export function parseRedirects(file: string): Redirect[] {
  return file
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('#'))
    .map((line) => {
      const [from, to, status] = line.split(/\s+/);

      return { from, to, status: Number(status ?? 302) };
    });
}

/**
 * What's wrong with the redirects, given the pages that exist: each should
 * be permanent, lead to a page, and not shadow one.
 */
export function redirectProblems(
  redirects: readonly Redirect[],
  pagePaths: readonly string[],
): string[] {
  const pages = new Set(pagePaths);

  return redirects.flatMap(({ from, to, status }) => [
    ...(status === 301
      ? []
      : [`${from} redirects with ${status}; a permanent move is 301`]),
    ...(pages.has(to)
      ? []
      : [`${from} redirects to ${to}, which isn't a page`]),
    ...(pages.has(from) ? [`${from} is a page, and is also redirected`] : []),
  ]);
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
