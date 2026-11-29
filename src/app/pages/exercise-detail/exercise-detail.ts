import { Component, effect, inject, input } from '@angular/core';
import { NzTypographyModule } from 'ng-zorro-antd/typography';
import { ExerciseSource } from '../../../models/exercise';
import { exerciseName, ExerciseNamePipe } from '../../pipes/exercise-name-pipe';
import { Seo } from '../../services/seo';
import { NotFound } from '../not-found/not-found';

/**
 * One exercise. For now only its heading and description: the editor,
 * tests and submissions are still to come.
 */
@Component({
  selector: 'app-exercise-detail',
  imports: [ExerciseNamePipe, NotFound, NzTypographyModule],
  templateUrl: './exercise-detail.html',
  styleUrl: './exercise-detail.scss',
})
export class ExerciseDetail {
  /** From exerciseResolver; null when there's no exercise with the URL's id. */
  readonly exercise = input.required<ExerciseSource | null>();

  constructor() {
    const seo = inject(Seo);

    // An effect: the component is reused when moving between exercises.
    effect(() => {
      const exercise = this.exercise();

      if (exercise) {
        seo.setPage(
          // The book's name first: it's what people search for, and search
          // results cut a long title off at the end.
          `The C Programming Language, ${exerciseName(exercise)}: ${exercise.title}`,
          exercise.summary,
          `/exercises/${exercise.id}`,
        );
      }
    });
  }
}
