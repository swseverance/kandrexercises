import { ResolveFn } from '@angular/router';
import { loadExercise } from '../../exercises/load';
import { ExerciseSource } from '../../models/exercise';

/**
 * Loads the :id route's exercise before the page is shown, so it is in the
 * prerendered HTML and the page never renders half-empty.
 *
 * Resolves null when there's no such exercise (a typo, old bookmark or
 * removed exercise), so the page shows the 404 page at the same URL.
 */
export const exerciseResolver: ResolveFn<ExerciseSource | null> = (route) =>
  loadExercise(route.paramMap.get('id')!);
