import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ProgressResponseBody, TestStatus } from '../../models/exercise-status';

/** The signed-in user's progress through the exercises, from the Worker. */
@Service()
export class Progress {
  private readonly http = inject(HttpClient);

  /**
   * The user's status by exercise id. An exercise they haven't submitted,
   * or whose tests have changed since, isn't in it. Errors when signed out.
   */
  getStatuses(): Observable<Record<string, TestStatus>> {
    return this.http
      .get<ProgressResponseBody>('/api/progress')
      .pipe(map(({ statuses }) => statuses));
  }
}
