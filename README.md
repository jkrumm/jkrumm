Tech Lead at IU International University · Software Architecture · Agentic Engineering

Building a fully autonomous software factory, with all the pieces within it and all the products it builds. Basalt UI handles the styling, RollHook the deployment. Built alone, beside a tech lead job, and most of it is open source.

<!-- projects:start -->
### Products

| Project&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; | What it is | Now |
|-|-|-|
| **[Free Planning Poker](https://free-planning-poker.com)**<br><sub>[Code](https://github.com/jkrumm/free-planning-poker)</sub> | Straightforward sprint planning poker. No sign-up, unlimited votes.<br><sub>Open a room, share the link, everyone picks a card and all turn at once. Free, open source, no ads.</sub><br><sub>Designed with [Basalt UI](https://basalt-ui.com), shipped with [RollHook](https://rollhook.com)</sub> | **20k**&nbsp;users<br>**173k**&nbsp;estimates<br>v8.5.0 |
| **[ntfy-mac](https://github.com/jkrumm/ntfy-mac)** | Native ntfy client for Mac. Menu bar app, searchable history, and a CLI for scripts and agents.<br><sub>A menu bar app that keeps the stream open, recovers messages missed offline and drops duplicates. A full CLI for scripts and agents.</sub> | v2.5.0 |
| **[RollHook](https://rollhook.com)**<br><sub>[Code](https://github.com/jkrumm/rollhook)</sub> | Rolling zero-downtime Docker Compose deployments.<br><sub>A small service on your own server. The new container must pass its health check before the old one stops. One Go binary, no config file, no account.</sub><br><sub>Designed with [Basalt UI](https://basalt-ui.com)</sub> | v1.37.0 |
| **ShutterFlow** | Photography workflow in one tool: import, cull, back up, publish.<br><sub>A desktop app for people who shoot JPEG plus RAW. Every copy is hash-verified, a culled photo goes to a trash and is never deleted. Free.</sub><br><sub>Designed with [Basalt UI](https://basalt-ui.com), shipped with [RollHook](https://rollhook.com)</sub> | `building` |
| **WeatherOrb** | Global mid-range weather forecast. Multi-model, multi-resolution blend for every weather domain.<br><sub>One forecast for sky and sea, blended from the models of many weather services and weighted by measured error at stations and buoys.</sub><br><sub>Designed with [Basalt UI](https://basalt-ui.com)</sub> | `building` |
| **[Iris](https://github.com/jkrumm/iris)** | Native iPhone and Mac voice dictation for your Hermes agent.<br><sub>Speak a memo, the agent acts on it and reports back. It can ask you questions with options and a deadline.</sub><br><sub>Designed with [Basalt UI](https://basalt-ui.com)</sub> | `personal` |

### Stack

| Project&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; | What it is | Now |
|-|-|-|
| **[Software Factory](https://software-factory.jkrumm.com)**<br><sub>[Code](https://github.com/jkrumm/software-factory)</sub> | Reference software factory with maximal agent autonomy.<br><sub>You plan and decide. Agents build, ship and verify. Code supervises them.</sub><br><sub>Designed with [Basalt UI](https://basalt-ui.com)</sub> | `personal` |
| **[Agent Workflows](https://github.com/jkrumm/agent-workflows)** | Effective OpenCode agent workflows: research, review, observability, briefings, podcasts, writing.<br><sub>About three dozen typed and evaluated workflows behind one CLI, used by Claude Code, chat agents and scheduled jobs alike.</sub> | `personal` |
| **[Basalt UI](https://basalt-ui.com)**<br><sub>[Code](https://github.com/jkrumm/basalt-ui)</sub> | UI framework for agents. Dashboards, docs and landing pages in one design language.<br><sub>Your agent builds them. Skills, rules and lint keep them rock solid. Web today, native desktop and phone are coming.</sub><br><sub>Shipped with [RollHook](https://rollhook.com)</sub> | `beta`<br>v3.93.0 |
| ↳ **[Basalt Draw](https://draw.basalt-ui.com)**<br>&emsp;<sub>[Code](https://github.com/jkrumm/basalt-ui-draw)</sub> | File-first drawing workspace around Excalidraw, in the Basalt look.<br><sub>Open a folder of .excalidraw files in the browser, or draw in the hosted app, where files stay in your browser. A CLI lets an agent read, change, lint and render each drawing.</sub><br><sub>Shipped with [RollHook](https://rollhook.com)</sub> | `beta`<br>v0.4.3 |
| ↳ **[Basalt Obsidian](https://vault.basalt-ui.com)**<br>&emsp;<sub>[Code](https://github.com/jkrumm/basalt-ui-obsidian)</sub> | Obsidian vaults on the web. Framework-free parser plus React reader components.<br><sub>A parser turns a vault folder into notes, resolved wikilinks, backlinks and tags. React components show them with search, in the basalt-ui look. A demo app works offline.</sub> | `beta`<br>v1.4.2 |
| ↳ **[Basalt Server](https://basalt-ui.com)**<br>&emsp;<sub>[Code](https://github.com/jkrumm/basalt-server)</sub> | Highly opinionated Bun and Elysia servers: Effect, OpenTelemetry, test suite, linting.<br><sub>Installed as npm packages. One command starts a server that passes its checks, another audits an existing one.</sub> | v4.7.0 |

### Recent releases

- [Basalt UI v3.93.0](https://github.com/jkrumm/basalt-ui/releases/tag/v3.93.0) · 2027-01-01 · A DataTable can draw the headings and counts of its groups before any row of a group loads, and the page loads a group's rows when the…
- [ntfy-mac v2.5.0](https://github.com/jkrumm/ntfy-mac/releases/tag/v2.5.0) · 2027-01-01 · The menu bar panel says first whether something needs you and lists what is open, with Done and Clear.
- [Basalt Server v4.7.0](https://github.com/jkrumm/basalt-server/releases/tag/basalt-server%404.7.0) · 2026-12-31 · namedToken(name, token) builds a NamedToken from one shared secret. migrateOnStart ends a migration statement that waits more than 10 s…
- [RollHook v1.37.0](https://github.com/jkrumm/rollhook/releases/tag/v1.37.0) · 2026-12-31 · A failed deploy now leads you to its trace, which shows the rollback and how many new containers started.
- [Basalt Obsidian v1.4.2](https://github.com/jkrumm/basalt-ui-obsidian/releases/tag/basalt-ui-obsidian%401.4.2) · 2026-12-25 · VaultNav leaves scrolling to the open note to basalt-ui's Tree: the row is kept clear of the pinned parent folders, and the scroll is no…
<!-- projects:end -->
