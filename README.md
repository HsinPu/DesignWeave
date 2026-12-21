# DesignWeave

**English** · [繁體中文](README.zh-TW.md)

DesignWeave is a frontend design skill for coding assistants. Use it to redesign existing sites, write offline HTML specs, build interfaces within your design system, reproduce interaction bugs, check for regressions, review an interface without editing it, and maintain project rules in `DESIGN.md`.

**1.122.2** · [MIT](LICENSE) · [Changelog](CHANGELOG.md) · [Research](docs/research/README.md) · [Architecture](docs/planning/index.html) · [Case library](docs/planning/cases/index.html) · [Color system](docs/planning/colors/index.html) · [Full-site color plan](docs/planning/site-colors/index.html) · [Coverage by site](docs/planning/site-colors/coverage.html) · [Web spec plan](docs/planning/spec/index.html) · [Automatic spec architecture](docs/planning/auto-spec/index.html) · [Existing-site redesign](docs/planning/redesign/index.html) · [Design QA](docs/planning/qa/index.html) · [Automatic redesign](docs/planning/auto-redesign/index.html) · [Flagship guide](docs/planning/flagships/index.html) · [86-site upgrade plan](docs/planning/product-cases/index.html) · [Whole-site analysis and structural redesign proposal](docs/planning/structural-redesign/index.html) · [Automatic website optimization](docs/planning/auto-optimize/index.html) · [Product cases 2.0 proposal](docs/planning/product-depth/index.html)

**[Open the complete gallery](index.html)** · [Browse all 16 specs](gallery/specs/index.html)

Download the source or extract the entire `DesignWeave-1.122.2-gallery.zip` and open the top-level `index.html` in a browser. It works offline with no build, server or skill installation. GitHub's file viewer displays the HTML source.

- All **86 sites** include hands-on product tasks. Try [partial fulfillment](examples/filters/index.html) or [frame-accurate cuts](examples/cutline/index.html). Open the [per-site checks](docs/planning/product-cases/sites.html) for desktop and mobile readbacks, recovery and wrong-value controls. These offline examples use simulated services.
- Search 102 examples across **86 websites** and 16 eight-chapter specs, or browse 120 palettes. Each website appears once. The 81 existing sites include their workflows, and the five multi-task products appear alongside them by purpose.
- Try `交班` across categories or select **Spec 規格書** and search for `游標有效`. Select a title to open it, or a screenshot for device previews and direct links to tasks or chapters. Use the arrow keys to browse matches and Esc to return. Bookmarks stay in your browser. If storage is unavailable, they last until you leave the page.
- Inspect light and dark palettes and copy CSS variables. For live recoloring, use [the full-site color gallery](#build-the-color-gallery). Browsing does not change the skill's selection or write permissions.

[Install the skill](#quick-start) · [Optimize a site](#optimize-an-existing-site) · [Redesign a site](#redesign-an-existing-site) · [Web specs](#web-specs) · [Browse the sites](#browse-the-sites) · [Search offline](#find-design-cases-offline) · [Build and test](#development-and-verification)

Start on [Beacon](examples/beacon/index.html). Pick a host on the dashboard, open **事件值班室**, check the latest sample and save a handoff. Return to the dashboard to reopen the saved record. Reloading clears workflow progress.

[Browse websites by purpose](index.html?view=site) or try [Northgrid](library/flagships/ops/site/index.html) for fleet operations. The five multi-task products offer 25 workflows with 50 views, 20 screenshots and 120 optional palettes.

The [Skill](skills/designweave/references/flagships.md) includes workflow patterns and pinned spec references. [Delivery checks](docs/planning/flagships/roadmap.html#delivery) cover default workflows and a color sample. The 1.73.0 [six-run pilot](benchmarks/flagships/README.md#g8-獨立試用) did not establish a benefit. One compound automatic request did not start.

## Try a task on a website

Search for `server 交班` in [the collection](index.html?view=site). Choose the title to open the site or the task name to go straight to that section. In the screenshot viewer, switch between the homepage and the named task, or between desktop and mobile. Both views use the same website.

<details>
<summary>Compare desktop and mobile screenshots from all ten series</summary>

| Series | Example | Preview |
| --- | --- | --- |
| Servers | [Beacon · Recover a missing host sample before handoff](examples/beacon/index.html#workbench) | [Desktop](examples/extended/previews/beacon-desktop.webp) · [Mobile](examples/extended/previews/beacon-mobile.webp) |
| Sign-in | [Keyring · Recover after cancelling device verification](examples/keyring/index.html#workbench) | [Desktop](examples/extended/previews/keyring-desktop.webp) · [Mobile](examples/extended/previews/keyring-mobile.webp) |
| Media | [Cutline · Trim clips on a multi-track timeline](examples/cutline/index.html#workbench) | [Desktop](examples/extended/previews/cutline-desktop.webp) · [Mobile](examples/extended/previews/cutline-mobile.webp) |
| Administration | [Stockroom · Transfer stock within warehouse limits](examples/stockroom/index.html#workbench) | [Desktop](examples/extended/previews/stockroom-desktop.webp) · [Mobile](examples/extended/previews/stockroom-mobile.webp) |
| Corporate | [ARC / SPAN · Place a pier outside the navigation channel](examples/arcspan/index.html#workbench) | [Desktop](examples/extended/previews/arcspan-desktop.webp) · [Mobile](examples/extended/previews/arcspan-mobile.webp) |
| SaaS | [Slotty · Find a meeting time across three cities](examples/slotty/index.html#workbench) | [Desktop](examples/extended/previews/slotty-desktop.webp) · [Mobile](examples/extended/previews/slotty-mobile.webp) |
| Lifestyle | [Sonata · Find adjacent seats in the same row](examples/sonata/index.html#workbench) | [Desktop](examples/extended/previews/sonata-desktop.webp) · [Mobile](examples/extended/previews/sonata-mobile.webp) |
| Photography | [Nightwave · Reorder tracks and audition the crossfade](examples/night-wave/index.html#workbench) | [Desktop](examples/extended/previews/night-wave-desktop.webp) · [Mobile](examples/extended/previews/night-wave-mobile.webp) |
| Illustration | [風來啦 · Keep a kite design when switching sessions](examples/kite/index.html#workbench) | [Desktop](examples/extended/previews/kite-desktop.webp) · [Mobile](examples/extended/previews/kite-mobile.webp) |
| Tools | [潮汐商行 · Separate orders that cannot be fulfilled](examples/filters/index.html#workbench) | [Desktop](examples/extended/previews/filters-desktop.webp) · [Mobile](examples/extended/previews/filters-mobile.webp) |

</details>

> $designweave Use Beacon as a reference for our server list. Keep selected hosts when a sample is missing. Show how to retry and test that another host’s readings stay unchanged.

For cross-page data, ask “Use DesignWeave to compare order allocation patterns. Keep the original read-only permissions and check two lines with the same name.” The [product reference guide](skills/designweave/references/cases.md) covers all 86 sites. It maps the selected workflow to the target's own keys and records the behaviors to preserve. Requesting a comparison does not grant permission to write. To request a specific reference, add “Look up one matching case first and explain what to adopt or leave out.” The [isolated trials](docs/research/25-product-case-validation.md) document misses and tasks solved without consulting a case.

The [installed Skill](skills/designweave/references/cases.md) can read each workflow, recovery path, design approach and acceptance check offline. Use `node skills/designweave/scripts/extended-cases.mjs --case beacon` in a source checkout. It returns text. Opening a site and verifying the target project are separate steps. The [plan](docs/planning/cases/roadmap.html#extended) covers all 81 tasks. The sites use Traditional Chinese and simulated services.

## Explore five multi-task products

In [Websites](index.html?view=site), pick a product, follow a task, recover from an error and reset. These demonstrations use synthetic data. They do not contact live servers, move money, run model inference or encode video.

| Workspace | What to try | Task guide |
| --- | --- | --- |
| [Northgrid](library/flagships/ops/site/index.html) | Multi-server and GPU monitoring | [5 workflows](docs/planning/flagships/products.html#ops) |
| [Ledgerly](library/flagships/admin/site/index.html) | Expense review and CSV export | [5 workflows](docs/planning/flagships/products.html#admin) |
| [Orbitlane](library/flagships/work/site/index.html) | Task boards and concurrent edits | [5 workflows](docs/planning/flagships/products.html#work) |
| [Takeframe](library/flagships/cut/site/index.html) | Timeline editing, captions and review | [5 workflows](docs/planning/flagships/products.html#cut) |
| [Modelbay](library/flagships/ai/site/index.html) | Model switching, memory limits and chat | [5 workflows](docs/planning/flagships/products.html#ai) |

<details>
<summary>Compare 20 screenshots from the five workspaces</summary>

| Workspace and states | Desktop preview |
| --- | --- |
| **Northgrid**<br>[Mobile](library/flagships/ops/previews/mobile.webp) · [In use](library/flagships/ops/previews/active.webp) · [Error and recovery](library/flagships/ops/previews/error.webp) | [![Fleet load and hosts with alerts](library/flagships/ops/previews/desktop.webp)](library/flagships/ops/previews/desktop.webp) |
| **Ledgerly**<br>[Mobile](library/flagships/admin/previews/mobile.webp) · [In use](library/flagships/admin/previews/active.webp) · [Error and recovery](library/flagships/admin/previews/error.webp) | [![Expense queue and recent changes](library/flagships/admin/previews/desktop.webp)](library/flagships/admin/previews/desktop.webp) |
| **Orbitlane**<br>[Mobile](library/flagships/work/previews/mobile.webp) · [In use](library/flagships/work/previews/active.webp) · [Error and recovery](library/flagships/work/previews/error.webp) | [![Four board columns for cycle 4](library/flagships/work/previews/desktop.webp)](library/flagships/work/previews/desktop.webp) |
| **Takeframe**<br>[Mobile](library/flagships/cut/previews/mobile.webp) · [In use](library/flagships/cut/previews/active.webp) · [Error and recovery](library/flagships/cut/previews/error.webp) | [![Source and program monitors with an editing timeline](library/flagships/cut/previews/desktop.webp)](library/flagships/cut/previews/desktop.webp) |
| **Modelbay**<br>[Mobile](library/flagships/ai/previews/mobile.webp) · [In use](library/flagships/ai/previews/active.webp) · [Error and recovery](library/flagships/ai/previews/error.webp) | [![Conversation, selected model and two GPUs](library/flagships/ai/previews/desktop.webp)](library/flagships/ai/previews/desktop.webp) |

</details>

> $designweave Use the flagship cases to build an interactive GPU dashboard. Keep the device name, reading and sample time together on mobile. Distinguish a missing reading from zero. Use simulated data and test two devices with the same reading.

For creation, ordinary redesign and specs, ask to use cases or enable them in the project. You can copy the full task title from the gallery, such as `並排檢查過期單據` for comparing two versions of an expense claim. Structural previews compare 81 single-task sites and 25 named workflows from five other products. The older style-only path still recognizes [six visible field groups](skills/designweave/references/flagships.md). Matching a workflow never authorizes an edit.

## Design QA

Use the installed skill to [check a site](skills/designweave/references/qa.md) after creating, fixing, redesigning or recoloring it. For a read-only review, try this prompt.

> $designweave Check my existing dashboard on mobile and desktop. Look for low contrast, cramped controls, clipped text and keyboard problems. Verify that acknowledging db-02 leaves db-01 alone. Give me a local report and leave the site unchanged.

From the source root with Playwright and Chromium installed, try the synthetic dashboard and its before and after reports.

```sh
npm run demo:qa
```

For your own site, start with `node skills/designweave/scripts/qa.mjs draft index.html --root SITE` or `init CHECK.json`. Save the JSON outside the site, add task assertions and confirm synthetic data. [Run the checks and create a private HTML report](skills/designweave/references/qa.md). The tool records missing evidence and requires a capable host for visual review. Automatic fixes on copies cover selected static CSS changes. Writing to originals requires authorization and a separate step.

[Reproduce the trials](benchmarks/qa/README.md) with `npm run bench:qa` and `npm run test:qa-sites`. The first replays 24 synthetic pairs. The second runs four existing examples and reports unresolved checks.

## Optimize an existing site

> 使用 DesignWeave 全自動優化網站

For explicit loading in Codex, use `$designweave 全自動優化網站`. In our local Codex CLI 0.179.0-alpha.5.1 test, only the explicit form included the full Skill on the first request. With the plain sentence the assistant must open the Skill. Both forms routed to optimization after loading.

The [installed workflow](skills/designweave/references/auto-optimize.md) inventories local pages, interactions, breakpoints and style rules. It records recommendations first, makes limited repairs on an isolated copy and checks the original behavior, visual boundaries and measured improvement. Missing roles or unverified actions stay visible. The original site remains unchanged on ordinary projects. Automatic writes are restricted to disposable synthetic rehearsals.

In [64 independent trials](docs/research/28-auto-optimization-evaluation.md), the 1.122.0 candidate passed 0 of 8 required repairs with the plain prompt and 0 of 8 with explicit invocation. The release did not qualify for automatic writes to ordinary websites.

Run `npm run demo:optimization` in this repository with the browser tools available. Open the returned `report` file for the private offline comparison. It separates measured hit areas from suggested sizes, labels the capture stages and identifies which changes were made on the copy. The separate `anonymous` summary contains counts and disposition only. See the [architecture](docs/planning/auto-optimize/index.html) and [validation records](benchmarks/optimization/README.md).

Try the two-page print studio with `npm run demo:optimization -- --press`. Open the returned `comparison` file. Both versions support booking, canceling, changing the time and coming back from a second page. If storage is unavailable, the page keeps the selection until you leave. In the report, expand the coverage by route and compare button spacing, text contrast, keyboard behavior and stored selections.

Browser interaction requires an isolated local environment with resettable synthetic data. Missing tools limit the run to inventory and outstanding checks. A trusted host must verify any existing project tests on both copies. Incomplete checks remain unverified.

## Redesign an existing site

With the [skill installed](#quick-start) in the local project, give the assistant one direct request.

> 使用 DesignWeave 全自動重構網站

The [automatic workflow](skills/designweave/references/auto-redesign.md) maps routes, source components and controls. The assistant proposes tasks, including a deliberately wrong action. DesignWeave replays them against local synthetic data, compares layouts and operations separately and builds three interactive copies where the evidence supports a change. It tests keyboard return, protected pages, original results and six widths, with up to three repair rounds across all copies.

**SR9**　[Structural preview](docs/planning/structural-redesign/index.html#try) · The preview can reorganize markup and React children, connect task panels and return focus to the correct record. **Your original project stays unchanged.** Verified structural writeback and recovery run only on a newly created disposable copy. [Review the checks and remaining release conditions](benchmarks/structural/README.md).

To try the [order dispatch demo](benchmarks/structural/demo.mjs), run `npm run demo:structural` from a [development checkout](#development-and-verification). Open the printed `interactive` path to try the original and all three working copies in one offline page. The report links to the measured screens and results. Select the second identical product, check `C91-02`, follow the return link and try cancelling.

For the [server monitoring demo](benchmarks/structural/monitor/index.html), run `npm run demo:structural -- monitor`. Both GPUs read 82%. Choose `tw-12`, check sample `S743` at 89 °C, then clear the selection to return to that host. The preview uses the Northgrid workflow and keeps the original light theme.

Both demo commands supply fixed tasks. In [264 independent trials](docs/research/27-structural-redesign-evaluation.md), the full 1.113.0 candidate passed on 0 of 22 sites requiring a change for each prompt. Version 1.113.1 fixes the rehearsal argument mismatch and has not been evaluated on a new blind set.

Keep the complete private report folder. Open `report.html` for screenshots, actual outcomes, case choices, unverified checks and the reason for stopping. Unclear routes, missing tools, unknown roles and exhausted budgets can prevent a preview. A structural request never silently switches to a style-only edit. The prior workflow still supports verified CSS application and rollback for explicitly style-only projects. The [nine earlier assistant trials](benchmarks/auto/README.md) covered that workflow.

Use a single local HTML entry, resettable data and a trusted external host with Node.js 22+, Playwright, Chromium, parse5 8.0.1 and TypeScript 6.0.3. JSX and TSX require trusted esbuild, React and React DOM. See the [assistant and toolchain guide](skills/designweave/references/structural-redesign.md) for type declarations, private sessions, project checks and review. For a reliable first request on the tested Codex CLI, use `$designweave 全自動重構網站`. The [local host probe](tools/probe.mjs) saw the full Skill text on the first request only with that explicit invocation. Later discovery and task completion are separate checks. The workflow does not install dependencies, commit, push or deploy.

After [installing DesignWeave](#quick-start), ask for a preview in your existing project.

> $designweave Redesign our mobile dispatch screen. Two orders can have the same customer name. Show three working options. Keep desktop, help and order handling unchanged. Let me choose before editing the site.

The assistant inspects routes and shared components, writes checks for the actual objects affected, then implements each option in a separate copy. Compare the same tasks, data and screen sizes. If you already know the direction, request one option. Audits and small fixes have shorter workflows.

| Stage | Result |
| --- | --- |
| Inspect and protect | A project inventory, protected pages or widths, repeatable baseline and optional counterexamples such as shipping the wrong order. |
| Compare and choose | A local comparison with screenshots and runnable previews. Selecting an option pins the files, an SP-07 spec and a batch plan. Preview mode still requires explicit approval before source edits. |
| Apply and verify | Review each batch before writing. Replay the checks after applying or undoing it. Record manual results, missing evidence and changed inputs in the private report. Export anonymous counts separately. |

See the [workflow and example inputs](skills/designweave/references/redesign.md) and [CLI](skills/designweave/scripts/redesign.mjs). Browser checks need a trusted local project with Node.js 22+, Playwright and Chromium. For compiled apps, provide a separate loopback build for each version. Keep backups, screenshots and work directories private. A screenshot or URL alone cannot verify a working change.

**Try the demo** after [setting up the repository](#development-and-verification). Run `npm run demo:redesign`. Each run installs the skill into a fresh Beacon copy in `.artifacts/`. Open the printed comparison, SP-07 and report paths. This demo applies, undoes and reapplies option C for one fixed host. It never connects to real servers.

## Web specs

> **[Automatic specs](docs/planning/auto-spec/index.html#start)** · Ask `使用 DesignWeave 寫 spec` with the Skill loaded. The [automatic spec guide](skills/designweave/references/auto-spec.md) covers evidence, selection, checks, repairs and delivery.

### One request in an existing project

> 使用 DesignWeave 寫 spec

Open the target project with the Skill installed. If the host does not select it automatically, try `$designweave 寫 spec`. The assistant reads project evidence, ranks 16 formats and prepares a private draft. It checks the source, applicable diagrams, API errors and exports, then reviews each criterion. Up to three supported corrections share one budget. Node.js 22+ and a system Chrome, Edge or Chromium are needed for full offline document checks. The assistant supplies the writing and interpretation.

For a local demonstration from a source checkout, run `node benchmarks/auto-spec/demo.mjs`. The printed path opens an eight-chapter example with a recovered pagination branch. The demo uses a fixed example and readback. It requires a supported browser.

A verified new document opens at `docs/spec/index.html`. Existing work is preserved unless you explicitly request an update. Missing evidence, conflicting sources or an unavailable browser leave a draft. Unmodeled API operations stay in the text and are omitted from the OpenAPI export. Multiple unrelated projects may need one scope decision. Document checks do not execute product tests. See the [first evaluation and limits](docs/research/20-auto-spec-evaluation.md).

**[1.93.3 installed evaluation](docs/research/23-auto-spec-safety.md)** · With the Skill location provided, 11/18 plain and 9/18 explicit requests met their expected outcomes. For assignments requiring a complete document, 5/12 plain and 4/12 explicit requests passed. Controls stayed inactive with files unchanged in 12/12 trials. Layout selection matched 32/32 previously supplied sets of evidence. Of 15 documents written to projects, six had unresolved gaps on review. Check contracts, recovery branches and accessibility against the source before use.

The [1.93.2 evaluation](docs/research/22-auto-spec-qualification.md) used different projects. Each group met 6/18 expected outcomes and 0/12 complete-document criteria. All 12 stayed out of Spec, with files unchanged in 10/12. A separate visual review accepted one of four written documents.

The [1.93.1 trial](docs/research/21-auto-spec-recheck.md) used different projects. Both groups met 7/18 outcomes with 1/12 complete documents and 12/12 inactive controls.

### Manual authoring and examples

For a specific brief, try [the manual spec workflow](skills/designweave/references/spec.md).

> $designweave Write an offline HTML spec for our server dashboard. Cover acknowledging one alert without changing host health. Include screen rules, a flowchart with recovery paths, state transitions, service sequence, documented API fields, failure recovery and testable acceptance criteria. Leave open questions visible. Only write the spec.

Explore [16 original specs](docs/planning/spec/layouts.html), each with eight linked chapters. Compare the [desktop](docs/planning/spec/previews/SP-07-desktop.webp) and [mobile](docs/planning/spec/previews/SP-07-mobile.webp) views of SP-07. The [sources](skills/designweave/assets/spec-examples.json) cover 130 requirements, 145 state transitions, 52 API operations, 168 error examples and 165 acceptance scenarios. All 32 quality targets are illustrative. Results start pending.

**Follow a flowchart.** Choose *流程圖* next to the desktop and mobile controls to compare all 16 diagrams. Search for a role or a node and select it to go straight to that step. You can also open *流程圖* on a gallery card. Pick a diamond, follow either outcome or return to an earlier action. Each step links to its rules and acceptance conditions. Download the diagram as SVG. Switch to the state or sequence view to see what changes and who communicates. In **SP-03**, compare the two 409 responses for `SLOT_FULL` and `MEAL_SHORT`. In **SP-06**, jump from an operation to its flow and export OpenAPI 3.1 JSON.

| Reader's question | Try these layouts |
| --- | --- |
| Which rule wins at the boundary? | SP-09 decision table and SP-10 scenario outline with Gherkin export |
| Why this design? How do late events affect it? | SP-11 decision record and SP-12 event contract with AsyncAPI 3.1 export |
| What is valid data? When should an operator intervene? | SP-13 field mapping with JSON Schema and SP-14 runbook with an error budget |
| Can we roll back? How do we measure the outcome? | SP-15 staged rollout and SP-16 closed funnel |

The original eight layouts each include a worked example of one of these formats. Pick one or combine them using the [authoring guide](skills/designweave/references/spec-writing.md). The gallery runs offline. Exports cover the structured entries. Legacy text entries stay readable. See the research on [API detail](docs/research/17-spec-detail.md) and [formats and flowcharts](docs/research/18-spec-formats.md).

Run from the repository root with Node.js 22+. In an installed project replace `skills/designweave` with `.agents/skills/designweave`. Choose new output directories and open the generated `index.html` locally. Add `--screenshots` to `gallery` to capture WebP previews using your project's Playwright and Chromium. The default uses live local previews.

```sh
node skills/designweave/scripts/spec.mjs list
node skills/designweave/scripts/spec.mjs pattern SP-12
node skills/designweave/scripts/spec.mjs gallery spec-library
node skills/designweave/scripts/spec.mjs example SP-07 spec-demo
```

### Author a project spec

```sh
node skills/designweave/scripts/spec.mjs init docs/spec --id portal --title "Portal" --layout SP-07
node skills/designweave/scripts/spec.mjs build docs/spec
node skills/designweave/scripts/spec.mjs check docs/spec
```

`pattern` prints a read-only example excerpt with writing, flowchart nodes and links to acceptance conditions. Edit `docs/spec/data/spec.json` between `init` and `build`. Use `create SOURCE.json NEW-DIR` for an existing source or `example SP-02 NEW-DIR` for an editable example. Compare an exported draft using `update DIR DRAFT.json`, then add `--apply` to accept it. Direct edits to generated files stop a rebuild. A consistent build does not prove the product passed its tests.

For a documented design reference, append `--case beacon:host-ack --palette deep-tide --theme dark` to `init`. Repeat `--case` for other states. The spec pins each version and reports what the case leaves out. The palette changes the document in both screen modes. All acceptance rows still start untested.

Use `diff BEFORE.json AFTER.json` to compare two sources. `changelog.html` separates additions, edits, removals and reordering and links to earlier sources in `data/history/`. Rebuilding the same content leaves history unchanged.

### Replay an acceptance test

From the source checkout with Playwright and Chromium, replay [one acceptance condition](tests/fixtures/spec-beacon.json) against the local Beacon demo at two sizes.

```sh
node skills/designweave/scripts/spec.mjs create tests/fixtures/spec-beacon.json beacon-spec
node skills/designweave/scripts/spec.mjs verify beacon-spec examples/beacon/check.json
node skills/designweave/scripts/spec.mjs check beacon-spec --plan examples/beacon/check.json
```

Open `beacon-spec/acceptance.html#AC-01` for before and after images. Match each `acceptance[].test` to a trusted [local test plan](skills/designweave/references/browser.md) case. Only `verify` runs tests. `check` validates the saved snapshot, and `--plan` also compares current static inputs. A changed spec requires another run. Inspect reports and screenshots for private data before sharing.

## Try a palette

**Site color rollout** · F7 · All 81 sites support full-site themes. The [site guide](docs/planning/site-colors/coverage.html) lists coverage and exceptions. [Build the comparison gallery](#build-the-color-gallery) to browse desktop and mobile screenshots.

Choose a site and a palette independently. There are **12 color families with 10 palettes each**, all in light and dark modes. Compare the same colors on monitoring, login and video editing layouts. Full-site previews cover **81 sites**, including navigation, content and controls. Photos, video frames and user-selected artwork colors keep their original appearance. Print uses the original site styles.

1. Extract `DesignWeave-1.122.2-colors.zip`. Keep the files and the `sites/` directory together and open `index.html` in a browser. You can use it without installing the skill or starting a server. To work from source, [build the color gallery](#build-the-color-gallery).
2. Search for `#1C5144` or 海松綠. Choose 近似 for nearby colors. Pick a site and open a palette card to switch between original, light and dark. On desktop, compare the original snapshot with the interactive preview on the right.
3. Open 色票與匯出 to inspect the roles, copy hex codes, create a brand-color draft or download CSS, JSON and DTCG color files. Incompatible locks leave the last valid preview in place and disable downloads.
4. From the site gallery (網站風格), use 選配色 under a site to open its preview. The originals stay separate. Only use fictional data in the demos.

Try asking `$designweave` to compare dark palettes for a server fleet, keep the brand green and report button and warning text contrast without changing files. For verified matches, specify the site version, state, mode and device.

## Browse the sites

[Open the gallery](examples/index.html) · [Compare interaction states](#browse-and-install-the-full-case-pack) · [Development and verification](#development-and-verification)

The [collection](index.html?view=site) includes 86 websites. The table below shows 81 sites from 10 series with 382 existing views and 81 built-in tasks. The smaller `DesignWeave-1.122.2-sites.zip` contains this subset with the same functionality. Extract it and open `index.html` offline. The screenshots also work on GitHub.

| [Server monitoring · Beacon](examples/beacon/index.html) | [Login · Cove](examples/cove/index.html) |
| --- | --- |
| [![Health, usage and trends for nine servers](examples/previews/beacon-desktop.webp)](examples/previews/beacon-desktop.webp) | [![A coastal photograph beside a guest login form](examples/previews/cove-desktop.webp)](examples/previews/cove-desktop.webp) |

- Pick a collection or search for `server`, `login`, `GPU`, `OTP` or `SSO`. The 只看新增 filter shows the 50 additions from 1.10.0, five per collection. The URL retains collection, device, search and filter settings.
- Open a screenshot to inspect the full page and switch between desktop and mobile. The arrow keys cycle through matching examples and Esc closes the viewer. Select a title to enter a site or use one of 239 shortcuts to inner pages. Browser history works inside each site.
- Interactive sites need JavaScript. The gallery uses actual Chromium captures. [Some artwork](THIRD_PARTY_NOTICES.md) was generated with AI. All transactions, bookings and accounts are local simulations. The bookstore tries to save the shelf and reading position in your browser.
- The demos, skill references and planning documents primarily use Traditional Chinese. This guide includes the original interface labels and some sample queries so you can reproduce the steps.

### Server monitoring

Start with Beacon. Select 離線 (offline) or 警告 (warning), then open a server to inspect metrics and incidents. All hosts and samples run in the browser. The demo does not connect to servers, send commands or deliver notifications.

| Site | Style | What to try | Screenshots |
| --- | --- | --- | --- |
| [Beacon · Server fleet](examples/beacon/index.html) | Dark monitoring wall | Inspect CPU, RAM, disk and network usage on nine hosts in three locations. Investigate and acknowledge incidents. | [Desktop](examples/previews/beacon-desktop.webp) · [Mobile](examples/previews/beacon-mobile.webp) |
| [Hostline · Host comparison](examples/hostline/index.html) | Light inventory table | Filter environments, sort resource usage and compare three servers hour by hour. | [Desktop](examples/previews/hostline-desktop.webp) · [Mobile](examples/previews/hostline-mobile.webp) |
| [RACKBAY · Rack inspection](examples/rackbay/index.html) | Rack elevation | Check heat, fan speed and power on 12 servers in two racks. Record work for the current shift. | [Desktop](examples/previews/rackbay-desktop.webp) · [Mobile](examples/previews/rackbay-mobile.webp) |
| [Meshview · Network map](examples/meshview/index.html) | Regional topology | Review uptime, packet loss and latency for 15 hosts in five regions. Compare backup routes. | [Desktop](examples/previews/meshview-desktop.webp) · [Mobile](examples/previews/meshview-mobile.webp) |
| [greenbar · GPU cluster](examples/greenbar/index.html) | Terminal | Inspect load, VRAM and queued jobs on eight GPU servers. Simulate pausing intake and reassigning jobs. | [Desktop](examples/previews/greenbar-desktop.webp) · [Mobile](examples/previews/greenbar-mobile.webp) |

### Login screens

Each demo includes a successful path and a way back. Use the example values in the UI. These flows simulate email, device authentication, enterprise identity and account creation locally. Never enter a real password.

| Site | Style | What to try | Screenshots |
| --- | --- | --- | --- |
| [Cove · Member login](examples/cove/index.html) | Coastal photography | Reveal a demo password, correct an error and open a trip. Try the reset flow. | [Desktop](examples/previews/cove-desktop.webp) · [Mobile](examples/previews/cove-mobile.webp) |
| [Keyring · Passkeys](examples/keyring/index.html) | Orbital graphics | Try a passkey, cancel, sign in with a backup code and lock the workspace again. | [Desktop](examples/previews/keyring-desktop.webp) · [Mobile](examples/previews/keyring-mobile.webp) |
| [Daypost · Email codes](examples/daypost/index.html) | Illustrated postcard | Request a new code, try the expired one and sign in with the latest code. | [Desktop](examples/previews/daypost-desktop.webp) · [Mobile](examples/previews/daypost-mobile.webp) |
| [Portico · Company sign-in](examples/portal/index.html) | Step-by-step SSO | Find a workspace, confirm the organization and compare apps for staff and partners. | [Desktop](examples/previews/portal-desktop.webp) · [Mobile](examples/previews/portal-mobile.webp) |
| [Hearth · Family reading](examples/hearth/index.html) | Glass panel and PIN pad | Choose a reader, enter a demo PIN, open the right bookshelf and lock it. | [Desktop](examples/previews/hearth-desktop.webp) · [Mobile](examples/previews/hearth-mobile.webp) |

### Eight more collections

Expand a collection to see both desktop and mobile screenshots. The first five entries in each section were added in 1.10.0.

<details>
<summary>Production tools · 9</summary>

| Site | Style | What to try | Screenshots |
| --- | --- | --- | --- |
| [Chroma · Color grading](examples/chroma/index.html) | Shot-by-shot editor | Grade four film stills, save settings and drag the wipe to compare results. | [Desktop](examples/previews/chroma-desktop.webp) · [Mobile](examples/previews/chroma-mobile.webp) |
| [Subtext · Bilingual subtitles](examples/subtext/index.html) | Caption editor | Edit Chinese and English captions, fix overlapping cues, switch the preview language and export WebVTT. | [Desktop](examples/previews/subtext-desktop.webp) · [Mobile](examples/previews/subtext-mobile.webp) |
| [Aircut · Podcast editing](examples/aircut/index.html) | Transcript editor | Cut a line from an interview, reorder it, recalculate chapter times and preview the resulting transcript. | [Desktop](examples/previews/aircut-desktop.webp) · [Mobile](examples/previews/aircut-mobile.webp) |
| [LUMOS · Stage lighting](examples/lumos/index.html) | Lighting console | Adjust six beams and the master dimmer, use blackout and recall saved scenes. | [Desktop](examples/previews/lumos-desktop.webp) · [Mobile](examples/previews/lumos-mobile.webp) |
| [Renderbay · Render queue](examples/renderbay/index.html) | Render dashboard | Pause and resume four 3D jobs. Check frame counts and the load on two workstations. | [Desktop](examples/previews/renderbay-desktop.webp) · [Mobile](examples/previews/renderbay-mobile.webp) |
| [Cuecast · Live production](examples/cuecast/index.html) | Preview and program monitors | Choose a camera, cut to it, edit a lower third and inspect the program output. | [Desktop](examples/previews/cuecast-desktop.webp) · [Mobile](examples/previews/cuecast-mobile.webp) |
| [Cutline · Video editing](examples/cutline/index.html) | Multitrack timeline | Split a clip, edit subtitles and change the sequence. Inspect the SRT captions and JSON edit list. | [Desktop](examples/previews/cutline-desktop.webp) · [Mobile](examples/previews/cutline-mobile.webp) |
| [Takebook · Storyboards](examples/takebook/index.html) | Hand-drawn shot list | Edit durations, mark shots complete and send the remaining work and running time to a call sheet. | [Desktop](examples/previews/takebook-desktop.webp) · [Mobile](examples/previews/takebook-mobile.webp) |
| [Mixroom · Four-track mixer](examples/mixroom/index.html) | Hardware console | Solo drums, edit the step sequencer and tempo, save a snapshot and export stereo WAV. | [Desktop](examples/previews/mixroom-desktop.webp) · [Mobile](examples/previews/mixroom-mobile.webp) |

Cuecast uses four stills to rehearse live switching. Press `1` to `4` to preview a source, then CUT to take it live. Cutline includes four stills and can import a local browser-decodable clip with a known duration of up to 10 minutes. Position the playhead and press `S` to split. Edit subtitles and choose 套用片段. The exports are SRT captions and a JSON edit list. Final video rendering is outside the demo. Mixroom plays synthetic audio only after you press play.

</details>

<details>
<summary>Administration · 9</summary>

| Site | Style | What to try | Screenshots |
| --- | --- | --- | --- |
| [Expense review](examples/claims/index.html) | Paper approval slips | Check budgets and receipts by department. Approve, return or undo an expense. | [Desktop](examples/previews/claims-desktop.webp) · [Mobile](examples/previews/claims-mobile.webp) |
| [City dispatch](examples/dispatch/index.html) | Street map | Pick shipments from a map or list, check capacity and build a time-ordered route manifest. | [Desktop](examples/previews/dispatch-desktop.webp) · [Mobile](examples/previews/dispatch-mobile.webp) |
| [Bakery point of sale](examples/counter/index.html) | Photo menu | Add bread and bags, simulate payment, make change and inspect the receipt and shift totals. | [Desktop](examples/previews/counter-desktop.webp) · [Mobile](examples/previews/counter-mobile.webp) |
| [Shiftbook · Staff rota](examples/shiftbook/index.html) | Dark shift grid | Edit early, late and off days for six people over a week. Check hours and coverage gaps. | [Desktop](examples/previews/shiftbook-desktop.webp) · [Mobile](examples/previews/shiftbook-mobile.webp) |
| [Remit · Reconciliation](examples/remit/index.html) | Side-by-side ledgers | Match one transfer to several invoices, check the difference, undo and review unmatched items. | [Desktop](examples/previews/remit-desktop.webp) · [Mobile](examples/previews/remit-mobile.webp) |
| [Stockroom · Inventory](examples/stockroom/index.html) | Warehouse console | Receive a partial delivery, separate accepted and rejected units and review stock levels and the audit log. | [Desktop](examples/previews/stockroom-desktop.webp) · [Mobile](examples/previews/stockroom-mobile.webp) |
| [Daymark · Venue scheduling](examples/daymark/index.html) | Pastel calendar | Check studio booking conflicts, save a draft, review changes and simulate publishing the schedule. | [Desktop](examples/previews/daymark-desktop.webp) · [Mobile](examples/previews/daymark-mobile.webp) |
| [Gatehouse · Access control](examples/gatehouse/index.html) | Permission matrix | Adjust a role, review who is affected and verify the result as a member and in the audit log. | [Desktop](examples/previews/gatehouse-desktop.webp) · [Mobile](examples/previews/gatehouse-mobile.webp) |
| [Pulsegrid · Service health](examples/pulsegrid/index.html) | Dark monitoring dashboard | Change the P95 window, inspect alerts, assign an owner, summarize and close an incident. | [Desktop](examples/previews/pulsegrid-desktop.webp) · [Mobile](examples/previews/pulsegrid-mobile.webp) |

Reload to reset the local admin data. Publishing schedules, changing roles and handling alerts are simulations. The [production and administration notes](docs/research/06-production-admin.md) explain the references and design choices.

</details>

<details>
<summary>Corporate sites · 9</summary>

| Site | Style | What to try | Screenshots |
| --- | --- | --- | --- |
| [STRATA · Construction](examples/strataworks/index.html) | Public works photography | Browse project sectors and use a reference project and its stage to prepare a brief. | [Desktop](examples/previews/strataworks-desktop.webp) · [Mobile](examples/previews/strataworks-mobile.webp) |
| [Lenslab · Optical modules](examples/lenslab/index.html) | Technical illustration | Collapse the lens diagram, choose a module by environment and prepare a sample request. | [Desktop](examples/previews/lenslab-desktop.webp) · [Mobile](examples/previews/lenslab-mobile.webp) |
| [loopmill · Recycled materials](examples/loopmill/index.html) | Sample library | Examine three finishes, select samples and prepare a printable kit. | [Desktop](examples/previews/loopmill-desktop.webp) · [Mobile](examples/previews/loopmill-mobile.webp) |
| [ARC / SPAN · Bridge design](examples/arcspan/index.html) | Structural blueprint | Toggle elevation notes, explore three details and use available tour places to make a pass. | [Desktop](examples/previews/arcspan-desktop.webp) · [Mobile](examples/previews/arcspan-mobile.webp) |
| [Ember & Co. · Coffee supply](examples/roastery/index.html) | Wholesale catalog | Choose a blend and calculate whole bags per week from sales volume, opening days and dose. | [Desktop](examples/previews/roastery-desktop.webp) · [Mobile](examples/previews/roastery-mobile.webp) |
| [Aerfield · Wind power](examples/aerfield/index.html) | Offshore wind | Choose a site and estimate, save and revise a plan from annual usage and target share. | [Desktop](examples/previews/aerfield-desktop.webp) · [Mobile](examples/previews/aerfield-mobile.webp) |
| [Hushform · Office pods](examples/hushform/index.html) | Industrial catalog | Filter by group size, compare capacity and dimensions and print a multi-model quote. | [Desktop](examples/previews/hushform-desktop.webp) · [Mobile](examples/previews/hushform-mobile.webp) |
| [Portlane · Freight](examples/portlane/index.html) | Ocean logistics | Look up sailings by port and date, sort and save departures and track a sample shipment. | [Desktop](examples/previews/portlane-desktop.webp) · [Mobile](examples/previews/portlane-mobile.webp) |
| [Margin · Consulting](examples/margin/index.html) | Editorial case studies | Filter client stories by industry, choose a topic and group size and edit a workshop agenda. | [Desktop](examples/previews/margin-desktop.webp) · [Mobile](examples/previews/margin-mobile.webp) |

</details>

<details>
<summary>SaaS · 9</summary>

| Site | Style | What to try | Screenshots |
| --- | --- | --- | --- |
| [Dealroom · Sales funnel](examples/dealroom/index.html) | Coral pipeline | Pick an opportunity, update its stage and notes and check the weighted quarterly forecast. | [Desktop](examples/previews/dealroom-desktop.webp) · [Mobile](examples/previews/dealroom-mobile.webp) |
| [Slotty · Time zones](examples/slotty/index.html) | World clocks | Compare dates across Taipei, Tokyo and London. Book or cancel a local half-hour meeting. | [Desktop](examples/previews/slotty-desktop.webp) · [Mobile](examples/previews/slotty-mobile.webp) |
| [Ledgerly · Recurring revenue](examples/ledgerly/index.html) | Mint analytics | Drill into monthly changes by plan and compare the account counts for two subscriptions. | [Desktop](examples/previews/ledgerly-desktop.webp) · [Mobile](examples/previews/ledgerly-mobile.webp) |
| [Babelly · Localization](examples/polyglot/index.html) | Speech bubbles | Switch locales, edit interface text, check placeholders and inspect JSON with sample data. | [Desktop](examples/previews/polyglot-desktop.webp) · [Mobile](examples/previews/polyglot-mobile.webp) |
| [Flowkit · Rule designer](examples/flowkit/index.html) | Node graph | Edit a purchase rule, run a test amount and inspect the saved rule version and route. | [Desktop](examples/previews/flowkit-desktop.webp) · [Mobile](examples/previews/flowkit-mobile.webp) |
| [Relay · Project workspace](examples/relay/index.html) | Kanban board | Create and assign tasks, switch between board and list and review activity. | [Desktop](examples/previews/relay-desktop.webp) · [Mobile](examples/previews/relay-mobile.webp) |
| [Signal · Product analytics](examples/signal/index.html) | Dark dashboard | Filter by device and period, switch funnel baselines and reopen saved reports. | [Desktop](examples/previews/signal-desktop.webp) · [Mobile](examples/previews/signal-mobile.webp) |
| [Sunday · Shared support inbox](examples/sunday/index.html) | Illustrated help desk | Assign mail, separate replies from internal notes, apply a template and close or reopen a case. | [Desktop](examples/previews/sunday-desktop.webp) · [Mobile](examples/previews/sunday-mobile.webp) |
| [Foldform · Survey builder](examples/foldform/index.html) | Bold color blocks | Choose a template, customize questions and colors, try a conditional follow-up and compare response versions. | [Desktop](examples/previews/foldform-desktop.webp) · [Mobile](examples/previews/foldform-mobile.webp) |

</details>

<details>
<summary>Lifestyle · 9</summary>

| Site | Style | What to try | Screenshots |
| --- | --- | --- | --- |
| [Seasonal tea journal](examples/tea-day/index.html) | Tea almanac | Browse Taiwanese teas, time each infusion and keep tasting notes. | [Desktop](examples/previews/tea-day-desktop.webp) · [Mobile](examples/previews/tea-day-mobile.webp) |
| [stillwood · Furniture](examples/stillwood/index.html) | Nordic catalog | Switch chair finishes, check table clearance and compare prices by quantity. | [Desktop](examples/previews/stillwood-desktop.webp) · [Mobile](examples/previews/stillwood-mobile.webp) |
| [Weekend pottery club](examples/clayroom/index.html) | Ceramic workshop | Choose a shape and glaze, filter by group size and issue or cancel a workshop ticket. | [Desktop](examples/previews/clayroom-desktop.webp) · [Mobile](examples/previews/clayroom-mobile.webp) |
| [PEDAL · Sunday cycling](examples/pedal/index.html) | Road cycling | Choose a route, inspect elevation, estimate arrival with breaks and tick off a ride card. | [Desktop](examples/previews/pedal-desktop.webp) · [Mobile](examples/previews/pedal-mobile.webp) |
| [Sonata · Chamber concert](examples/sonata/index.html) | Concert poster | Read the program, switch performances, reserve two seats and check the total. | [Desktop](examples/previews/sonata-desktop.webp) · [Mobile](examples/previews/sonata-mobile.webp) |
| [Tavola · Italian dining](examples/tavola/index.html) | Restaurant photography | Choose dishes, estimate the bill, check availability by party size and revise a reservation. | [Desktop](examples/previews/tavola-desktop.webp) · [Mobile](examples/previews/tavola-mobile.webp) |
| [Coastal trail planner](examples/wild-coast/index.html) | Outdoor photography | Filter fictional trails, inspect elevation, plan an itinerary and check packing lists. | [Desktop](examples/previews/wild-coast-desktop.webp) · [Mobile](examples/previews/wild-coast-mobile.webp) |
| [FORMA · Architecture](examples/forma/index.html) | Architectural editorial | Filter projects by space, carry a reference into a project brief and print the inquiry. | [Desktop](examples/previews/forma-desktop.webp) · [Mobile](examples/previews/forma-mobile.webp) |
| [Island bookshop](examples/paper-isle/index.html) | Paper collage | Search books, turn sample pages, resume from the shelf and join a reading group. | [Desktop](examples/previews/paper-isle-desktop.webp) · [Mobile](examples/previews/paper-isle-mobile.webp) |

</details>

<details>
<summary>Photography and product imagery · 8</summary>

| Site | Style | What to try | Screenshots |
| --- | --- | --- | --- |
| [brine · Surf school](examples/brine/index.html) | Wave photography | Read the tide curve, choose a lesson and build a departure checklist. | [Desktop](examples/previews/brine-desktop.webp) · [Mobile](examples/previews/brine-mobile.webp) |
| [Nótt · Aurora workshop](examples/aurora/index.html) | Night photography | Choose a night, simulate exposure and save ISO and shutter settings in a shot log. | [Desktop](examples/previews/aurora-desktop.webp) · [Mobile](examples/previews/aurora-mobile.webp) |
| [Miette · Fragrance](examples/parfum/index.html) | Still life | Combine three fragrance notes and a ribbon color to print a personalized gift card. | [Desktop](examples/previews/parfum-desktop.webp) · [Mobile](examples/previews/parfum-mobile.webp) |
| [DRIFT · Running shoes](examples/drift/index.html) | Motion photography | Explore construction markers, find a size from foot length and width and save shoes to try. | [Desktop](examples/previews/drift-desktop.webp) · [Mobile](examples/previews/drift-mobile.webp) |
| [Orbital · Headphones](examples/orbital/index.html) | Brushed metal | Audition three synthetic layers, balance low, mid and high frequencies and recall a stored preset. | [Desktop](examples/previews/orbital-desktop.webp) · [Mobile](examples/previews/orbital-mobile.webp) |
| [Forest lodge](examples/mist-lodge/index.html) | Mountain photography | Compare rooms and check consecutive nights. Change dates without losing guests, meals or transfers. | [Desktop](examples/previews/mist-lodge-desktop.webp) · [Mobile](examples/previews/mist-lodge-mobile.webp) |
| [SUNZIP · Citrus soda](examples/sunzip/index.html) | Pop art | Select packs, scale a recipe, mix a cart, estimate shipping and simulate checkout. | [Desktop](examples/previews/sunzip-desktop.webp) · [Mobile](examples/previews/sunzip-mobile.webp) |
| [Nightwave · Listening room](examples/night-wave/index.html) | Neon player | Play generated music, seek, change volume, save favorites and reorder the queue. | [Desktop](examples/previews/night-wave-desktop.webp) · [Mobile](examples/previews/night-wave-mobile.webp) |

The forest lodge lets you select rooms, check availability and plan breakfast, transfers and walks. SUNZIP supports custom recipes, mixed packs, shipping estimates and simulated checkout. Nightwave offers three short synthesized tracks, favorites and queue controls. See [more examples and design rules](#examples-and-design-rules).

</details>

<details>
<summary>Illustration and posters · 9</summary>

| Site | Style | What to try | Screenshots |
| --- | --- | --- | --- |
| [Kite festival](examples/kite/index.html) | Field poster | Browse the program, resolve schedule conflicts and find events on a map. | [Desktop](examples/previews/kite-desktop.webp) · [Mobile](examples/previews/kite-mobile.webp) |
| [Summer harbor walk](examples/parade/index.html) | Illustrated travel journal | Visit three illustrated stops, collect stamps and unlock a letter. | [Desktop](examples/previews/parade-desktop.webp) · [Mobile](examples/previews/parade-mobile.webp) |
| [Underground music night](examples/soundcheck/index.html) | Gig poster | Filter bands, follow a simulated stage clock through changeovers and build a personal lineup. | [Desktop](examples/previews/soundcheck-desktop.webp) · [Mobile](examples/previews/soundcheck-mobile.webp) |
| [Seed exchange](examples/sprout/index.html) | Botanical engraving | Filter flowers and herbs, select up to three seed packets and print an exchange slip. | [Desktop](examples/previews/sprout-desktop.webp) · [Mobile](examples/previews/sprout-mobile.webp) |
| [Moonmail · Lunar post](examples/moonmail/index.html) | Space mail | Mix stamp themes and inks, save designs and download the chosen stamp as SVG. | [Desktop](examples/previews/moonmail-desktop.webp) · [Mobile](examples/previews/moonmail-mobile.webp) |
| [Coastal museum · Tidal zone](examples/exhibition/index.html) | Geometric poster | Browse exhibits, choose tickets and times, revise a booking and add saved works to a demo ticket. | [Desktop](examples/previews/exhibition-desktop.webp) · [Mobile](examples/previews/exhibition-mobile.webp) |
| [Island silhouettes · Portfolio](examples/folio/index.html) | Vintage prints | Enlarge three prints, explore the stories, pick a size and print a commission request. | [Desktop](examples/previews/folio-desktop.webp) · [Mobile](examples/previews/folio-mobile.webp) |
| [Summer florist](examples/studio/index.html) | Botanical illustration | Estimate arrangements by week or table, carry a selection into an inquiry and correct errors. | [Desktop](examples/previews/studio-desktop.webp) · [Mobile](examples/previews/studio-mobile.webp) |
| [Everyday ceramics](examples/market-cart/index.html) | Warm tableware | Shop individual pieces or breakfast sets. Adjust quantities and pickup and check shipping and stock. | [Desktop](examples/previews/market-cart-desktop.webp) · [Mobile](examples/previews/market-cart-mobile.webp) |

</details>

<details>
<summary>Workspaces · 9</summary>

| Site | Style | What to try | Screenshots |
| --- | --- | --- | --- |
| [Sticky · Ideas wall](examples/noteboard/index.html) | Collaborative notes | Add and edit notes in three areas, search and use three votes to rank ideas. | [Desktop](examples/previews/noteboard-desktop.webp) · [Mobile](examples/previews/noteboard-mobile.webp) |
| [Diffdesk · Copy review](examples/diffdesk/index.html) | Parallel text | Compare two drafts, resolve each paragraph, leave notes, review the merged version and undo decisions. | [Desktop](examples/previews/diffdesk-desktop.webp) · [Mobile](examples/previews/diffdesk-mobile.webp) |
| [Mellow · Weekly habits](examples/habitbox/index.html) | Pastel tracker | Log a habit, backfill dates, set weekly targets and inspect daily progress. | [Desktop](examples/previews/habitbox-desktop.webp) · [Mobile](examples/previews/habitbox-mobile.webp) |
| [Pathways · City itinerary](examples/cartograph/index.html) | Street map | Choose stops on a map, filter places, reorder visits and generate a timed itinerary. | [Desktop](examples/previews/cartograph-desktop.webp) · [Mobile](examples/previews/cartograph-mobile.webp) |
| [Letterly · Mail rules](examples/inbox/index.html) | Wisteria inbox | Search and star mail, preview subject rules and save separate drafts for each message. | [Desktop](examples/previews/inbox-desktop.webp) · [Mobile](examples/previews/inbox-mobile.webp) |
| [Asset library](examples/file-desk/index.html) | Dark multi-pane workspace | Search two folders, preview and star files and restore a batch of removed files together or individually. | [Desktop](examples/previews/file-desk-desktop.webp) · [Mobile](examples/previews/file-desk-mobile.webp) |
| [Activity notebook](examples/assistant/index.html) | Quiet writing space | Ask about notes, stop or retry a simulated response, inspect sources, save text and track tasks. | [Desktop](examples/previews/assistant-desktop.webp) · [Mobile](examples/previews/assistant-mobile.webp) |
| [Order management](examples/filters/index.html) | Dense data table | Search and retry orders, edit fulfillment and review branch progress and change history. | [Desktop](examples/previews/filters-desktop.webp) · [Mobile](examples/previews/filters-mobile.webp) |
| [Workspace onboarding](examples/team-setup/index.html) | Guided steps | Invite members, check access restrictions, change roles and inspect activity history. | [Desktop](examples/previews/team-setup-desktop.webp) · [Mobile](examples/previews/team-setup-mobile.webp) |

</details>

## Quick start

Extract `DesignWeave-1.122.2-skill.zip` and place the entire `designweave` directory under `.agents/skills/` in the target project. Confirm that `.agents/skills/designweave/SKILL.md` exists. Avoid overwriting a directory with the same name. If you copy the skill by hand, keep your own backup and remove the copy manually.

Reload your host or start a new conversation. Choose a prompt below. For a project with several sites, the automatic optimization or redesign request can end with a relative subdirectory such as `./frontend`. Text instructions work without npm. The actions available depend on your host’s tools and permissions.

With a coding assistant that can write project files, the skill alone is enough to start a new frontend. Ask it to **implement a working page** and name the interactions you need. The full case pack is optional. Ask for case and palette recommendations explicitly if you want them.

| Goal | Example prompt |
| --- | --- |
| Explore | `$designweave Compare multi-server dashboards in the case library. Check how mobile users can tell offline hosts from overloaded ones.` |
| Create | `$designweave Design a demo exhibition booking page. Let visitors choose a session and tickets, go back to edit, then confirm.` |
| [Preserve style and optimize](#optimize-an-existing-site) | `使用 DesignWeave 全自動優化網站` |
| Automatic redesign | `使用 DesignWeave 全自動重構網站` |
| Redesign | `$designweave Compare three mobile layouts for our dashboard. Keep alert handling and the desktop charts intact. Work in copies only.` |
| Fix | `$designweave Fix the toolbar overflow on mobile. Keep export behavior on desktop and other pages intact.` |
| Review | `$designweave Review keyboard access in checkout. Report locations and evidence without editing files.` |
| Document | `$designweave Check toolbar conventions and page exceptions, then preview the DESIGN.md diff.` |

## Manage installation from source

For managed upgrades and rollback, use this repository or `DesignWeave-1.122.2-source.zip`. Run these commands from the source root, substituting an existing project directory. The installer requires Node.js 22 or later and no extra packages.

```sh
node tools/install.mjs install "../my-project"
node tools/install.mjs status "../my-project"
```

The installer checks the skill manifest and hashes. Obtain a trusted copy and compare the download with `SHA256SUMS.txt`. The checksums verify integrity. There is no publisher signature.

| Command | Effect |
| --- | --- |
| `node tools/install.mjs upgrade "../my-project"` | Run from a newer source tree. Retains one previous version. |
| `node tools/install.mjs rollback "../my-project"` | Restores that version and clears the rollback data. |
| `node tools/install.mjs remove "../my-project"` | Removes the managed skill and backup. Preserves project documents and test evidence. |

The installer stages and replaces files under the project’s `.agents/` directory. Keep `.designweave.json` in place and avoid concurrent edits. Use this version’s installer to manage an upgrade. If the previous version would exceed the receipt limit, the installer stores a compressed backup in the same file. Older installers cannot read that format. Manual copies, modified or unexpected files, links and damaged receipts stop the operation.

## Optional tools

### Look up colors

Use the color tool when you want a palette. A query grants no permission to edit a project. Run the following from the source root. For an installed copy, use the path to that skill instead.

```sh
node skills/designweave/scripts/colors.mjs "深海薄荷 監控"
node skills/designweave/scripts/colors.mjs "#1C5144"
```

The [query, brand lock and export guide](skills/designweave/references/colors.md) describes role-specific matches. The `verifiedOnly` filter requires evidence for the exact case version, state, palette, mode and device size. Samples and solid-color ratios say nothing about untested views or other sites.

### Find design advice

Try `node skills/designweave/scripts/search.mjs "售罄票券顏色太淡"` for low-contrast sold-out tickets. In the target project, replace `skills/designweave` with `.agents/skills/designweave`. Queries accept up to 160 characters. The offline lookup returns at most three suggestions, their sources and their limits. Follow an existing project rule first. Use `--project-rule` to skip suggestions.

### Find design cases offline

Ask the assistant to use the case library explicitly. For example, ask it to compare mobile session pickers and explain which states it would reuse and test. The skill includes an index of all 81 cases and can run without the full pack.

```sh
node skills/designweave/scripts/cases.mjs "手機版陶藝工作坊報名，按地點篩選，查詢失敗可重試，選場時辨識額滿，核對材料費，返回保留選擇，淺色"
```

This example asks about mobile pottery workshop bookings, including location, retry, capacity and fees. The local JSON response selects exhibition sessions, the cart breakdown and an order-filter retry. Each match includes reasons, limitations and state references. Use the [JSON interface](skills/designweave/references/cases.md) for device, action and exclusion constraints. Lookup is read-only with no third-party packages. A summary alone cannot establish how the original looks or behaves.

The following phrases are ready to paste into the Traditional Chinese search index. The [gallery](examples/index.html) lists whole collections. The skill ranks cases by the task you describe.

- **Servers and login** — Try `管理好幾台 server，查看 server 的狀況` for a fleet, `機櫃巡檢` for rack checks, `跨區延遲` for regional latency, `GPU 監控` or `伺服器比較`. For sign-in, try `登入頁面`, `通行密鑰`, `OTP 登入`, `SSO 登入` or `PIN 登入`.
- **Production and administration** — Try `導演台切換鏡位` for camera switching, `影片剪輯與匯出字幕` for captions, `分鏡表與通告單` for shot planning, `混音台匯出音訊` for audio, `庫存管理與到貨驗收` for receiving, `場地排程與時段衝突` for booking conflicts, `角色權限與稽核記錄` for role audits or `監控儀表板與告警認領` for incident ownership.
- **Corporate and SaaS** — Try `辦公艙規格比較與詢價單`, `海運查船期與貨態追蹤`, `SaaS 專案看板與指派任務` or `共享信箱分派信件與內部便條`. The [business site notes](docs/research/05-business-sites.md) cover product comparisons, shipment tracking and collaboration.
- **Image-led examples** — Run `node skills/designweave/scripts/cases.mjs "手機旅宿查詢空房，客滿改查日期"` for room availability. Other examples include `氣泡飲商品頁切換規格，加入購物袋`, `音樂播放器切換曲目，調整播放進度`, `餐廳訂位剩餘座位`, `步道篩選與裝備清單`, `建築作品集篩選作品、洽談專案` and `書店搜尋書名與收藏頁碼`. To compare styles visually, open the [site gallery](examples/index.html).

**Search results.** With case catalog 1.8.5 the [fixed queries](benchmarks/README.md) produced 23/24 top-one matches, 24/24 top-three matches and 12/12 correct skips. One mixed-language pottery query ranked the newer pottery club above the labeled exhibition and cart.

**When to use the library.** In an [earlier local comparison](docs/planning/cases/roadmap.html#results) using catalog 1.1.0, the original workflow, summaries and full cases passed 20, 21 and 20 of 24 trials respectively. The experiment covered fixed components and one model. It fell short of the threshold for enabling the library by default. You can opt in for specific tasks.

### Browse and install the full case pack

Extract `DesignWeave-cases-1.8.5.zip` and open `index.html`. It includes the same 81 websites, 391 documented states and 782 approved screenshots. Filter and compare two or three sites, inspect source excerpts and both screenshot sizes, and follow the reproduction steps. Detail pages and screenshots remain readable without JavaScript.

To let an assistant read full cases, use the **matching trusted source package** and Python 3.10 or later. The tool only needs the standard library. Substitute the target project and local ZIP paths.

```sh
python tools/cases.py preview "../my-project" "dist/DesignWeave-cases-1.8.5.zip"
python tools/cases.py install "../my-project" "dist/DesignWeave-cases-1.8.5.zip"
python tools/cases.py status "../my-project"
node skills/designweave/scripts/cases.mjs --project "../my-project" --state filters/retry "手機訂單篩選與重試"
```

`preview` is read-only. Check the version, digest, source and `.sha256` file first. Cases install separately in `.designweave/cases/`. The tool checks the release manifest. Packages have no publisher signature. The tool leaves manually extracted pages alone. The `status` command compares against the index from the source running the command. At query time the installed skill checks its own version.

| Action | Command |
| --- | --- |
| Upgrade from newer sources | `python tools/cases.py upgrade "../my-project" "new-case-pack.zip"` |
| Swap with the previous version | `python tools/cases.py rollback "../my-project"` |
| Remove managed, unmodified cases | `python tools/cases.py remove "../my-project"` |

After an interruption, check status first and preserve edited or locked directories. Update revocations from a trusted source. Offline copies cannot discover them automatically. Valid summaries remain available when the pack is missing or incompatible. Without `--project` the lookup does not inspect a project’s case pack.

### Run browser checks

Prepare Playwright and Chromium using the instructions below. Run the commands from the source root with fresh evidence directories. This example already works. For an actual fix, edit the target between capture and verification.

```sh
node skills/designweave/scripts/check.mjs capture examples/ledger/check.json .artifacts/before
node skills/designweave/scripts/check.mjs verify examples/ledger/check.json .artifacts/after .artifacts/before
```

The [browser guide](skills/designweave/references/browser.md) describes the JSON format, assertions, protected areas and network restrictions. Use local files or an isolated local test site. The tool measures behavior. The assistant uses that evidence to decide what to fix. Keep private screenshots out of published evidence.

### Examples and design rules

At the [museum](examples/exhibition/index.html), save works and add them to your ticket after booking. The [order dashboard](examples/filters/index.html) supports dark mode, filtering, shipping and branch reports. Add `?original` to inspect the earlier workflow or `?failure` to simulate a failed request. In the [ceramics shop](examples/market-cart/index.html), adjust quantities, check stock and pickup options, review the order and go back. All data is local.

| Example | Try it |
| --- | --- |
| [Island silhouettes](examples/folio/index.html) | Use the keyboard to read a story, return focus to the thumbnail, select a size or try a [missing image](examples/folio/index.html?missing=1). |
| [Summer florist](examples/studio/index.html) | Estimate costs, carry the plan into a form and correct invalid fields. |
| [Workspace onboarding](examples/team-setup/index.html) | Check read-only access, roles, invitation changes and activity history. |
| [Activity notebook](examples/assistant/index.html) | Stop a simulated stream, keep the draft, retry, read sources, save answers and follow up. |
| [Asset library](examples/file-desk/index.html) | Search, preview, star, select across folders, remove and restore individual items or batches. |

Keep the parent directory. Each case has its own `check.json` and shares `examples/site.css` and `examples/site.js`. Try these three checks.

```sh
node skills/designweave/scripts/check.mjs verify examples/exhibition/check.json .artifacts/booking
node skills/designweave/scripts/check.mjs verify examples/filters/check.json .artifacts/filters
node skills/designweave/scripts/check.mjs verify examples/market-cart/check.json .artifacts/cart
```

Save an approved rule as `rule.json` using the [DESIGN.md guide](skills/designweave/references/memory.md). Preview it with `node skills/designweave/scripts/design.mjs DESIGN.md rule.json`. After confirming the scope, append `--apply PREVIEW_ID`. Projects with YAML front matter need yaml 2.x. Changes to a managed section or to the source after preview, and unsupported YAML, stop the write.

## Scope and permissions

- On Windows with Codex CLI 0.179.0-alpha.5.1, a local fixture found the full Skill in 15/15 initial requests that named `$designweave` and 0/15 that omitted it. This set added automatic specs and style-preserving optimization. The previous 0.178.0-alpha.5 set scored 13/13 and 0/13 separately. The fixture only observes the first request. Browser checks used Chromium, HTML, CSS, JavaScript and two React 19.3.1 fixtures.
- Run tools only in projects you trust. The browser checker loads project packages and page scripts, then writes reports and screenshots to a new directory you specify. Use isolated fixtures. Exclude credentials, private pages and identifying traces.
- Findings apply to the tested cases. If the browser or required data is missing, leave the result unverified. The checker reports missing styles, images, scripts and fonts. Automation cannot establish support for every device, assistive technology or human preference. See the [benchmark guide](benchmarks/README.md).

## Development and verification

Run `npm run demo:auto` on the static fixture or `npm run demo:auto -- all` for three isolated installations. The latter prints the path to an offline gallery with the original, all three proposals and the applied result at two viewport sizes, before and after interaction. Use `npm run test:auto-faults` to check interrupted writes and recovery. These commands use temporary sites with synthetic data. The React case needs the separate dependencies in `benchmarks/react`.

Use Node.js 22 or later and npm in the project root. The local setup used Windows 10, Node.js 24 and Playwright 1.64.1. Initial setup needs network access or a populated cache.

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm test
```

Use `npm run calibrate` to run case A separately. Open the working [orders](examples/ledger/orders.html) and [customers](examples/ledger/customers.html) pages. Exports emit simulated local events.

The evaluator loads each page independently and checks two pages at three sizes with mouse and keyboard. It measures initial button position, focus, export counts, CSV selections and the positions and screenshots of protected views. Each run obtains references from the read-only working example in the same browser. Candidate output never replaces those references. Reports and images stay in `.artifacts/` outside Git. Checks cannot pass without a browser.

- `npm run check:host` needs the Codex CLI. It uses fixed local responses in an isolated project without a login or paid model. It checks the installed workflows, offline lookups, spec creation, 12 static browser scenarios and removal.
- For the React 19.3.1 report, run `npm --prefix benchmarks/react ci --ignore-scripts` followed by `npm run check:host -- --react`. This adds a report component and a staged JSX redesign with separate loopback builds. The tests inject stale responses, duplicate events and incorrect read-only controls. It does not cover other frameworks, hosts, physical devices or screen readers.
- `npm run bench:search` repeats the offline search benchmark. `npm run bench:advice` uses a local model to repeat the ticket comparison.

### Build the color gallery

Use Node.js 22 or later, Python 3.10 or later and the [Python dependencies](tools/requirements.txt). Set up Playwright as above. To browse from source, run the first four lines and open `dist/colors/index.html`.

```sh
python -m pip install -r tools/requirements.txt
npm run colors:baseline
npm run check:colors
npm run colors:preview
npm run test:colors
npm run test:color-special
npm run test:color-interactions
npm run test:site-navigation
npm run test:site-content
npm run test:site-flows
npm run bench:colors -- dev
npm run bench:colors -- holdout
npm run colors:inventory
npm run colors:matrix
npm run colors:captures
npm run test:color-faults
npm run check:site-report
npm run check:site-release
```

To test an extracted package offline, set `DW_COLORS` to its root and run `test:colors`, `test:color-special` and `test:color-interactions`. Run the release checks against the local build with that override unset. Use `npm run colors:matrix -- --fresh` to ignore cached measurements. The [checked results](benchmarks/results/site-colors.json) depend on the browser and environment. Keep the [1.18.0 samples](benchmarks/results/colors-c6.json) separate.

Open `.artifacts/colors/sites/<runtime>/screens/index.html` after `colors:captures`. The command prints the directory. Search by site, ID or interaction state, then choose desktop or mobile. The 648 screenshots show one state per site with Deep Tide, in original, light, dark and restored views. The full palette matrix uses computed styles and interaction checks. `test:site-content` compares 110 artwork samples across both viewport sizes, including the video monitor and translucent timeline thumbnails. Raw images stay local.

Run `npm run colors:inventory` to compare both viewport sizes with the frozen [page and state inventory](benchmarks/fixtures/site-colors.json).

### Maintain original cases

Descriptions live in `library/cases/`. Implementations and checks live in `examples/`. Maintaining the collection requires Python 3.10 or later, [development dependencies](tools/requirements.txt) and Playwright. A skill installation does not require these packages.

```sh
python -m pip install -r tools/requirements.txt
python tools/library.py check
npm run test:library
npm run check:catalog
npm run check:previews
npm run bench:cases
npm run bench:design
python tools/library.py capture .artifacts/review-01 --sites
python tools/library.py verify .artifacts/review-01 --sites
```

`npm run bench:design` recalculates recorded scores. The [experiment guide](benchmarks/README.md) explains how to run a new sample on a local model and rebuild the comparison page.

Use a new directory for each capture. Check browser and font differences, rights and source changes before approval. For a layout revision, use the layout review workflow without `--sites` and supply the affected `--ids`. For a website change, increase the affected versions in `library/extended/sites.json`, regenerate `examples/site.js` using `python tools/extended.py --catalog`, then capture all sites. After reviewing the images, run `python tools/library.py approve .artifacts/review-01 --sites --reviewer NAME`, then verify the captures.

**Preview images.** After approval, run `python tools/previews.py build .artifacts/review-01 --replace-reviewed` to refresh the homepage WebPs using FFmpeg with libwebp. Verify them with `npm run check:previews`. Task images use the [workflow review process](AGENTS.md).

### Rebuild the complete gallery

Run `npm run build:gallery` followed by `npm run check:gallery` to build and compare the ZIP and its SHA-256 file in `dist/`. This requires Node.js 22 or later and Python 3.10 or later. Use `npm run test:collection` for browser checks. Set `DESIGNWEAVE_COLLECTION` to an extracted root to check that copy and `DESIGNWEAVE_GALLERY_ALL=1` to open every site, flagship scenario and spec chapter.

After bumping the project version or changing the approved catalogs or spec sources, run `npm run gallery:refresh`. Review `gallery/data.js` and `gallery/specs/`, check for obsolete assets and refresh the release manifest. Readers can open the source or portable gallery directly.

Read the [product acceptance report](benchmarks/products/README.md) for the 516 journey runs, 86 negative controls and separate replays of 420 earlier checks. `node benchmarks/products/acceptance.mjs` verifies stored receipts. The report explains how to run new browser tests.

### Rebuild archives

For standard archives use Python 3.10 or later with the standard library. Install and test a clean source tree as described above, then run the following commands.

```sh
npm run test:release
npm run build
python tools/release.py --verify
```

The `dist/` directory receives the skill, sites and source ZIPs with `SHA256SUMS.txt`. Compare checksum files after rebuilding from the same sources. In Windows PowerShell use `Get-FileHash -Algorithm SHA256 -Path .\dist\*.zip`.

The compatibility command `build:extended` produces the same `DesignWeave-1.122.2-gallery.zip`. The former task links redirect to the website that owns the workflow.

```sh
npm run check:extended
npm run build:extended
npm run check:extended-pack
npm run test:extended-pack
npm run test:extended-offline
npm run audit:extended -- --all-colors
```

The offline test changes a homepage setting on each site, checks its value in the task and returns to the homepage. It replays the full workflow on desktop and mobile. The audit checks six widths, print, keyboard samples, palette roles and draft preservation. The separate color matrix measures the documented page and state combinations.

For installations that need only the five multi-task products, you can build and verify a smaller package after the standard build. These sites also appear in the full gallery. In the full gallery the return link takes you back to the same card. In the smaller package it opens the local list.

```sh
npm run build:flagships
npm run check:flagships
npm run check:flagship-delivery
npm run test:flagship-rebuild
```

Extract `dist/DesignWeave-1.122.2-flagships.zip` into a fresh folder such as `demo/`. The path `library/flagships/` is reserved for the full gallery. Check its `.zip.sha256` against a trusted copy. From the source root, run `node skills/designweave/scripts/flagships.mjs --verify-gallery "../flagships"` with the actual extracted folder, then open `flagships/index.html`. Keep the entire folder together. Remove a withdrawn gallery from use even after rollback. To replay the viewport and focus checks, run `npm run test:flagship-focus -- "../flagships"`. The [delivery check](benchmarks/flagships/README.md) inspects stored evidence. Add `-- --require-publication` to require an independent trial on this release with a newly sealed task set. It currently exits with code 2.

Use `npm run build:specs` and `npm run check:specs` for the optional `dist/DesignWeave-1.122.2-specs.zip` and its separate `.zip.sha256` file. The packager uses Node.js and Python with the 32 reviewed images in the source tree. Extract the entire archive and open `index.html`. No server, browser driver or installation is needed for reading.

For the optional color gallery, prepare the [color dependencies](#build-the-color-gallery) and the three standard ZIPs first. The color archive has a separate `DesignWeave-1.122.2-colors.sha256`. Its `verification.json` lists the verified state combinations and native mode exclusions.

```sh
npm run build:color-preview
npm run check:color-preview
npm run test:color-package
```

Use verified, extracted source archives for upgrade tests. Run `npm run test:color-upgrade -- "../DesignWeave-1.18.0"` to check the transition from version 1 evidence and `npm run test:color-upgrade -- "../DesignWeave-1.10.0"` to start before color support. Both paths exercise missing and damaged resources, rollback and removal in an isolated project.

The full case pack has its own build and `DesignWeave-cases-1.8.5.sha256`. Use the approved screenshot directory, or replace `.artifacts/review-01` with the extracted root of a trusted case pack containing `previews/`. New screenshots on another system may differ from the approved hashes.

```sh
python tools/build_cases.py build .artifacts/review-01
python tools/build_cases.py verify .artifacts/review-01
npm run test:packs
npm run test:gallery -- dist/DesignWeave-cases-1.8.5
npm run test:bundle -- dist/DesignWeave-cases-1.8.5.zip
```

## Documentation

| Topic | Links |
| --- | --- |
| Sources, licensing and lessons | [Research index](docs/research/README.md) · [Initial four projects](docs/research/01-landscape.md) · [Design tools](docs/research/02-design-skills.md) · [Evaluation tools](docs/research/03-verification.md) · [Case libraries](docs/research/04-case-libraries.md) · [Corporate and SaaS sites](docs/research/05-business-sites.md) · [Production and admin](docs/research/06-production-admin.md) |
| Architecture and verification | [Overview](docs/planning/index.html) · [System design](docs/planning/architecture.html) · [Roadmap](docs/planning/roadmap.html) · [Experiments](docs/planning/evaluation.html) |
| Case library | [Overview](docs/planning/cases/index.html) · [Authoring and format](docs/planning/cases/catalog.html) · [Selection example](docs/planning/cases/selection.html#walkthrough) · [Distribution](docs/planning/cases/roadmap.html) · [Adoption decision](docs/planning/cases/roadmap.html#results) |
| Color system | [Interactive sample](docs/planning/colors/index.html#preview) · [Data model](docs/planning/colors/model.html) · [Lookup and application](docs/planning/colors/workflow.html) · [Milestones](docs/planning/colors/roadmap.html) · [Open-source references](docs/research/07-color-systems.md) |
| Full-site colors | [Scope and interactive comparison](docs/planning/site-colors/index.html) · [Architecture](docs/planning/site-colors/architecture.html) · [65-site migration results](docs/planning/site-colors/coverage.html) · [F0–F7 milestones](docs/planning/site-colors/roadmap.html) · [Baseline measurements](docs/research/09-site-colors.md) |
| Web specs | [Overview](docs/planning/spec/index.html) · [Architecture](docs/planning/spec/architecture.html) · [Sixteen layouts](docs/planning/spec/layouts.html) · [Development and verification](docs/planning/spec/roadmap.html) |
| Automatic specs | [Six scenarios](docs/planning/auto-spec/index.html#start) · [Architecture and diagrams](docs/planning/auto-spec/architecture.html#walkthrough) · [Selection and repairs](docs/planning/auto-spec/rules.html) · [AS0–AS9 acceptance](docs/planning/auto-spec/roadmap.html) · [Local baseline](docs/research/19-auto-spec-baseline.md) |
| Existing-site redesign | [Scope](docs/planning/redesign/index.html) · [Behavior to preserve](docs/planning/redesign/architecture.html#contract) · [Compare three layouts](docs/planning/redesign/preview.html#try) · [Milestones and results](docs/planning/redesign/roadmap.html#results) |
| Design QA | [Five alert examples](docs/planning/qa/index.html#try) · [12 check categories and 8 profiles](docs/planning/qa/rules.html) · [Architecture and repairs](docs/planning/qa/architecture.html) · [Q0–Q9 acceptance](docs/planning/qa/roadmap.html) · [1.45.0 baseline](docs/research/14-design-qa.md) |
| Automatic redesign | [One-request examples](docs/planning/auto-redesign/index.html) · [Architecture](docs/planning/auto-redesign/architecture.html) · [Selection and acceptance](docs/planning/auto-redesign/rules.html) · [A0–A9 and release checks](docs/planning/auto-redesign/roadmap.html) |
| Structural redesign | [Four scenarios](docs/planning/structural-redesign/index.html#try) · [Site map and evidence](docs/planning/structural-redesign/architecture.html) · [Selection across 86 sites and implementation](docs/planning/structural-redesign/selection.html) · [SR0–SR9 and acceptance](docs/planning/structural-redesign/roadmap.html) · [Heading lookup observations](docs/research/26-structural-redesign-baseline.md) |
| Automatic website optimization | [Five outcomes](docs/planning/auto-optimize/index.html#try) · [Architecture](docs/planning/auto-optimize/architecture.html) · [Style and behavior checks](docs/planning/auto-optimize/rules.html) · [OP0–OP9](docs/planning/auto-optimize/roadmap.html) |
| Product upgrades and acceptance for 86 websites | [Six pilot tasks](docs/planning/product-cases/index.html#pilot) · [Data flow and case selection](docs/planning/product-cases/architecture.html) · [All 86 briefs](docs/planning/product-cases/sites.html) · [P0–P9 and acceptance](docs/planning/product-cases/roadmap.html) · [Current observations](docs/research/24-product-case-audit.md) |
| Product cases 2.0 proposal | [Acceptance example and five pilots](docs/planning/product-depth/index.html) · [Task links and Skill selection](docs/planning/product-depth/architecture.html) · [86 websites and 16 specs](docs/planning/product-depth/cases.html) · [PC0–PC9 delivery criteria](docs/planning/product-depth/roadmap.html) · [Current coverage](docs/research/29-product-depth-audit.md) |
| Five flagship sites | [Interactive overview](docs/planning/flagships/index.html) · [25 workflows](docs/planning/flagships/products.html) · [How the skill uses them](docs/planning/flagships/architecture.html) · [G0–G9 and evaluation](docs/planning/flagships/roadmap.html) |
| Flagship research | [12 product repositories](docs/research/15-flagship-products.md) · [5 tools, methods and a local baseline](docs/research/16-flagship-skills.md) |

**Read offline.** Keep the full directory structure and open `docs/planning/index.html` locally. Each of the fourteen guides has four pages and uses local styles. The redesign, Design QA, automatic redesign, flagship, automatic spec, product case, structural redesign, automatic website optimization and product cases 2.0 guides contain interactive illustrations. The [86-site baseline](benchmarks/products/README.md) preserves the observations used to evaluate changes. Open [the gallery](index.html?view=site) to browse all 86 websites together. Each website has one entry, with its tasks available on the site. [Run Design QA](#design-qa) to measure a site and review a repair. [Run the demo](#redesign-an-existing-site) to try the actual site copies. Planning and research documents are in Traditional Chinese. No server or dependencies are needed. If GitHub displays HTML source, download the repository and open it locally. Read the Markdown research notes on GitHub or in your editor.

**Current color support.** The [browser report](benchmarks/results/site-colors.json) covers 382 pages and 391 interaction states on 81 sites, with 120 palettes in two modes at two viewport sizes. 370,800 combinations passed. Filters keeps its native dark state when asked to switch to light in 240 combinations. Palette search scored 60/60 on development queries and 59/60 on held-out queries.

## Contributing and support

Include original sources, dates checked, versions and scope. When reporting tests, provide reproduction steps, environment, failures and limitations. Remove sensitive details. Keep proposals separate from research evidence.

For issue reports, include the version, operating system, host, minimal steps, expected result and observed behavior. Use the repository’s Issues page if enabled. Before changing the skill, read the [maintenance guidelines](AGENTS.md). Preserve tests for both working and known-broken examples.

## License

Original DesignWeave material is available under the [MIT License](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for dependencies and external research sources.
