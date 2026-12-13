# Learning TypeScript + Playwright on this repo

A hands-on path through **TypeScript**, **Playwright Test**, the **Page Object Model**, the
**Playwright Test Agents** (planner / generator / healer), **sharding** and **blob reports**,
using this project's `e2e/` suite as the playground. Every concept points at a real file.

| Part | Topic | Files to open |
|---|---|---|
| 0 | Setup and the two run modes | `e2e/playwright.config.ts` |
| 1 | How TypeScript works | `e2e/tsconfig.json`, `e2e/utils/data.ts`, `e2e/api/*` |
| 2 | Playwright core concepts | `e2e/fixtures/index.ts`, `e2e/tests/*` |
| 3 | Page Object Model | `e2e/pages/**` |
| 4 | Agentic testing: planner, generator, healer | `e2e/.claude/agents/*`, `e2e/.mcp.json`, `e2e/tests/labs/*` |
| 5 | Sharding | `.github/workflows/e2e.yml`, `e2e/scripts/shard-demo.mjs` |
| 6 | Blob reports and merging | same |
| 7 | Cheat sheet and exercise roadmap | |

---

## 0. Setup and the two run modes

```bash
cp .env.example .env              # set JS_USER / JS_PASS (any values; the setup project creates the user)
docker compose up -d juice-shop   # just the app is enough for direct mode
cd e2e
npm ci
npx playwright install chromium
npx playwright test               # direct mode: browser -> http://localhost:3000
```

The suite now runs in two modes, chosen by one env var in `playwright.config.ts`:

| | **Direct mode** (`ZAP_PROXY` unset) | **DAST mode** (`ZAP_PROXY` set, by `dast_scan.py`) |
|---|---|---|
| Browser goes to | `http://localhost:3000` | ZAP → `http://juice-shop:3000` |
| Workers | parallel (`fullyParallel: true`) | 1 (clean recorded traffic) |
| Use it for | writing/debugging tests, agents, CI sharding | security scans |

`dast_scan.py` already passes `ZAP_PROXY` and `BASE_URL`, so scans behave exactly as before.

---

## 1. How TypeScript works

### 1.1 The one-sentence model
**TypeScript = JavaScript + a type system that only exists at compile time.**
The types are checked, then *erased*; what runs is plain JavaScript.

```
  your .ts file ──► type checker (tsc)  ──► errors in editor / `npm run typecheck`
        │
        └────────► transpiler (strip types) ──► .js ──► Node.js runs it
```

Two separate jobs, and Playwright splits them:

- **Running tests**: Playwright transpiles `.ts` on the fly (it strips types, it does **not** type-check).
  A test with a type error can still *run*.
- **Checking types**: `npm run typecheck` (`tsc --noEmit`) checks everything and emits nothing.
  CI runs it before the tests (`.github/workflows/e2e.yml`) so type errors fail the build.

This is why `tsconfig.json` has `"noEmit": true`: we never want `.js` files, only the checking.

> Gotcha seen in this repo: TypeScript 7 removed `baseUrl`, so path aliases are written as
> `"@pages/*": ["./pages/*"]` (relative, with `./`). Playwright reads the same `paths` at runtime.

### 1.2 `tsconfig.json`, line by line (the important ones)
- `"strict": true` turns on the checks that make TS worth it: no implicit `any`, `null`/`undefined`
  must be handled (`strictNullChecks`), and more.
- `"noUncheckedIndexedAccess": true` makes `arr[0]` typed as `T | undefined`. See
  `tests/basket.spec.ts`: `basket.Products[0]?.BasketItem` must be checked before use. This catches real bugs (empty basket).
- `"noImplicitOverride": true` means overriding a parent method needs the `override` keyword (`RegisterPage.open()`).
- `"paths"` gives aliases: `import { test } from '@fixtures'` instead of `'../../fixtures/index'`.

### 1.3 The TypeScript features this repo uses (open the file, find the line)

| Concept | Example | File |
|---|---|---|
| **Type annotation** | `email: string`, `(): Promise<void>` | everywhere |
| **Interface** (shape of an object) | `interface Address { name: string; ... }` | `utils/data.ts` |
| **Optional property** | `answer?: string` | `api/types.ts` |
| **Union type** | `text: string \| RegExp` | `pages/BasePage.ts` |
| **Generics** (a type parameter) | `interface Envelope<T> { data: T }`, `getData<T>(url)` | `api/types.ts`, `api/JuiceShopApi.ts` |
| **Intersection** | `Product & { BasketItem: BasketItem }` | `api/types.ts` |
| **Utility types** | `Partial<Address>`, `Record<keyof Address, string>` | `utils/data.ts`, `pages/checkout/AddressPage.ts` |
| **`keyof`** | `keyof Address` = `'name' \| 'country' \| ...` | `AddressPage.ts` |
| **`import type`** | `import type { Page } from '@playwright/test'` (erased entirely) | `pages/components/NavBar.ts` |
| **Classes**: `abstract`, `protected`, `readonly`, `private` | `abstract class BasePage { protected abstract readonly path }` | `pages/BasePage.ts` |
| **Parameter properties** | `constructor(protected readonly page: Page) {}` declares *and* assigns `this.page` | `pages/BasePage.ts` |
| **`async`/`await`, `Promise<T>`** | every Playwright action returns a Promise | everywhere |
| **Destructuring** | `async ({ page, loginPage }) => ...`, `({ email, password }: Credentials)` | tests, `api/JuiceShopApi.ts` |
| **Spread** | `{ ...defaults, ...overrides }` | `utils/data.ts` |
| **Non-null assertion `!`** (a *promise* to the compiler) | `baseURL!` | `fixtures/index.ts` |
| **Type assertion `as`** (also a promise, not a check) | `(await res.json()) as LoginResponse` | `api/JuiceShopApi.ts` |

**`!` and `as` don't check anything at runtime.** They tell the compiler "trust me". The old
`process.env.JS_USER!` would happily pass `undefined` along if `.env` was missing. `requireEnv()` in
`utils/data.ts` replaces that lie with a real runtime check. Rule of thumb: every `!`/`as` is a place a bug can hide.

### 1.4 Why `await` is everywhere
The browser runs in another process. Every action (`click`, `fill`, `goto`) is a message sent to it,
which completes later. That is a `Promise`. `await` pauses *your* function until it settles.
**A forgotten `await` is the #1 Playwright bug**: the test races ahead, and you get flaky failures.
The `@typescript-eslint/no-floating-promises` lint rule catches it (a good exercise to add, see 7.2).

### 1.5 Exercises (TypeScript)
1. In `tests/basket.spec.ts`, delete the `?` in `Products[0]?.BasketItem` and run `npm run typecheck`. Read the error.
2. Add a field `email?: string` to `Address`. Typecheck: `AddressPage.placeholders` now fails,
   because `Record<keyof Address, string>` demands an entry for every key. Types as a checklist.
3. Make `buildCard` accept only valid months: `expiryMonth: '01' | '02' | ... | '12'` (a literal union type).
4. Write `async function retry<T>(fn: () => Promise<T>, times = 3): Promise<T>`, a generic helper.

---

## 2. Playwright core concepts

### 2.1 The object model
```
Browser  (one Chromium process per worker)
 └─ BrowserContext  (an isolated incognito profile: cookies, storage; one per test)
     └─ Page        (a tab)
         └─ Locator (a *recipe* for finding elements, re-evaluated on every use)
```
Every test gets a **fresh context**, so tests can't leak cookies into each other. That is what makes `fullyParallel` safe.

### 2.2 Locators and auto-waiting
`page.locator('#email')` does **nothing** until you act on it. Then Playwright waits until the element is
attached, visible, stable, enabled and receiving events, and only then clicks. No `sleep` needed.

Locator priority (most to least resilient): `getByRole` › `getByLabel` › `getByPlaceholder` › `getByText` › `getByTestId` › CSS.
`getByRole` uses the accessibility tree, which is how users (and screen readers) see the page, so it survives refactors of CSS/markup.

### 2.3 Web-first assertions
`await expect(locator).toBeVisible()` **retries** until true or `expect.timeout` (10 s here).
`expect(await locator.isVisible()).toBe(true)` checks **once** and is flaky. Always prefer the first form.

`expect(...).toPass()` retries a whole block, used in `RegisterPage.register()` for a flaky Angular select.

### 2.4 Fixtures (dependency injection)
Open `fixtures/index.ts`. A test declares what it needs in its arguments:
```ts
test('login', async ({ loginPage, user }) => { ... })
```
Playwright then creates `loginPage` (which needs `page`, which needs `context`, which needs `browser`),
runs the test, and tears everything down. Fixtures are **lazy** (only what's requested is built) and **composable**.
- **Test-scoped** (default): built per test. `loginPage`, `api`, `loggedInPage`.
- **Worker-scoped**: built once per worker process. `user`.
- **Overriding a built-in**: `context` is overridden to pre-set the banner cookies for every test.

### 2.5 Projects and dependencies
`playwright.config.ts` has two projects: `setup` runs `auth.setup.ts` (creates the scan user), and
`chromium` declares `dependencies: ['setup']`, so it always runs first, even with `--grep @catalog`.
That replaced the manual `scripts/register_user.py` step for direct mode.

### 2.6 Tags, grep, steps, annotations
- `{ tag: '@basket' }` on a `describe`. `--grep @basket` selects it. This is how `dast_scan.py` picks modules.
- `test.step('payment', ...)` in `basket.spec.ts` groups actions in the report and trace, so a failure says *which stage* broke.
- `test.skip(condition, reason)` at file level (`smoke.spec.ts`) skips before any fixture (no browser launched).

### 2.7 Debugging tools
```bash
npx playwright test --ui                 # UI mode: watch, time-travel through each action
npx playwright test --headed --debug     # Inspector, step through
npx playwright show-trace test-results/<test>/trace.zip   # trace of a failure (DOM snapshots, network, console)
npx playwright codegen http://localhost:3000             # record actions -> code
```

### 2.8 Exercises (Playwright)
1. Add a test to `catalog.spec.ts`: search for "xyz-nothing" and assert "No results found" is shown.
2. Make `loggedInPage` faster with **storageState**: log in once in `auth.setup.ts`, save
   `page.context().storageState({ path: '.auth/user.json' })`, and set `use: { storageState }` on the
   `chromium` project. (Trade-off for DAST: then the login request is no longer in every scan. Why might that matter?)
3. Use `page.route('**/api/Products*', ...)` to mock an empty product list and assert the UI handles it.

---

## 3. Page Object Model (POM)

### 3.1 Why
Without POM, the selector `#loginButton` was written in 4 places. When the app changes, you fix 4 tests.
With POM it lives in `LoginPage` once. Tests read as intent: `await loginPage.login(email, pw)`.

### 3.2 Structure in this repo
```
e2e/
├─ pages/
│  ├─ BasePage.ts               abstract: path + open() + toast helpers
│  ├─ LoginPage.ts  RegisterPage.ts  SearchPage.ts  BasketPage.ts ...
│  ├─ checkout/                 one class per checkout step
│  └─ components/               reusable pieces: NavBar, ProductDialog
├─ api/JuiceShopApi.ts          the API "page object": typed client for the REST endpoints
├─ fixtures/index.ts            injects all of the above into tests
├─ utils/data.ts                types + test-data factories (buildAddress, buildCard)
└─ tests/*.spec.ts              only intent + assertions
```

### 3.3 Design rules used here (and the trade-offs)
- **Locators are `readonly` fields**: tests may assert on them (`expect(loginPage.error).toBeVisible()`).
- **Methods are user actions** (`login`, `addAddress`, `checkout`), not single clicks.
- **Composition over inheritance for shared UI**: `SearchPage` *has* a `NavBar`; it is not a `NavBar`.
- **Scoped components**: `ProductDialog` takes the dialog's root locator, so `root.getByRole(...)` can't match something outside the dialog.
- **Fluent returns**: `searchPage.openProduct()` returns a `ProductDialog`, so the next object is handed to you.
- **Assertions in page objects?** Purists say never. Pragmatically, *synchronisation* assertions (wait until the form
  is ready, like `ComplaintPage` waiting for the customer field) belong in the page object; *the test's verdict* belongs in the test.
- **Page objects via fixtures**, not `new LoginPage(page)` in every test: less boilerplate, typed, lazy.
- **Test data via factories with overrides**: `buildAddress({ city: 'Pune' })`.

### 3.4 Exercises (POM)
1. Create `pages/OrderHistoryPage.ts` and a fixture for it, then write the test from `specs/order-history.plan.md` §1.1.
2. `checkout` is 4 objects. Write a `CheckoutFlow` class with one `completeWith(address, card)` method and use it in `basket.spec.ts`. Which is more readable? Which gives better failure messages?
3. Move `SearchPage.nav` into `BasePage` so every page has a nav bar. Is that a good idea for `LoginPage`?

---

## 4. Agentic testing: Playwright Test Agents

### 4.1 What they are
Since v1.56, Playwright ships three **agent definitions** plus an **MCP server** that gives an LLM real browser and test-runner tools:

| Agent | Input | Does | Output |
|---|---|---|---|
| 🎭 **planner** | a goal + the seed test | explores the live app in a browser | a Markdown test plan in `specs/` |
| 🎭 **generator** | a plan from `specs/` | performs each step live, records verified locators | `.spec.ts` files |
| 🎭 **healer** | failing tests | runs and debugs them, snapshots the page, inspects network/console | edits the test until it passes (or marks it skipped with a reason) |

The pieces in this repo (created by `npx playwright init-agents --loop=claude`):
```
e2e/
├─ .claude/agents/playwright-test-{planner,generator,healer}.md   Claude Code subagent definitions
├─ .mcp.json             starts `npx playwright run-test-mcp-server` (tools: test_run, test_debug, browser_snapshot, ...)
├─ tests/seed.spec.ts    the starting state the agents use (our fixtures + logged-in user)
├─ specs/                plans live here
└─ CLAUDE.md             project conventions the agents should follow (POM, @fixtures, tags)
```

How it works: Claude Code reads the agent `.md` (system prompt + allowed tools), the agent calls MCP tools,
and the MCP server drives a *real* browser through *your* `playwright.config.ts` (same baseURL, fixtures, projects).
The agent sees the page as an **accessibility snapshot** (roles + names), which is why it tends to write `getByRole` locators.

> Re-running `init-agents` (do it after upgrading Playwright: the agents evolve with it) overwrites the agent
> files and `.mcp.json`. Re-apply the "Project conventions" footer and the `"env": {"LAB": "1"}` in `.mcp.json`.

### 4.2 Start
```bash
docker compose up -d juice-shop
cd e2e
claude                     # Claude Code, started IN e2e/ so it finds .claude/agents and .mcp.json
```
Approve the `playwright-test` MCP server when asked. `/agents` lists the three agents, `/mcp` shows the server.

### 4.3 Lab A: healer (start here)
`tests/labs/healer-lab.spec.ts` has 3 tests, each broken a different way: a stale locator, wrong expected
text, and a wrong URL. They're tagged `@lab` and hidden from normal runs. `.mcp.json` sets `LAB=1` so the agent can see them.

```bash
npm run test:lab           # see them fail yourself first (and read the errors!)
```
In Claude Code:
> Use the playwright-test-healer agent to fix the failing tests in tests/labs/healer-lab.spec.ts

Watch it: `test_run` → `test_debug` (pauses at the failure) → `browser_snapshot` → edit → re-run.
**Then review the diff critically.** Questions to ask:
- Did it fix the *test* when the *app* was actually wrong? (Here the tests are wrong, but in real life a healer can "heal away" a real bug. Never auto-merge healer output.)
- Did it use `getByRole` or brittle CSS? Did it add `waitForTimeout`? (It shouldn't.)
- Did it put the fix in the test or in a page object? (Our lab test has no page object. Ask it to refactor onto `SearchPage`/`LoginPage`.)

Reset: `git checkout tests/labs/healer-lab.spec.ts`.

**Lab A2, a realistic break:** change `#loginButton` to `#loginBtn` in `pages/LoginPage.ts` (simulating an app change), run
`npx playwright test`, see 7 tests fail from one cause, and ask the healer to fix it. A good fix touches only `LoginPage.ts`. That's the POM payoff.

### 4.4 Lab B: generator
> Use the playwright-test-generator agent to generate the tests in specs/order-history.plan.md

It runs the seed, performs each step in the browser, then writes `tests/generated/*.spec.ts`. Then:
1. `npx playwright test tests/generated` passes?
2. Refactor: ask Claude to "move the locators from tests/generated into page objects following CLAUDE.md".
   Generated code is a *first draft*; the POM is what keeps it maintainable.

### 4.5 Lab C: planner (lower priority)
> Use the playwright-test-planner agent to create a test plan for the Juice Shop "Your Basket" page: quantity changes, removal, empty basket, and checkout entry. Save it to specs/basket.plan.md

Compare its plan to `specs/order-history.plan.md`. Then feed it to the generator (Lab B). Planner → generator → healer is the full loop.

### 4.6 Agents in a DAST project: the angle that matters here
More tests = more of the app exercised through ZAP = better scan coverage. The planner is good at finding
pages and forms you didn't test (and therefore didn't scan). Generated tests must get a module tag (`@basket`...)
so `dast_scan.py` can select them.

---

## 5. Sharding

(Sometimes misheard as "shading".) **Sharding splits one test run across several machines.**

```bash
npx playwright test --shard=1/4    # this machine runs the 1st quarter of the tests
npx playwright test --shard=2/4    # another machine runs the 2nd quarter ...
```

- **Workers** = parallelism *inside* one machine (processes). **Shards** = parallelism *across* machines. They multiply: 4 shards × 2 workers = 8 tests at once.
- **Granularity**: with `fullyParallel: true`, Playwright splits by *test*. Without it, by *file*, so one huge file
  makes one shard slow. That's one reason the specs here are split per module.
- **Dependencies run in every shard**: the merged report showed `setup` 3 times for 3 shards. Keep setup projects cheap.
- **Test independence is mandatory**: a shard can't rely on data another shard created. Here each shard gets its own Juice Shop
  service container, and tests use `uniqueEmail()`.
- **DAST caveat**: in DAST mode each shard would need its *own* ZAP and its own scan report, then you merge alerts.
  Possible, but the workflow here shards only the functional (direct-mode) run.

See `.github/workflows/e2e.yml`: a `matrix` of `shardIndex: [1,2,3,4]` runs 4 jobs in parallel.

---

## 6. Blob reports and merging

The problem: 4 shards each produce their own HTML report. Nobody wants 4 reports.

The **blob reporter** writes a raw, mergeable `.zip` (all results, traces, screenshots, attachments).
`merge-reports` combines N blobs into any reporter's output: html, json, junit, list...

```
shard 1 ──► blob-report-1.zip ┐
shard 2 ──► blob-report-2.zip ├─► npx playwright merge-reports --reporter html ./all-blob-reports ──► one HTML report
shard 3 ──► blob-report-3.zip │
shard 4 ──► blob-report-4.zip ┘
```

In this repo:
- `playwright.config.ts`: `CI` set → `['blob'], ['github'], ['list']`; local → `list` + `html`.
- CI: each shard uploads `blob-report/` as an artifact; the `merge-reports` job downloads all of them (`merge-multiple: true`), merges, and uploads the HTML report.
- Locally: `npm run shard:demo` runs 3 shards sequentially and merges them.

> **Gotcha (found while building this):** the blob reporter **wipes `blob-report/` on every run**, so running shards one after
> another on one machine leaves only the last one. CI doesn't hit this (each shard is a separate machine).
> Locally, `PLAYWRIGHT_BLOB_OUTPUT_FILE=all-blob-reports/report-N.zip` writes a named file without wiping. See `scripts/shard-demo.mjs`.

Other uses of blobs: merge runs from different OSes or browsers, or keep the raw blob as a build artifact and render it later.

---

## 7. Cheat sheet and roadmap

### 7.1 Commands (run in `e2e/`)
| What | Command |
|---|---|
| All tests (direct mode) | `npx playwright test` |
| One module | `npx playwright test --grep @basket` |
| One file / line | `npx playwright test tests/basket.spec.ts:21` |
| UI mode | `npm run test:ui` |
| Headed | `npm run test:headed` |
| Type check | `npm run typecheck` |
| Last HTML report | `npm run report` |
| Shard demo + merge | `npm run shard:demo` |
| Healer lab | `npm run test:lab` |
| List tests without running | `npx playwright test --list` |
| DAST scan (repo root) | `python dast_scan.py --profile profiles/quick.yaml --context contexts/juiceshop.yaml` |

### 7.2 Suggested order of practice
1. Read §1, do the TS exercises, run `npm run typecheck` after each.
2. Run `npm run test:ui` and step through `checkout` in the timeline; open a trace.
3. Healer Lab A, then A2 (the POM payoff).
4. POM exercise 3.4.1 (OrderHistoryPage) by hand, then generator Lab B on the same plan. Compare yours with the agent's.
5. storageState exercise (2.8.2).
6. Add ESLint with `typescript-eslint` + `eslint-plugin-playwright` (`no-floating-promises`, `playwright/no-wait-for-timeout`).
7. Push a branch and watch the sharded workflow; download the merged report artifact.
8. Planner Lab C → generator → run the new tests through ZAP with `dast_scan.py` and compare alert counts.
