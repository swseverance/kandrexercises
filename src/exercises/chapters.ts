import { Chapter, ExerciseMeta } from '../models/exercise';
import { meta as meta1_1 } from './1/1/meta';
import { meta as meta1_10 } from './1/10/meta';
import { meta as meta1_11 } from './1/11/meta';
import { meta as meta1_12 } from './1/12/meta';
import { meta as meta1_13a } from './1/13a/meta';
import { meta as meta1_13b } from './1/13b/meta';
import { meta as meta1_14 } from './1/14/meta';
import { meta as meta1_15 } from './1/15/meta';
import { meta as meta1_16 } from './1/16/meta';
import { meta as meta1_17 } from './1/17/meta';
import { meta as meta1_18 } from './1/18/meta';
import { meta as meta1_19 } from './1/19/meta';
import { meta as meta1_2 } from './1/2/meta';
import { meta as meta1_20 } from './1/20/meta';
import { meta as meta1_21 } from './1/21/meta';
import { meta as meta1_22 } from './1/22/meta';
import { meta as meta1_23 } from './1/23/meta';
import { meta as meta1_24 } from './1/24/meta';
import { meta as meta1_3 } from './1/3/meta';
import { meta as meta1_4 } from './1/4/meta';
import { meta as meta1_5 } from './1/5/meta';
import { meta as meta1_6 } from './1/6/meta';
import { meta as meta1_7 } from './1/7/meta';
import { meta as meta1_8 } from './1/8/meta';
import { meta as meta1_9 } from './1/9/meta';
import { meta as meta2_1 } from './2/1/meta';
import { meta as meta2_10 } from './2/10/meta';
import { meta as meta2_2 } from './2/2/meta';
import { meta as meta2_3 } from './2/3/meta';
import { meta as meta2_4 } from './2/4/meta';
import { meta as meta2_5 } from './2/5/meta';
import { meta as meta2_6 } from './2/6/meta';
import { meta as meta2_7 } from './2/7/meta';
import { meta as meta2_8 } from './2/8/meta';
import { meta as meta2_9 } from './2/9/meta';
import { meta as meta3_1 } from './3/1/meta';
import { meta as meta3_2a } from './3/2a/meta';
import { meta as meta3_2b } from './3/2b/meta';
import { meta as meta3_3 } from './3/3/meta';
import { meta as meta3_4 } from './3/4/meta';
import { meta as meta3_5 } from './3/5/meta';
import { meta as meta3_6 } from './3/6/meta';
import { meta as meta4_1 } from './4/1/meta';
import { meta as meta4_10 } from './4/10/meta';
import { meta as meta4_11 } from './4/11/meta';
import { meta as meta4_12 } from './4/12/meta';
import { meta as meta4_13 } from './4/13/meta';
import { meta as meta4_14 } from './4/14/meta';
import { meta as meta4_2 } from './4/2/meta';
import { meta as meta4_3 } from './4/3/meta';
import { meta as meta4_4 } from './4/4/meta';
import { meta as meta4_5 } from './4/5/meta';
import { meta as meta4_6 } from './4/6/meta';
import { meta as meta4_7 } from './4/7/meta';
import { meta as meta4_8 } from './4/8/meta';
import { meta as meta5_1 } from './5/1/meta';
import { meta as meta5_10 } from './5/10/meta';
import { meta as meta5_11 } from './5/11/meta';
import { meta as meta5_12 } from './5/12/meta';
import { meta as meta5_13 } from './5/13/meta';
import { meta as meta5_14 } from './5/14/meta';
import { meta as meta5_15 } from './5/15/meta';
import { meta as meta5_16 } from './5/16/meta';
import { meta as meta5_17 } from './5/17/meta';
import { meta as meta5_18 } from './5/18/meta';
import { meta as meta5_19 } from './5/19/meta';
import { meta as meta5_2 } from './5/2/meta';
import { meta as meta5_20 } from './5/20/meta';
import { meta as meta5_3 } from './5/3/meta';
import { meta as meta5_4 } from './5/4/meta';
import { meta as meta5_5 } from './5/5/meta';
import { meta as meta5_6 } from './5/6/meta';
import { meta as meta5_7 } from './5/7/meta';
import { meta as meta5_8 } from './5/8/meta';
import { meta as meta5_9 } from './5/9/meta';
import { meta as meta6_1 } from './6/1/meta';
import { meta as meta6_2 } from './6/2/meta';
import { meta as meta6_3 } from './6/3/meta';
import { meta as meta6_4 } from './6/4/meta';
import { meta as meta6_5 } from './6/5/meta';
import { meta as meta6_6 } from './6/6/meta';
import { meta as meta7_1 } from './7/1/meta';
import { meta as meta7_2 } from './7/2/meta';
import { meta as meta7_3 } from './7/3/meta';
import { meta as meta7_4 } from './7/4/meta';
import { meta as meta7_5 } from './7/5/meta';
import { meta as meta7_6 } from './7/6/meta';
import { meta as meta7_7 } from './7/7/meta';
import { meta as meta7_8 } from './7/8/meta';
import { meta as meta8_1 } from './8/1/meta';
import { meta as meta8_2 } from './8/2/meta';
import { meta as meta8_3 } from './8/3/meta';
import { meta as meta8_4 } from './8/4/meta';
import { meta as meta8_6 } from './8/6/meta';
import { meta as meta8_7 } from './8/7/meta';
import { meta as meta8_8 } from './8/8/meta';

/**
 * Every exercise's id and title, in book order, without its description,
 * solution or tests. This is all the exercise list needs, so importing it
 * doesn't pull the exercises themselves into the bundle: see load.ts for
 * those.
 */
export const EXERCISE_METAS: ExerciseMeta[] = [
  meta1_1,
  meta1_2,
  meta1_3,
  meta1_4,
  meta1_5,
  meta1_6,
  meta1_7,
  meta1_8,
  meta1_9,
  meta1_10,
  meta1_11,
  meta1_12,
  meta1_13a,
  meta1_13b,
  meta1_14,
  meta1_15,
  meta1_16,
  meta1_17,
  meta1_18,
  meta1_19,
  meta1_20,
  meta1_21,
  meta1_22,
  meta1_23,
  meta1_24,
  meta2_1,
  meta2_2,
  meta2_3,
  meta2_4,
  meta2_5,
  meta2_6,
  meta2_7,
  meta2_8,
  meta2_9,
  meta2_10,
  meta3_1,
  meta3_2a,
  meta3_2b,
  meta3_3,
  meta3_4,
  meta3_5,
  meta3_6,
  meta4_1,
  meta4_2,
  meta4_3,
  meta4_4,
  meta4_5,
  meta4_6,
  meta4_7,
  meta4_8,
  meta4_10,
  meta4_11,
  meta4_12,
  meta4_13,
  meta4_14,
  meta5_1,
  meta5_2,
  meta5_3,
  meta5_4,
  meta5_5,
  meta5_6,
  meta5_7,
  meta5_8,
  meta5_9,
  meta5_10,
  meta5_11,
  meta5_12,
  meta5_13,
  meta5_14,
  meta5_15,
  meta5_16,
  meta5_17,
  meta5_18,
  meta5_19,
  meta5_20,
  meta6_1,
  meta6_2,
  meta6_3,
  meta6_4,
  meta6_5,
  meta6_6,
  meta7_1,
  meta7_2,
  meta7_3,
  meta7_4,
  meta7_5,
  meta7_6,
  meta7_7,
  meta7_8,
  meta8_1,
  meta8_2,
  meta8_3,
  meta8_4,
  meta8_6,
  meta8_7,
  meta8_8,
];

export const CHAPTERS: Chapter[] = Array.from(
  EXERCISE_METAS.reduce((chapters, exercise) => {
    const exercises = chapters.get(exercise.chapter) ?? [];
    exercises.push(exercise);
    chapters.set(exercise.chapter, exercises);
    return chapters;
  }, new Map<number, ExerciseMeta[]>()),
  ([number, exercises]) => ({ number, exercises }),
).sort((a, b) => a.number - b.number);

export const EXERCISE_META_BY_ID: Record<string, ExerciseMeta> =
  Object.fromEntries(EXERCISE_METAS.map((exercise) => [exercise.id, exercise]));
