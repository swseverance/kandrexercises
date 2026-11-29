# kandrexercises

The source of [kandrexercises.com](https://kandrexercises.com): the exercises from Kernighan and Ritchie's _The C Programming Language_, each with a description, a reference solution and a test suite. You write C in the page, and it is compiled and run against the tests in your browser.

## How it works

- **The site is static.** Angular prerenders every page at build time, and Cloudflare serves the files. There is no server rendering at request time.
- **C is compiled in the browser.** The compiler is clang built for WebAssembly, run by [Wasmer](https://wasmer.io). It is about 110 MB, downloaded on first use and cached. Nothing a visitor writes is compiled on a server.
- **A Cloudflare Worker handles `/api/*`**: Google sign-in (Better Auth), and saving submissions, progress and per-exercise stats to D1. The site works signed out; signing in keeps your history.
- **The reference solutions are tested on the same toolchain.** `src/exercises/toolchain.ts` holds the compiler flags, limits and startup code, and both the browser and the Node test suite take everything from it, so a solution that passes here passes on the site.

## Layout

| Path             | What's there                                                                 |
| ---------------- | ---------------------------------------------------------------------------- |
| `src/app/`       | The Angular app: pages, components, the exercise runner and the editor       |
| `src/exercises/` | The exercises, by chapter and number, plus the toolchain they compile with   |
| `src/models/`    | Types shared by the app, the Worker and the scripts                          |
| `src/shared/`    | Logic shared the same way: judging a submission, output diffs, the SEO files |
| `worker/`        | The Worker: auth, submissions, progress, stats                               |
| `migrations/`    | D1 schema migrations                                                         |
| `scripts/`       | Build and test scripts, run through the npm scripts below                    |
| `public/`        | Static files, including `_redirects` and `_headers`                          |

An exercise is a directory such as `src/exercises/5/11/`:

- `meta.ts`: its id and title
- `description.md`: the exercise text
- `main.c`: the reference solution
- `exercise.ts`: puts those together with the tests. A test is a stdin, arguments and files to run the program with, and the stdout it should produce.

## Running it locally

```bash
npm install
cp .dev.vars.example .dev.vars   # then fill it in; see the comments in the file
npm run db:migrate:local
npm start                        # the site, on http://localhost:4200
npm run start:api                # the Worker, on http://localhost:8787
```

`ng serve` proxies `/api` to the Worker, so use port 4200 for everything. Sign-in is off until `.dev.vars` has a Google OAuth client's id and secret; the rest works without them.

## Tests

```bash
npm test                         # unit tests (Vitest)
npm run test:exercises           # every reference solution against its tests
npm run test:exercises -- 1-9 2-1  # only these exercises
npm run test:all                 # both, once
```

The first run of `test:exercises` downloads the compiler into `node_modules/.cache/wasmer`.

`npm run probe -- <id>` measures how well an exercise's tests catch wrong solutions: it mutates the reference solution and reports the mutants that still pass. The options are described at the top of `scripts/probe.ts`.

## Other scripts

| Script                      | What it does                                                            |
| --------------------------- | ----------------------------------------------------------------------- |
| `npm run build`             | Builds the site, then writes `robots.txt`, `sitemap.xml` and the 404    |
| `npm run format`            | Prettier over the repository (C is formatted by clang-format on commit) |
| `npm run typecheck:worker`  | Generates the Worker's types and type-checks it                         |
| `npm run auth:migration`    | Generates the migration for Better Auth's tables                        |
| `npm run db:migrate:remote` | Applies migrations to the production database                           |

## Deploying

```bash
npm run deploy
```

This runs all the tests, builds, and deploys the Worker and the static files with Wrangler to kandrexercises.com. Migrations aren't part of it: run `npm run db:migrate:remote` first when there are new ones. The Worker's secrets (`BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`) are set with `wrangler secret put`.
