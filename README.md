# Esper

Esper is a browser-based coding workspace with a 33-language catalog, a focused
editor, standard input, and program output beside the source. Rust keeps its
dedicated Rust Playground workflow for formatting, Clippy, tests, and assembly.

**Try Esper:** [esper.in](https://www.esper.in)

## Execution model

- JavaScript runs in a browser Web Worker. TypeScript is transpiled on demand
  with the TypeScript compiler, then runs in that worker. It checks syntax but
  does not type-check. Browser runs can use `readLine()` to consume standard
  input, one line per call.
- Python runs locally with Pyodide in a Web Worker. Its interpreter is copied
  from the npm package into `public/pyodide` during install. The first Python
  run downloads about 13 MB of runtime assets; browsers can cache them for later
  runs.
- The remaining catalog languages use OnlineCompiler's server API when a
  compiler ID is available. Set `ONLINECOMPILER_API_KEY` in the server
  environment to use its keyed plan. Without the key, Esper uses the provider's
  limited guest endpoint (20 runs/hour/address and a 5-second run limit).
  Keep the key server-side; never place it in Vite client variables.
- Lazy K, Pony, and Vim script use the existing Wandbox API because neither
  hosted compiler catalog offers those runtimes. JDoodle is an optional
  fallback if `JDOODLE_CLIENT_ID` and `JDOODLE_CLIENT_SECRET` are configured.
  These less common runners depend on their upstream toolchains being healthy.
  A language appearing in the catalog does not guarantee every program will
  compile or run: providers enforce time, memory, input, and toolchain limits.

## Editor support

The editor loads CodeMirror's language parser when a language is opened, so
syntax colors and bracket behavior follow that language's grammar. Languages
without a bundled parser use a small tokenizer for basic syntax coloring.
Autocomplete uses Esper's per-language function and snippet catalog; it offers
matching items as you type and supports Tab to move through snippet fields. It
is editor assistance, not a language server or a replacement for compiler
diagnostics. The standard-input panel opens when the source appears to read
console input, and end-of-input errors include a hint when input is empty.

Network access is disabled for all code runs in this release. Browser runs stay
in the worker; hosted compiler sandboxes have no outbound network access. Never
run code you do not trust or paste credentials into a shared compiler.

Sign-in is optional. To enable Google and X sign-in on a deployment, set
`VITE_AUTH_ENABLED=true`, configure the `GROK_AUTH_ISSUER`,
`GROK_AUTH_CLIENT_ID`, and `GROK_AUTH_CLIENT_SECRET` server variables, and
provide a persistent Postgres `DATABASE_URL`. Keep `BETTER_AUTH_SECRET` stable
between deployments. Without these deployment settings, the sign-in page shows
that authentication is unavailable instead of offering non-working buttons.

The animated editor line is a run activity cue, not compiler instrumentation:
hosted runners do not report which source line they are processing.

Language marks come from Devicon where available; languages without a mark use
text initials. The icon set is not an official endorsement by each language
project.

## Local development

Requirements: Node.js 22 or later and npm.

```sh
npm install
npm run dev
```

The dev server listens on port 8080. Run the checks and production build with:

```sh
npm run typecheck
npm run build
```

`npm run build` also runs the existing database migration step. Vercel builds
use the Nitro Vercel preset in `vite.config.ts`.
