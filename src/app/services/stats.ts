import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import {
  ExerciseStats,
  ExerciseStatsResponseBody,
} from '../../models/exercise-stats';

/** Everyone's submission counts, from the Worker. */
@Service()
export class Stats {
  private readonly http = inject(HttpClient);

  /**
   * Every exercise's counts, by exercise id, from one request. An exercise
   * nobody has submitted isn't in it.
   */
  getAll(): Observable<Record<string, ExerciseStats>> {
    return this.http
      .get<ExerciseStatsResponseBody>('/api/stats')
      .pipe(map(({ stats }) => stats));
  }
}
