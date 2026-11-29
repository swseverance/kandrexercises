/**
 * Writes every exercise's test ids to worker/test-ids.json.
 *
 * The Worker needs to know which tests an exercise has, to tell whether a
 * user's code has run against all of them, but it can't load the exercises
 * themselves: they are thousands of lines of generated test data. Wrangler
 * runs this before bundling the Worker (the `build` command in
 * wrangler.jsonc), so the file is never committed and never out of date.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { EXERCISE_METAS } from '../src/exercises/chapters';
import { loadExercise } from '../src/exercises/load';

const lines = await Promise.all(
  EXERCISE_METAS.map(async ({ id }) => {
    const exercise = await loadExercise(id);
    const testIds = exercise!.tests.map((test) => test.id);

    return `  ${JSON.stringify(id)}: ${JSON.stringify(testIds)}`;
  }),
);

const OUTPUT = 'worker/test-ids.json';
// One exercise to a line, so a change to one shows as a one-line diff.
const json = `{\n${lines.join(',\n')}\n}\n`;

// Only when it has changed: wrangler dev watches the Worker's folder and
// runs this again on every write to it, which would otherwise never stop.
if (!existsSync(OUTPUT) || readFileSync(OUTPUT, 'utf8') !== json) {
  writeFileSync(OUTPUT, json);
}
