import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Stats } from './stats';

describe('Stats', () => {
  function setup(platform: 'browser' | 'server' = 'browser') {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: PLATFORM_ID, useValue: platform },
      ],
    });

    return {
      stats: TestBed.inject(Stats),
      http: TestBed.inject(HttpTestingController),
    };
  }

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('has no counts until they load', () => {
    const { stats, http } = setup();

    expect(stats.of('1-1')).toBeNull();

    http.expectOne('/api/stats').flush({ stats: {} });
  });

  it("gives an exercise's counts once loaded", () => {
    const { stats, http } = setup();

    http
      .expectOne('/api/stats')
      .flush({ stats: { '1-1': { compiled: 10, passed: 4 } } });

    expect(stats.of('1-1')).toEqual({ compiled: 10, passed: 4 });
  });

  it('counts an exercise nobody has submitted as zero', () => {
    const { stats, http } = setup();

    http.expectOne('/api/stats').flush({ stats: {} });

    expect(stats.of('1-2')).toEqual({ compiled: 0, passed: 0 });
  });

  it("stays without counts when they can't be loaded", () => {
    const { stats, http } = setup();

    http
      .expectOne('/api/stats')
      .flush(null, { status: 500, statusText: 'Server Error' });

    expect(stats.of('1-1')).toBeNull();
  });

  it("doesn't ask for them while prerendering", () => {
    const { stats, http } = setup('server');

    http.expectNone('/api/stats');
    expect(stats.of('1-1')).toBeNull();
  });
});
