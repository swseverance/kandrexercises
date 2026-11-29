---
name: kr-review
description: Review one K&R exercise's reference solution and tests - find wrong solutions the tests let through, close the gaps with small pointed tests and a JavaScript model that generates stress tests, and check the solution itself. Use when the user runs /kr-review with an exercise id such as 5-11, or asks to review, audit or harden an exercise's tests or solution.
argument-hint: <exercise id, e.g. 5-11> [notes]
---

# Review an exercise

Arguments: `$ARGUMENTS`

The first word is the exercise id (e.g. `5-11`, `1-13a`); anything after it is notes from the user. If there's no id, ask for one.

The exercise is in `src/exercises/<chapter>/<number>/`: `description.md`, `main.c` (the reference solution), sometimes `later.c` (a second solution using something the book introduces later), `meta.ts` (id and title) and `exercise.ts` (summary and tests).

## What counts as a gap

A test suite exists to fail wrong solutions. A gap is not "an input nobody tried"; it is **a wrong solution that passes every test**. Each test added should catch a wrong solution nothing caught before.

The judge is the site: code is compiled by clang for WebAssembly and run under Wasmer, with the flags and limits in `src/exercises/toolchain.ts`, and output is compared exactly (`outputMatches` in `src/shared/output-diff.ts`). Two things follow from that platform:

- There is **no sanitizer**. A program that reads or writes outside an array usually carries on, and may print the right answer. A wrong solution whose only fault is a memory error can't be caught unless the error changes the output.
- It is **32-bit**: `long`, `size_t` and pointers are 4 bytes.

## 1. Read everything

`description.md`, `main.c`, `later.c` if there is one, `exercise.ts`, and the user's notes. List every rule the description states and each rule's boundaries (zero, one and many; just below, at and just above each threshold; the end of the input arriving in every state). Note anything the description doesn't decide: a test must not pick a side on those.

## 2. Run the probe

```bash
npm run probe -- <id>
```

It checks the reference solutions on the site's compiler, runs them under this machine's sanitizers (the only place a memory error in a reference solution shows up), then makes about 120 mutants of `main.c` - a comparison flipped, a boundary moved by one, a statement dropped - and lists the ones that still pass every test. Lines marked `!!` need a decision.

For each survivor, decide which it is:

- **No different in behaviour** (a bigger buffer, an unused table entry): ignore it.
- **Different only where the description says nothing**, or only through a memory error: note it; no test can or should catch it.
- **A real gap**: find the smallest input that tells the mutant from the reference, and add it as a test.

Hand-written wrong solutions go in a scratch directory, one `.c` file each (`ok-*.c` for ones believed correct), and are tried with `--variants <dir>`. Candidate inputs go in a JSON array of `{ name?, stdin?, args?, files?, program?, expected? }`, tried with `--candidates <file>`: the probe reports the smallest set that catches the survivors.

## 3. Add a model and generated tests

Where the exercise allows it, write a small TypeScript model of what the program should print, in `exercise.ts` (or in a shared file beside the chapter's exercises, as `5/sort-model.ts` and `6/c-words.ts` are), and build a few random tests from it with `random(seed)` from `src/exercises/utils.ts`. The suite then checks `main.c` against the model, which catches mistakes in either.

- Prefer **small, dense tests** to large repetitive ones: a handful of short lines over two or three characters reaches more cases than a thousand lines of the same shape, and a failure in one is readable.
- Give each generated test its own seed.
- Keep away from input whose answer isn't decided: ties in a sort that isn't stable, values exactly halfway between two roundings, behaviour the description leaves open.
- Work out a hand-written test's expected output from the description, not by copying what `main.c` prints.

Give each new test an id from `openssl rand -hex 4`, and a one-line comment saying what it checks.

## 4. Review the solution

Read `main.c` as a critical C programmer would. Fix what is wrong; improve the algorithm or cut wasted work only when the output stays the same for every allowed input, and it stays a solution a reader at that point in the book can follow. Most are already right: say so and leave them.

## 5. Verify

```bash
npm run test:exercises -- <id>   # the solutions pass, on the site's compiler
npm run probe -- <id>            # what still survives, and why
npm test                         # test ids and metadata
npx prettier --write src/exercises/<chapter>/<number>
```

## 6. Report

Lead with the result: how many wrong variants passed before, and how many pass now. Then each test added and the mistake it catches, any change to the solution or description, and the survivors that no test can catch and why. Keep it short; the diff shows the rest. Don't commit.
