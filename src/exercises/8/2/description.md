Rewrite `fopen` and `_fillbuf` with fields instead of explicit bit operations. Compare code size and execution speed.

Use them in a program whose input lines, read with `getc(stdin)`, are commands, and which writes everything with `write`:

- `open name mode` calls `fopen(name, mode)` and writes `ok`, or `NULL` if it returned `NULL`, on a line of its own. The files opened are numbered from 0 in the order of the `open` commands, counting the ones that failed, and are never closed.
- `read i n` reads up to `n` characters from file `i` with `getc`, stopping early if it returns `EOF`, and writes them; then writes `<EOF>` if `feof` is true of the file; then a newline.

No line is longer than 100 characters, and there are at most 100 `open` commands. A `read` is never of a file that failed to open.
