# e2e suite conventions (read by Claude Code and the Playwright test agents)

- Start Claude Code from this `e2e/` folder: the agents (`.claude/agents/`) and the MCP server (`.mcp.json`) live here.
- Run in **direct mode** (no `ZAP_PROXY`) against http://localhost:3000. DAST mode is only for `dast_scan.py`.
- Import `test`/`expect` from `@fixtures`, never from `@playwright/test` (except `*.setup.ts`).
- Use page objects from `pages/` (requested as fixtures: `loginPage`, `searchPage`, `basketPage`, `checkout`, ...).
  If a page object is missing a locator or action, add it to the page object, don't inline it in the test.
- Arrange through the API (`api` fixture) when the UI is not what's being tested.
- Locator priority: getByRole > getByLabel > getByPlaceholder > getByText > getByTestId > CSS id > other CSS.
- No `waitForTimeout`; rely on web-first assertions (`await expect(locator).toBeVisible()`).
- Every new spec gets a module tag (`@account`, `@catalog`, `@basket`, `@feedback`) so ZAP scans can select it.
- Generated tests go in `tests/generated/`; then refactor them onto page objects.
- After changes: `npm run typecheck` and `npx playwright test`.
