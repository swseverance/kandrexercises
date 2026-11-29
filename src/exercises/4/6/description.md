Add commands for handling variables. (It's easy to provide twenty-six variables with single-letter names.) Add a variable for the most recently printed value.

**Read the requirements carefully:**

- Each capital letter `A` to `Z` is a variable that starts at 0; typing the letter pushes its current value onto the stack.
- `=` pops a variable's value and the value below it, stores that value in the variable and pushes it back, so `3 A =` sets `A` to 3 and leaves 3 on the stack. If the token before `=` isn't a variable name, print `error: no variable name`.
- `v` pushes the most recently printed value, or 0 if nothing has been printed yet.

**This exercise extends the base calculator below; it does not build upon the solution to Exercise 4-5.**
