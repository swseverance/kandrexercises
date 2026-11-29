import { ExerciseSource } from '../models/exercise';
import { renderMarkdown } from './markdown';

/**
 * One dynamic import per exercise, so each is its own chunk, fetched only
 * when that exercise is opened. The paths have to be written out: the
 * bundler can't follow one built from the id.
 */
const LOADERS: Record<string, () => Promise<{ exercise: ExerciseSource }>> = {
  '1-1': () => import('./1/1/exercise'),
  '1-2': () => import('./1/2/exercise'),
  '1-3': () => import('./1/3/exercise'),
  '1-4': () => import('./1/4/exercise'),
  '1-5': () => import('./1/5/exercise'),
  '1-6': () => import('./1/6/exercise'),
  '1-7': () => import('./1/7/exercise'),
  '1-8': () => import('./1/8/exercise'),
  '1-9': () => import('./1/9/exercise'),
  '1-10': () => import('./1/10/exercise'),
  '1-11': () => import('./1/11/exercise'),
  '1-12': () => import('./1/12/exercise'),
  '1-13a': () => import('./1/13a/exercise'),
  '1-13b': () => import('./1/13b/exercise'),
  '1-14': () => import('./1/14/exercise'),
  '1-15': () => import('./1/15/exercise'),
  '1-16': () => import('./1/16/exercise'),
  '1-17': () => import('./1/17/exercise'),
  '1-18': () => import('./1/18/exercise'),
  '1-19': () => import('./1/19/exercise'),
  '1-20': () => import('./1/20/exercise'),
  '1-21': () => import('./1/21/exercise'),
  '1-22': () => import('./1/22/exercise'),
  '1-23': () => import('./1/23/exercise'),
  '1-24': () => import('./1/24/exercise'),
  '2-1': () => import('./2/1/exercise'),
  '2-2': () => import('./2/2/exercise'),
  '2-3': () => import('./2/3/exercise'),
  '2-4': () => import('./2/4/exercise'),
  '2-5': () => import('./2/5/exercise'),
  '2-6': () => import('./2/6/exercise'),
  '2-7': () => import('./2/7/exercise'),
  '2-8': () => import('./2/8/exercise'),
  '2-9': () => import('./2/9/exercise'),
  '2-10': () => import('./2/10/exercise'),
  '3-1': () => import('./3/1/exercise'),
  '3-2a': () => import('./3/2a/exercise'),
  '3-2b': () => import('./3/2b/exercise'),
  '3-3': () => import('./3/3/exercise'),
  '3-4': () => import('./3/4/exercise'),
  '3-5': () => import('./3/5/exercise'),
  '3-6': () => import('./3/6/exercise'),
  '4-1': () => import('./4/1/exercise'),
  '4-2': () => import('./4/2/exercise'),
  '4-3': () => import('./4/3/exercise'),
  '4-4': () => import('./4/4/exercise'),
  '4-5': () => import('./4/5/exercise'),
  '4-6': () => import('./4/6/exercise'),
  '4-7': () => import('./4/7/exercise'),
  '4-8': () => import('./4/8/exercise'),
  '4-10': () => import('./4/10/exercise'),
  '4-11': () => import('./4/11/exercise'),
  '4-12': () => import('./4/12/exercise'),
  '4-13': () => import('./4/13/exercise'),
  '4-14': () => import('./4/14/exercise'),
  '5-1': () => import('./5/1/exercise'),
  '5-2': () => import('./5/2/exercise'),
  '5-3': () => import('./5/3/exercise'),
  '5-4': () => import('./5/4/exercise'),
  '5-5': () => import('./5/5/exercise'),
  '5-6': () => import('./5/6/exercise'),
  '5-7': () => import('./5/7/exercise'),
  '5-8': () => import('./5/8/exercise'),
  '5-9': () => import('./5/9/exercise'),
  '5-10': () => import('./5/10/exercise'),
  '5-11': () => import('./5/11/exercise'),
  '5-12': () => import('./5/12/exercise'),
  '5-13': () => import('./5/13/exercise'),
  '5-14': () => import('./5/14/exercise'),
  '5-15': () => import('./5/15/exercise'),
  '5-16': () => import('./5/16/exercise'),
  '5-17': () => import('./5/17/exercise'),
  '5-18': () => import('./5/18/exercise'),
  '5-19': () => import('./5/19/exercise'),
  '5-20': () => import('./5/20/exercise'),
  '6-1': () => import('./6/1/exercise'),
  '6-2': () => import('./6/2/exercise'),
  '6-3': () => import('./6/3/exercise'),
  '6-4': () => import('./6/4/exercise'),
  '6-5': () => import('./6/5/exercise'),
  '6-6': () => import('./6/6/exercise'),
  '7-1': () => import('./7/1/exercise'),
  '7-2': () => import('./7/2/exercise'),
  '7-3': () => import('./7/3/exercise'),
  '7-4': () => import('./7/4/exercise'),
  '7-5': () => import('./7/5/exercise'),
  '7-6': () => import('./7/6/exercise'),
  '7-7': () => import('./7/7/exercise'),
  '7-8': () => import('./7/8/exercise'),
  '8-1': () => import('./8/1/exercise'),
  '8-2': () => import('./8/2/exercise'),
  '8-3': () => import('./8/3/exercise'),
  '8-4': () => import('./8/4/exercise'),
  '8-6': () => import('./8/6/exercise'),
  '8-7': () => import('./8/7/exercise'),
  '8-8': () => import('./8/8/exercise'),
};

/** The ids that can be loaded; the same set as chapters.ts lists. */
export const LOADABLE_EXERCISE_IDS: string[] = Object.keys(LOADERS);

/**
 * An exercise in full, or null if there's none with that id. Descriptions
 * are written in markdown and come back as HTML.
 */
export async function loadExercise(id: string): Promise<ExerciseSource | null> {
  // Not `LOADERS[id]`: that would find "constructor" and the like.
  if (!Object.hasOwn(LOADERS, id)) {
    return null;
  }

  const { exercise } = await LOADERS[id]();

  return { ...exercise, description: renderMarkdown(exercise.description) };
}
