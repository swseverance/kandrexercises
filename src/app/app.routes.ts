import { Routes } from '@angular/router';
import { exerciseResolver } from './resolvers/exercise.resolver';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home/home').then((m) => m.Home),
  },
  {
    path: 'exercises',
    loadComponent: () =>
      import('./pages/exercises/exercises').then((m) => m.Exercises),
    children: [
      { path: '', redirectTo: '1-1', pathMatch: 'full' },
      {
        path: ':id',
        resolve: { exercise: exerciseResolver },
        loadComponent: () =>
          import('./pages/exercise-detail/exercise-detail').then(
            (m) => m.ExerciseDetail,
          ),
      },
    ],
  },
  {
    path: '**',
    loadComponent: () =>
      import('./pages/not-found/not-found').then((m) => m.NotFound),
  },
];
