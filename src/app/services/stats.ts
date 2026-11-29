import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { inject, PLATFORM_ID, Service, signal } from '@angular/core';
import {
  ExerciseStats,
  ExerciseStatsResponseBody,
} from '../../models/exercise-stats';

/**
 * Everyone's submission counts for every exercise, from one request.
 *
 * Fetched in the browser only: pages are prerendered once at build time,
 * so counts baked into them would be out of date, and the same for
 * everyone, until the next deploy.
 */
@Service()
export class Stats {
  private readonly all = signal<Record<string, ExerciseStats> | null>(null);

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;

    inject(HttpClient)
      .get<ExerciseStatsResponseBody>('/api/stats')
      .subscribe({
        next: ({ stats }) => this.all.set(stats),
        // The counts are an extra: pages show dashes without them.
        error: () => undefined,
      });
  }

  /**
   * An exercise's counts. Null until they've loaded, and if they couldn't
   * be; an exercise nobody has submitted counts as zero.
   */
  of(exerciseId: string): ExerciseStats | null {
    const all = this.all();

    return all && (all[exerciseId] ?? { compiled: 0, passed: 0 });
  }
}
