import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Stats } from './stats';

describe('Stats', () => {
  function setup() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    return {
      stats: TestBed.inject(Stats),
      http: TestBed.inject(HttpTestingController),
    };
  }

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it("gives every exercise's counts by id", () => {
    const { stats, http } = setup();
    const next = vi.fn();

    stats.getAll().subscribe(next);
    http
      .expectOne('/api/stats')
      .flush({ stats: { '1-1': { compiled: 10, passed: 4 } } });

    expect(next).toHaveBeenCalledWith({ '1-1': { compiled: 10, passed: 4 } });
  });

  it("errors when they can't be loaded", () => {
    const { stats, http } = setup();
    const error = vi.fn();

    stats.getAll().subscribe({ error });
    http
      .expectOne('/api/stats')
      .flush(null, { status: 500, statusText: 'Server Error' });

    expect(error).toHaveBeenCalled();
  });
});
