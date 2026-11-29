import { EXERCISE_METAS } from '../exercises/chapters';
import {
  parseRedirects,
  redirectProblems,
  robotsTxt,
  sitemapPaths,
  sitemapXml,
  withNoindex,
} from './seo-files';

describe('robotsTxt', () => {
  it('keeps crawlers out of the API only, and names the sitemap', () => {
    expect(robotsTxt()).toBe(
      'User-agent: *\nDisallow: /api/\n\nSitemap: https://kandrexercises.com/sitemap.xml\n',
    );
  });
});

describe('sitemapPaths', () => {
  it('lists the home page and every exercise', () => {
    const ids = EXERCISE_METAS.map(({ id }) => id);

    expect(sitemapPaths(ids)).toEqual([
      '/',
      ...ids.map((id) => `/exercises/${id}`),
    ]);
  });
});

describe('sitemapXml', () => {
  it("lists each path on the site's main address", () => {
    expect(sitemapXml(['/', '/exercises/1-1'])).toBe(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        '  <url><loc>https://kandrexercises.com/</loc></url>',
        '  <url><loc>https://kandrexercises.com/exercises/1-1</loc></url>',
        '</urlset>',
        '',
      ].join('\n'),
    );
  });

  it('escapes characters XML reserves', () => {
    expect(sitemapXml(['/a?b=1&c=<2>'])).toContain(
      '<loc>https://kandrexercises.com/a?b=1&amp;c=&lt;2&gt;</loc>',
    );
  });
});

describe('withNoindex', () => {
  it("adds a noindex tag to the page's head", () => {
    expect(withNoindex('<html><head><title>x</title></head></html>')).toMatch(
      /<meta name="robots" content="noindex" \/>\s*<\/head>/,
    );
  });
});

describe('redirects', () => {
  const pages = ['/', '/exercises/1-1', '/exercises/1-13a'];

  it('reads rules, skipping comments and blank lines', () => {
    expect(
      parseRedirects('# moved\n/exercises/1-13 /exercises/1-13a 301\n\n'),
    ).toEqual([
      { from: '/exercises/1-13', to: '/exercises/1-13a', status: 301 },
    ]);
  });

  it('finds nothing wrong with a permanent move to a page', () => {
    expect(
      redirectProblems(
        [{ from: '/exercises/1-13', to: '/exercises/1-13a', status: 301 }],
        pages,
      ),
    ).toEqual([]);
  });

  it('flags a redirect to something that is not a page', () => {
    expect(
      redirectProblems(
        [{ from: '/exercises/1-13', to: '/exercises/1-13x', status: 301 }],
        pages,
      ),
    ).toEqual([
      "/exercises/1-13 redirects to /exercises/1-13x, which isn't a page",
    ]);
  });

  it('flags a redirect that shadows a page', () => {
    expect(
      redirectProblems(
        [{ from: '/exercises/1-1', to: '/exercises/1-13a', status: 301 }],
        pages,
      ),
    ).toEqual(['/exercises/1-1 is a page, and is also redirected']);
  });

  it('flags a temporary redirect', () => {
    expect(
      redirectProblems(
        [{ from: '/exercises/1-13', to: '/exercises/1-13a', status: 302 }],
        pages,
      ),
    ).toEqual(['/exercises/1-13 redirects with 302; a permanent move is 301']);
  });
});
