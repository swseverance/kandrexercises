#include <stdlib.h> /* malloc, atoi, NULL */
#include <string.h> /* strcmp, strtok */
#include <fcntl.h>  /* open, creat, O_RDONLY, O_WRONLY */
#include <unistd.h> /* read, write, lseek, close */

#define EOF (-1)
#define BUFSIZ 1024
#define OPEN_MAX 20 /* max #files open at once */

typedef struct _iobuf {
  int cnt;                     /* characters left */
  char *ptr;                   /* next character position */
  char *base;                  /* location of buffer */
  struct {                     /* mode of file access, as fields */
    unsigned int is_read : 1;  /* file open for reading */
    unsigned int is_write : 1; /* file open for writing */
    unsigned int is_unbuf : 1; /* file is unbuffered */
    unsigned int is_eof : 1;   /* EOF has occurred on this file */
    unsigned int is_err : 1;   /* error occurred on this file */
  } flag;
  int fd; /* file descriptor */
} FILE;

FILE _iob[OPEN_MAX] = {/* stdin, stdout, stderr */
                       {0, (char *)0, (char *)0, {1, 0, 0, 0, 0}, 0},
                       {0, (char *)0, (char *)0, {0, 1, 0, 0, 0}, 1},
                       {0, (char *)0, (char *)0, {0, 1, 1, 0, 0}, 2}};

#define stdin (&_iob[0])
#define stdout (&_iob[1])
#define stderr (&_iob[2])

int _fillbuf(FILE *);

#define feof(p) ((p)->flag.is_eof != 0)
#define ferror(p) ((p)->flag.is_err != 0)
#define fileno(p) ((p)->fd)

#define getc(p) (--(p)->cnt >= 0 ? (unsigned char)*(p)->ptr++ : _fillbuf(p))

#define PERMS 0666 /* RW for owner, group, others */

FILE *fopen(const char *name, const char *mode);

#define MAXLINE 200  /* longest command line, + 1 */
#define MAXFILES 100 /* most open commands */

int getline(char *s, int lim);
void put(char *s);

/* carry out the commands on the standard input: open a file, or read
   from one opened earlier */
int main(void) {
  FILE *files[MAXFILES], *fp;
  int nfiles = 0, c, n;
  char line[MAXLINE], *cmd, *a, *b, ch;

  while (getline(line, MAXLINE) > 0) {
    cmd = strtok(line, " \n");
    a = strtok(NULL, " \n");
    b = strtok(NULL, " \n");
    if (cmd == NULL || a == NULL)
      continue;
    if (strcmp(cmd, "open") == 0 && nfiles < MAXFILES) {
      fp = files[nfiles++] = fopen(a, b != NULL ? b : "");
      put(fp != NULL ? "ok\n" : "NULL\n");
    } else if (strcmp(cmd, "read") == 0 && b != NULL) {
      n = atoi(a);
      if (n < 0 || n >= nfiles || (fp = files[n]) == NULL)
        continue;
      for (n = atoi(b); n > 0 && (c = getc(fp)) != EOF; n--) {
        ch = c;
        write(1, &ch, 1);
      }
      if (feof(fp))
        put("<EOF>");
      put("\n");
    }
  }
  return 0;
}

/* getline: read a line from the standard input into s, return length */
int getline(char *s, int lim) {
  int c = EOF;
  char *start = s;

  while (--lim > 0 && (c = getc(stdin)) != EOF && c != '\n')
    *s++ = c;
  if (c == '\n')
    *s++ = c;
  *s = '\0';
  return s - start;
}

/* put: write the string s to the standard output */
void put(char *s) {
  write(1, s, strlen(s));
}

/* fopen: open file, return file ptr; flags as fields */
FILE *fopen(const char *name, const char *mode) {
  int fd;
  FILE *fp;

  if (*mode != 'r' && *mode != 'w' && *mode != 'a')
    return NULL;
  for (fp = _iob; fp < _iob + OPEN_MAX; fp++)
    if (!fp->flag.is_read && !fp->flag.is_write)
      break;                 /* found free slot */
  if (fp >= _iob + OPEN_MAX) /* no free slots */
    return NULL;

  if (*mode == 'w')
    fd = creat(name, PERMS);
  else if (*mode == 'a') {
    if ((fd = open(name, O_WRONLY, 0)) == -1)
      fd = creat(name, PERMS);
    lseek(fd, 0L, 2);
  } else
    fd = open(name, O_RDONLY, 0);
  if (fd == -1) /* couldn't access name */
    return NULL;
  fp->fd = fd;
  fp->cnt = 0;
  fp->base = NULL;
  fp->flag.is_read = (*mode == 'r');
  fp->flag.is_write = (*mode != 'r');
  fp->flag.is_unbuf = fp->flag.is_eof = fp->flag.is_err = 0;
  return fp;
}

/* _fillbuf: allocate and fill input buffer; flags as fields */
int _fillbuf(FILE *fp) {
  int bufsize;

  if (!fp->flag.is_read || fp->flag.is_eof || fp->flag.is_err)
    return EOF;
  bufsize = fp->flag.is_unbuf ? 1 : BUFSIZ;
  if (fp->base == NULL) /* no buffer yet */
    if ((fp->base = (char *)malloc(bufsize)) == NULL)
      return EOF; /* can't get buffer */
  fp->ptr = fp->base;
  fp->cnt = read(fp->fd, fp->ptr, bufsize);
  if (--fp->cnt < 0) {
    if (fp->cnt == -1)
      fp->flag.is_eof = 1;
    else
      fp->flag.is_err = 1;
    fp->cnt = 0;
    return EOF;
  }
  return (unsigned char)*fp->ptr++;
}
