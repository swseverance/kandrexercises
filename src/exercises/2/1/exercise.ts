import { ExerciseSource } from '../../../models/exercise';
import description from './description.md' with { type: 'text' };
import solution from './main.c' with { type: 'text' };
import { meta } from './meta';

export const exercise: ExerciseSource = {
  ...meta,
  summary:
    'Print the smallest and largest values of char, short, int, and long, signed and unsigned. K&R exercise 2-1, solved and tested in your browser.',
  description,
  solution,
  tests: [
    {
      // Programs are compiled for WebAssembly, where long is 32 bits. A new
      // id, since results are saved against it and the answer has changed.
      id: '1cdff57f',
      expectedStdout:
        'signed char -128 127\n' +
        'unsigned char 0 255\n' +
        'signed short -32768 32767\n' +
        'unsigned short 0 65535\n' +
        'signed int -2147483648 2147483647\n' +
        'unsigned int 0 4294967295\n' +
        'signed long -2147483648 2147483647\n' +
        'unsigned long 0 4294967295\n',
    },
  ],
};
