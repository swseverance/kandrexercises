import { TestFile } from '../../models/exercise';

/**
 * What the command-driven programs of exercises 8-2 and 8-3 print: a model
 * of the book's standard I/O library, with its 1024-character buffers and
 * its 20 files open at once, three of them taken before the program starts.
 */

const BUFSIZ = 1024;
const OPEN_MAX = 20;

type Stream = {
  name: string;
  reads: boolean;
  open: boolean;
  /** Where the file descriptor is in the file. */
  offset: number;
  /** Read from the file, not yet handed out. */
  input: string;
  eof: boolean;
  /** Written with putc, not yet in the file. */
  output: string;
};

/**
 * When a full output buffer is written out. The exercise leaves it to the
 * design: as soon as the buffer fills, or when the next character arrives
 * and finds it full. Tests mustn't tell the two apart.
 */
type Policy = 'whenFull' | 'whenNextArrives';

function run(
  commands: string[],
  files: TestFile[],
  bufferedStdout: boolean,
  policy: Policy,
): string {
  const contents = new Map(files.map((file) => [file.name, file.content]));
  const streams: (Stream | null)[] = [];
  let slots = 3; // stdin, stdout, stderr
  let printed = '';
  let pending = ''; // in stdout's buffer

  const store = (stream: Stream, text: string) => {
    const content = contents.get(stream.name) ?? '';
    contents.set(
      stream.name,
      content.slice(0, stream.offset).padEnd(stream.offset, '\0') +
        text +
        content.slice(stream.offset + text.length),
    );
    stream.offset += text.length;
  };

  /** One character through a buffer; `sink` takes the buffer when it goes. */
  const buffered = (
    buffer: string,
    c: string,
    sink: (text: string) => void,
  ): string => {
    if (policy === 'whenNextArrives' && buffer.length === BUFSIZ) {
      sink(buffer);
      buffer = '';
    }
    buffer += c;
    if (policy === 'whenFull' && buffer.length === BUFSIZ) {
      sink(buffer);
      buffer = '';
    }
    return buffer;
  };

  const print = (text: string) => {
    if (!bufferedStdout) {
      printed += text;
      return;
    }
    for (const c of text) {
      pending = buffered(pending, c, (full) => (printed += full));
    }
  };

  const flush = (stream: Stream) => {
    if (stream.open && !stream.reads && stream.output) {
      store(stream, stream.output);
      stream.output = '';
    }
  };

  const flushStdout = () => {
    printed += pending;
    pending = '';
  };

  for (const command of commands) {
    const [verb, a, b] = command.split(' ');
    const stream = a === undefined ? null : (streams[Number(a)] ?? null);

    if (verb === 'open') {
      const mode = (b ?? '')[0];
      const possible =
        slots < OPEN_MAX &&
        (mode === 'w' || mode === 'a' || (mode === 'r' && contents.has(a)));

      if (!possible) {
        streams.push(null);
        print('NULL\n');
        continue;
      }
      if (mode === 'w' || !contents.has(a)) {
        contents.set(a, '');
      }
      slots++;
      streams.push({
        name: a,
        reads: mode === 'r',
        open: true,
        offset: mode === 'a' ? contents.get(a)!.length : 0,
        input: '',
        eof: false,
        output: '',
      });
      print('ok\n');
    } else if (verb === 'read') {
      let text = '';

      if (stream?.open && stream.reads) {
        for (let n = Number(b); n > 0; n--) {
          if (!stream.input) {
            if (stream.eof) break;
            stream.input = (contents.get(stream.name) ?? '').slice(
              stream.offset,
              stream.offset + BUFSIZ,
            );
            stream.offset += stream.input.length;
            if (!stream.input) {
              stream.eof = true;
              break;
            }
          }
          text += stream.input[0];
          stream.input = stream.input.slice(1);
        }
      }
      print(`${text}${stream?.eof ? '<EOF>' : ''}\n`);
    } else if (verb === 'write') {
      if (stream?.open && !stream.reads) {
        const text = command.split(' ').slice(2).join(' ') + '\n';

        for (const c of text) {
          stream.output = buffered(stream.output, c, (full) =>
            store(stream, full),
          );
        }
      }
    } else if (verb === 'flush') {
      if (stream) {
        flush(stream);
      } else if (a === undefined) {
        streams.forEach((each) => each && flush(each));
        flushStdout();
      }
    } else if (verb === 'close') {
      if (stream?.open) {
        flush(stream);
        stream.open = false;
        slots--;
        print('ok\n');
      } else {
        print('EOF\n');
      }
    } else if (verb === 'mark') {
      printed += '[mark]\n';
    }
  }

  flushStdout();
  return printed;
}

/**
 * A test from commands and the files there are to start with. It throws if
 * the output would depend on something the exercise leaves open.
 */
export function stdioTest(
  commands: string[],
  files: TestFile[] = [],
  bufferedStdout = false,
) {
  const expectedStdout = run(commands, files, bufferedStdout, 'whenFull');

  if (
    expectedStdout !== run(commands, files, bufferedStdout, 'whenNextArrives')
  ) {
    throw new Error(
      `These commands' output depends on when a full buffer is written:\n${commands.join('\n').slice(0, 300)}`,
    );
  }

  return {
    stdin: commands.map((command) => `${command}\n`).join(''),
    ...(files.length > 0 ? { files } : {}),
    expectedStdout,
  };
}
