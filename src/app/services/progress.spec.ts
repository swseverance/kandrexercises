import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Progress } from './progress';

describe('Progress', () => {
  function setup() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    return {
      progress: TestBed.inject(Progress),
      http: TestBed.inject(HttpTestingController),
    };
  }

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it("gives the user's status by exercise id", () => {
    const { progress, http } = setup();
    const next = vi.fn();

    progress.getStatuses().subscribe(next);
    http
      .expectOne('/api/progress')
      .flush({ statuses: { '1-1': 'passed', '1-2': 'failed' } });

    expect(next).toHaveBeenCalledWith({ '1-1': 'passed', '1-2': 'failed' });
  });

  it('errors when signed out', () => {
    const { progress, http } = setup();
    const error = vi.fn();

    progress.getStatuses().subscribe({ error });
    http
      .expectOne('/api/progress')
      .flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(error).toHaveBeenCalled();
  });
});
