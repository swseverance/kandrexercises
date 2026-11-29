import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import {
  ExerciseRecordResponseBody,
  SubmissionRequestBody,
  SubmissionResponseBody,
} from '../../models/exercise-record';
import { ProgressResponseBody, TestStatus } from '../../models/exercise-status';

/** What the Worker keeps about how people are doing on the exercises. */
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

  /**
   * What the user has saved for an exercise: the code they last submitted,
   * how it went, and their recent submissions. Errors when signed out.
   */
  getRecord(exerciseId: string): Observable<ExerciseRecordResponseBody> {
    return this.http.get<ExerciseRecordResponseBody>(
      `/api/exercises/${exerciseId}`,
    );
  }

  /**
   * Records a submission that has been compiled and run here. It is counted
   * for everyone, and saved if the user is signed in.
   */
  saveSubmission(
    exerciseId: string,
    submission: SubmissionRequestBody,
  ): Observable<SubmissionResponseBody> {
    return this.http.post<SubmissionResponseBody>(
      `/api/exercises/${exerciseId}`,
      submission,
    );
  }
}
