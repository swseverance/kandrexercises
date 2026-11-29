import { DOCUMENT, inject, Service } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

/** Ends every page title, and is the whole title when a page passes null. */
const SITE_NAME = 'K&R Exercises';

/**
 * The site's main address, without a trailing slash. Canonical links name
 * it whichever address a page was actually served from.
 */
export const SITE_URL = 'https://kandrexercises.com';

/**
 * Sets each page's title, description and canonical URL. Set while
 * prerendering, so crawlers get them in the HTML; set again in the browser
 * on navigation.
 */
@Service()
export class Seo {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  /**
   * A page search engines should index. `title` goes before the site name;
   * null for a page titled with the site name alone.
   */
  setPage(title: string | null, description: string, path: string): void {
    const fullTitle = title ? `${title} | ${SITE_NAME}` : SITE_NAME;
    const url = `${SITE_URL}${path}`;

    this.title.setTitle(fullTitle);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:title', content: fullTitle });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.removeTag('name="robots"');
    this.setCanonical(url);
  }

  /** A page search engines should leave out, such as a 404 page. */
  setUnindexedPage(title: string): void {
    const fullTitle = `${title} | ${SITE_NAME}`;

    this.title.setTitle(fullTitle);
    this.meta.removeTag('name="description"');
    this.meta.updateTag({ property: 'og:title', content: fullTitle });
    this.meta.removeTag('property="og:description"');
    this.meta.removeTag('property="og:url"');
    this.meta.updateTag({ name: 'robots', content: 'noindex' });
    this.setCanonical(null);
  }

  private setCanonical(url: string | null): void {
    const head = this.document.head;
    let link = head.querySelector<HTMLLinkElement>('link[rel="canonical"]');

    if (url === null) {
      link?.remove();
      return;
    }

    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      head.appendChild(link);
    }

    link.setAttribute('href', url);
  }
}
