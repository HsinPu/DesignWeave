# DesignWeave

English · [繁體中文](README.zh-TW.md) · [1.122.2](CHANGELOG.md) · [MIT](LICENSE)

DesignWeave is a frontend design skill for coding assistants. Use it to build a working interface, compare redesigns, or check whether a change broke an existing task.

> $designweave Redesign the server list for mobile. If a reading is missing, show “No data” instead of zero. Let me retry without losing my selection. Keep the desktop layout unchanged.

[![Beacon dashboard showing nine servers across three locations](examples/previews/beacon-desktop.webp)](examples/previews/beacon-desktop.webp)

[Beacon on mobile](examples/previews/beacon-mobile.webp) · [Login screen](examples/previews/cove-desktop.webp) · [Video editor](library/flagships/cut/previews/mobile.webp)

## Try the examples offline

Download the repository as a ZIP, extract it, and open the top-level [index.html](index.html) in a browser. GitHub shows the source. The gallery runs without a server or an installed skill.

Explore **86 interactive sites**, [16 HTML specs](gallery/specs/index.html) and **120 color palettes**. In [Beacon](examples/beacon/index.html), select a host, complete a shift handoff and reopen the saved record. The examples use simulated data and services.

## Install in a project

With Node.js 22 or later, run these commands from the DesignWeave directory. Replace `../my-project` with the path to your existing project.

```sh
node tools/install.mjs install "../my-project"
node tools/install.mjs status "../my-project"
```

You can also copy [skills/designweave](skills/designweave) to `.agents/skills/designweave` in your project. Back up any existing copy first. Check that `.agents/skills/designweave/SKILL.md` exists, then start a new session in a compatible assistant such as Codex.

## What to ask your assistant

| Task | Example prompt |
| --- | --- |
| [Build a page](skills/designweave/references/create.md) | `$designweave Build a ticket booking page. Keep my seat selection when I go back to change the ticket count.` |
| [Review without edits](skills/designweave/references/qa.md) | `$designweave Check whether I can finish checkout with a keyboard. Report where focus gets stuck. Don't edit files.` |
| [Compare redesigns](skills/designweave/references/redesign.md) | `$designweave Show three working mobile layouts for dispatchers. Use copies and keep the original site intact.` |
| [Write a spec](skills/designweave/references/spec-writing.md) | `$designweave Write an offline HTML spec for checkout. Include payment failure, retry and acceptance criteria.` |

Browser checks require browser access. [Automatic optimization](skills/designweave/references/auto-optimize.md) preserves the existing style and works on a copy for ordinary projects. Review the comparison and any untested flows before applying changes. See [evaluation results](docs/research/28-auto-optimization-evaluation.md).

[Skill guide](skills/designweave/SKILL.md) · [Colors](skills/designweave/references/colors.md) · [Research](docs/research/README.md) · [Roadmap (offline HTML)](docs/planning/index.html) · [Third-party notices](THIRD_PARTY_NOTICES.md)

<details>
<summary>Browse desktop and mobile screenshots for 81 sites</summary>

**Monitoring**

- [Beacon · Server fleet](examples/beacon/index.html) · [Desktop](examples/previews/beacon-desktop.webp) · [Mobile](examples/previews/beacon-mobile.webp)
- [Hostline · Host comparison](examples/hostline/index.html) · [Desktop](examples/previews/hostline-desktop.webp) · [Mobile](examples/previews/hostline-mobile.webp)
- [RACKBAY · Rack inspection](examples/rackbay/index.html) · [Desktop](examples/previews/rackbay-desktop.webp) · [Mobile](examples/previews/rackbay-mobile.webp)
- [Meshview · Network map](examples/meshview/index.html) · [Desktop](examples/previews/meshview-desktop.webp) · [Mobile](examples/previews/meshview-mobile.webp)
- [greenbar · GPU cluster](examples/greenbar/index.html) · [Desktop](examples/previews/greenbar-desktop.webp) · [Mobile](examples/previews/greenbar-mobile.webp)

**Sign-in**

- [Cove · Member login](examples/cove/index.html) · [Desktop](examples/previews/cove-desktop.webp) · [Mobile](examples/previews/cove-mobile.webp)
- [Keyring · Passkeys](examples/keyring/index.html) · [Desktop](examples/previews/keyring-desktop.webp) · [Mobile](examples/previews/keyring-mobile.webp)
- [Daypost · Email codes](examples/daypost/index.html) · [Desktop](examples/previews/daypost-desktop.webp) · [Mobile](examples/previews/daypost-mobile.webp)
- [Portico · Company sign-in](examples/portal/index.html) · [Desktop](examples/previews/portal-desktop.webp) · [Mobile](examples/previews/portal-mobile.webp)
- [Hearth · Family reading](examples/hearth/index.html) · [Desktop](examples/previews/hearth-desktop.webp) · [Mobile](examples/previews/hearth-mobile.webp)

**Media production**

- [Chroma · Color grading](examples/chroma/index.html) · [Desktop](examples/previews/chroma-desktop.webp) · [Mobile](examples/previews/chroma-mobile.webp)
- [Subtext · Bilingual subtitles](examples/subtext/index.html) · [Desktop](examples/previews/subtext-desktop.webp) · [Mobile](examples/previews/subtext-mobile.webp)
- [Aircut · Podcast editing](examples/aircut/index.html) · [Desktop](examples/previews/aircut-desktop.webp) · [Mobile](examples/previews/aircut-mobile.webp)
- [LUMOS · Stage lighting](examples/lumos/index.html) · [Desktop](examples/previews/lumos-desktop.webp) · [Mobile](examples/previews/lumos-mobile.webp)
- [Renderbay · Render queue](examples/renderbay/index.html) · [Desktop](examples/previews/renderbay-desktop.webp) · [Mobile](examples/previews/renderbay-mobile.webp)
- [Cuecast · Live production](examples/cuecast/index.html) · [Desktop](examples/previews/cuecast-desktop.webp) · [Mobile](examples/previews/cuecast-mobile.webp)
- [Cutline · Video editing](examples/cutline/index.html) · [Desktop](examples/previews/cutline-desktop.webp) · [Mobile](examples/previews/cutline-mobile.webp)
- [Takebook · Storyboards](examples/takebook/index.html) · [Desktop](examples/previews/takebook-desktop.webp) · [Mobile](examples/previews/takebook-mobile.webp)
- [Mixroom · Four-track mixer](examples/mixroom/index.html) · [Desktop](examples/previews/mixroom-desktop.webp) · [Mobile](examples/previews/mixroom-mobile.webp)

**Admin**

- [Expense review](examples/claims/index.html) · [Desktop](examples/previews/claims-desktop.webp) · [Mobile](examples/previews/claims-mobile.webp)
- [City dispatch](examples/dispatch/index.html) · [Desktop](examples/previews/dispatch-desktop.webp) · [Mobile](examples/previews/dispatch-mobile.webp)
- [Bakery point of sale](examples/counter/index.html) · [Desktop](examples/previews/counter-desktop.webp) · [Mobile](examples/previews/counter-mobile.webp)
- [Shiftbook · Staff rota](examples/shiftbook/index.html) · [Desktop](examples/previews/shiftbook-desktop.webp) · [Mobile](examples/previews/shiftbook-mobile.webp)
- [Remit · Reconciliation](examples/remit/index.html) · [Desktop](examples/previews/remit-desktop.webp) · [Mobile](examples/previews/remit-mobile.webp)
- [Stockroom · Inventory](examples/stockroom/index.html) · [Desktop](examples/previews/stockroom-desktop.webp) · [Mobile](examples/previews/stockroom-mobile.webp)
- [Daymark · Venue scheduling](examples/daymark/index.html) · [Desktop](examples/previews/daymark-desktop.webp) · [Mobile](examples/previews/daymark-mobile.webp)
- [Gatehouse · Access control](examples/gatehouse/index.html) · [Desktop](examples/previews/gatehouse-desktop.webp) · [Mobile](examples/previews/gatehouse-mobile.webp)
- [Pulsegrid · Service health](examples/pulsegrid/index.html) · [Desktop](examples/previews/pulsegrid-desktop.webp) · [Mobile](examples/previews/pulsegrid-mobile.webp)

**Corporate**

- [STRATA · Construction](examples/strataworks/index.html) · [Desktop](examples/previews/strataworks-desktop.webp) · [Mobile](examples/previews/strataworks-mobile.webp)
- [Lenslab · Optical modules](examples/lenslab/index.html) · [Desktop](examples/previews/lenslab-desktop.webp) · [Mobile](examples/previews/lenslab-mobile.webp)
- [loopmill · Recycled materials](examples/loopmill/index.html) · [Desktop](examples/previews/loopmill-desktop.webp) · [Mobile](examples/previews/loopmill-mobile.webp)
- [ARC / SPAN · Bridge design](examples/arcspan/index.html) · [Desktop](examples/previews/arcspan-desktop.webp) · [Mobile](examples/previews/arcspan-mobile.webp)
- [Ember & Co. · Coffee supply](examples/roastery/index.html) · [Desktop](examples/previews/roastery-desktop.webp) · [Mobile](examples/previews/roastery-mobile.webp)
- [Aerfield · Wind power](examples/aerfield/index.html) · [Desktop](examples/previews/aerfield-desktop.webp) · [Mobile](examples/previews/aerfield-mobile.webp)
- [Hushform · Office pods](examples/hushform/index.html) · [Desktop](examples/previews/hushform-desktop.webp) · [Mobile](examples/previews/hushform-mobile.webp)
- [Portlane · Freight](examples/portlane/index.html) · [Desktop](examples/previews/portlane-desktop.webp) · [Mobile](examples/previews/portlane-mobile.webp)
- [Margin · Consulting](examples/margin/index.html) · [Desktop](examples/previews/margin-desktop.webp) · [Mobile](examples/previews/margin-mobile.webp)

**SaaS**

- [Dealroom · Sales funnel](examples/dealroom/index.html) · [Desktop](examples/previews/dealroom-desktop.webp) · [Mobile](examples/previews/dealroom-mobile.webp)
- [Slotty · Time zones](examples/slotty/index.html) · [Desktop](examples/previews/slotty-desktop.webp) · [Mobile](examples/previews/slotty-mobile.webp)
- [Ledgerly · Recurring revenue](examples/ledgerly/index.html) · [Desktop](examples/previews/ledgerly-desktop.webp) · [Mobile](examples/previews/ledgerly-mobile.webp)
- [Babelly · Localization](examples/polyglot/index.html) · [Desktop](examples/previews/polyglot-desktop.webp) · [Mobile](examples/previews/polyglot-mobile.webp)
- [Flowkit · Rule designer](examples/flowkit/index.html) · [Desktop](examples/previews/flowkit-desktop.webp) · [Mobile](examples/previews/flowkit-mobile.webp)
- [Relay · Project workspace](examples/relay/index.html) · [Desktop](examples/previews/relay-desktop.webp) · [Mobile](examples/previews/relay-mobile.webp)
- [Signal · Product analytics](examples/signal/index.html) · [Desktop](examples/previews/signal-desktop.webp) · [Mobile](examples/previews/signal-mobile.webp)
- [Sunday · Shared support inbox](examples/sunday/index.html) · [Desktop](examples/previews/sunday-desktop.webp) · [Mobile](examples/previews/sunday-mobile.webp)
- [Foldform · Survey builder](examples/foldform/index.html) · [Desktop](examples/previews/foldform-desktop.webp) · [Mobile](examples/previews/foldform-mobile.webp)

**Lifestyle**

- [Seasonal tea journal](examples/tea-day/index.html) · [Desktop](examples/previews/tea-day-desktop.webp) · [Mobile](examples/previews/tea-day-mobile.webp)
- [stillwood · Furniture](examples/stillwood/index.html) · [Desktop](examples/previews/stillwood-desktop.webp) · [Mobile](examples/previews/stillwood-mobile.webp)
- [Weekend pottery club](examples/clayroom/index.html) · [Desktop](examples/previews/clayroom-desktop.webp) · [Mobile](examples/previews/clayroom-mobile.webp)
- [PEDAL · Sunday cycling](examples/pedal/index.html) · [Desktop](examples/previews/pedal-desktop.webp) · [Mobile](examples/previews/pedal-mobile.webp)
- [Sonata · Chamber concert](examples/sonata/index.html) · [Desktop](examples/previews/sonata-desktop.webp) · [Mobile](examples/previews/sonata-mobile.webp)
- [Tavola · Italian dining](examples/tavola/index.html) · [Desktop](examples/previews/tavola-desktop.webp) · [Mobile](examples/previews/tavola-mobile.webp)
- [Coastal trail planner](examples/wild-coast/index.html) · [Desktop](examples/previews/wild-coast-desktop.webp) · [Mobile](examples/previews/wild-coast-mobile.webp)
- [FORMA · Architecture](examples/forma/index.html) · [Desktop](examples/previews/forma-desktop.webp) · [Mobile](examples/previews/forma-mobile.webp)
- [Island bookshop](examples/paper-isle/index.html) · [Desktop](examples/previews/paper-isle-desktop.webp) · [Mobile](examples/previews/paper-isle-mobile.webp)

**Photography**

- [brine · Surf school](examples/brine/index.html) · [Desktop](examples/previews/brine-desktop.webp) · [Mobile](examples/previews/brine-mobile.webp)
- [Nótt · Aurora workshop](examples/aurora/index.html) · [Desktop](examples/previews/aurora-desktop.webp) · [Mobile](examples/previews/aurora-mobile.webp)
- [Miette · Fragrance](examples/parfum/index.html) · [Desktop](examples/previews/parfum-desktop.webp) · [Mobile](examples/previews/parfum-mobile.webp)
- [DRIFT · Running shoes](examples/drift/index.html) · [Desktop](examples/previews/drift-desktop.webp) · [Mobile](examples/previews/drift-mobile.webp)
- [Orbital · Headphones](examples/orbital/index.html) · [Desktop](examples/previews/orbital-desktop.webp) · [Mobile](examples/previews/orbital-mobile.webp)
- [Forest lodge](examples/mist-lodge/index.html) · [Desktop](examples/previews/mist-lodge-desktop.webp) · [Mobile](examples/previews/mist-lodge-mobile.webp)
- [SUNZIP · Citrus soda](examples/sunzip/index.html) · [Desktop](examples/previews/sunzip-desktop.webp) · [Mobile](examples/previews/sunzip-mobile.webp)
- [Nightwave · Listening room](examples/night-wave/index.html) · [Desktop](examples/previews/night-wave-desktop.webp) · [Mobile](examples/previews/night-wave-mobile.webp)

**Illustration**

- [Kite festival](examples/kite/index.html) · [Desktop](examples/previews/kite-desktop.webp) · [Mobile](examples/previews/kite-mobile.webp)
- [Summer harbor walk](examples/parade/index.html) · [Desktop](examples/previews/parade-desktop.webp) · [Mobile](examples/previews/parade-mobile.webp)
- [Underground music night](examples/soundcheck/index.html) · [Desktop](examples/previews/soundcheck-desktop.webp) · [Mobile](examples/previews/soundcheck-mobile.webp)
- [Seed exchange](examples/sprout/index.html) · [Desktop](examples/previews/sprout-desktop.webp) · [Mobile](examples/previews/sprout-mobile.webp)
- [Moonmail · Lunar post](examples/moonmail/index.html) · [Desktop](examples/previews/moonmail-desktop.webp) · [Mobile](examples/previews/moonmail-mobile.webp)
- [museum](examples/exhibition/index.html) · [Desktop](examples/previews/exhibition-desktop.webp) · [Mobile](examples/previews/exhibition-mobile.webp)
- [Island silhouettes](examples/folio/index.html) · [Desktop](examples/previews/folio-desktop.webp) · [Mobile](examples/previews/folio-mobile.webp)
- [Summer florist](examples/studio/index.html) · [Desktop](examples/previews/studio-desktop.webp) · [Mobile](examples/previews/studio-mobile.webp)
- [ceramics shop](examples/market-cart/index.html) · [Desktop](examples/previews/market-cart-desktop.webp) · [Mobile](examples/previews/market-cart-mobile.webp)

**Workspaces**

- [Sticky · Ideas wall](examples/noteboard/index.html) · [Desktop](examples/previews/noteboard-desktop.webp) · [Mobile](examples/previews/noteboard-mobile.webp)
- [Diffdesk · Copy review](examples/diffdesk/index.html) · [Desktop](examples/previews/diffdesk-desktop.webp) · [Mobile](examples/previews/diffdesk-mobile.webp)
- [Mellow · Weekly habits](examples/habitbox/index.html) · [Desktop](examples/previews/habitbox-desktop.webp) · [Mobile](examples/previews/habitbox-mobile.webp)
- [Pathways · City itinerary](examples/cartograph/index.html) · [Desktop](examples/previews/cartograph-desktop.webp) · [Mobile](examples/previews/cartograph-mobile.webp)
- [Letterly · Mail rules](examples/inbox/index.html) · [Desktop](examples/previews/inbox-desktop.webp) · [Mobile](examples/previews/inbox-mobile.webp)
- [Asset library](examples/file-desk/index.html) · [Desktop](examples/previews/file-desk-desktop.webp) · [Mobile](examples/previews/file-desk-mobile.webp)
- [Activity notebook](examples/assistant/index.html) · [Desktop](examples/previews/assistant-desktop.webp) · [Mobile](examples/previews/assistant-mobile.webp)
- [order dashboard](examples/filters/index.html) · [Desktop](examples/previews/filters-desktop.webp) · [Mobile](examples/previews/filters-mobile.webp)
- [Workspace onboarding](examples/team-setup/index.html) · [Desktop](examples/previews/team-setup-desktop.webp) · [Mobile](examples/previews/team-setup-mobile.webp)

</details>
