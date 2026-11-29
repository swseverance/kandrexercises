Write a program to determine the ranges of `char`, `short`, `int`, and `long` variables, both `signed` and `unsigned`, by printing appropriate values from standard headers and by direct computation. Harder if you compute them: determine the ranges of the various floating-point types.

Print a line for each of `signed char`, `unsigned char`, `signed short`, `unsigned short`, `signed int`, `unsigned int`, `signed long` and `unsigned long`, in that order: the type, its minimum, and its maximum, separated by spaces, e.g. `signed char -128 127`.

Your program is compiled for WebAssembly, where `long` is 32 bits, the same size as `int`. On most desktop systems it is 64 bits, so the ranges you see here for `long` may be smaller than the ones your own machine gives.
