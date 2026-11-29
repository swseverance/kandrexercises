import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { SITE_URL } from '../../shared/site';
import { Seo } from './seo';

describe('Seo', () => {
  let seo: Seo;
  let document: Document;

  const meta = (selector: string) =>
    document.head.querySelector(`meta[${selector}]`)?.getAttribute('content');
  const canonical = () =>
    document.head.querySelector('link[rel="canonical"]')?.getAttribute('href');

  beforeEach(() => {
    seo = TestBed.inject(Seo);
    document = TestBed.inject(DOCUMENT);
  });

  afterEach(() => seo.setUnindexedPage('cleanup'));

  it('sets the title, description and canonical URL of an indexed page', () => {
    seo.setPage('Exercise 1-1', 'Say hello.', '/exercises/1-1');

    const url = `${SITE_URL}/exercises/1-1`;
    expect(TestBed.inject(Title).getTitle()).toBe(
      'Exercise 1-1 | K&R Exercises',
    );
    expect(meta('name="description"')).toBe('Say hello.');
    expect(meta('property="og:title"')).toBe('Exercise 1-1 | K&R Exercises');
    expect(meta('property="og:description"')).toBe('Say hello.');
    expect(meta('property="og:url"')).toBe(url);
    expect(meta('name="robots"')).toBeUndefined();
    expect(canonical()).toBe(url);
  });

  it('titles a page with the site name alone when given no title', () => {
    seo.setPage(null, 'Home.', '/');

    expect(TestBed.inject(Title).getTitle()).toBe('K&R Exercises');
  });

  it('reuses one canonical link across pages', () => {
    seo.setPage('A', 'a', '/a');
    seo.setPage('B', 'b', '/b');

    expect(document.head.querySelectorAll('link[rel="canonical"]').length).toBe(
      1,
    );
    expect(canonical()).toBe(`${SITE_URL}/b`);
  });

  it('marks an unindexed page noindex and drops its canonical link', () => {
    seo.setPage('A', 'a', '/a');

    seo.setUnindexedPage('Not found');

    expect(meta('name="robots"')).toBe('noindex');
    expect(meta('name="description"')).toBeUndefined();
    expect(canonical()).toBeUndefined();
  });
});
