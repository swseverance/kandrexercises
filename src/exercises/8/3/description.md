Design and write `_flushbuf`, `fflush`, and `fclose`.

`fflush(NULL)` flushes every file open for output. `fclose` flushes a file open for output, frees its buffer and its place among the open files, and returns 0, or `EOF` for a file that isn't open.

Use them in a program whose input lines, read with `getchar`, are commands. It prints with `putchar`, except where it says otherwise:

- `open name mode` calls `fopen(name, mode)` and prints `ok`, or `NULL` if it returned `NULL`, on a line of its own. The files opened are numbered from 0 in the order of the `open` commands, counting the ones that failed.
- `read i n` reads up to `n` characters from file `i` with `getc`, stopping early if it returns `EOF`, and prints them; then prints `<EOF>` if `feof` is true of the file; then a newline.
- `write i text` writes the rest of the line after the one blank that follows `i`, and a newline, to file `i` with `putc`.
- `flush i` calls `fflush` on file `i`, and `flush` alone calls `fflush(NULL)`.
- `close i` calls `fclose` on file `i` and prints `ok` if it returned 0, or `EOF`, on a line of its own.
- `mark` writes the line `[mark]` straight to the standard output with `write(1, ...)`, not `putchar`.

At the end of the input, call `fflush(stdout)`.

There are at most 100 `open` commands. A command never names a file that failed to open, nor one that has been closed, except to close it a second time straight away.
