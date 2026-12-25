# jkrumm

The GitHub profile README of jkrumm. `scripts/profile.ts` rewrites the block between `<!-- projects:start -->` and `<!-- projects:end -->` daily from https://jkrumm.com/projects.json (workflow `profile.yml`, 06:23 UTC, after the mini's 05:50 job that refreshes the record). Nothing deploys: the README on master is the profile.

- Line 1 and the two markers are fixed; `make check` fails when either moves. Everything between the markers is generated: edit `scripts/profile.ts`, never the block, or the next run overwrites it.
- Every project is one table row, in the record's order (products by state, the stack top down: `ordered()` in jkrumm.com's `src/data/registry/read.ts`); "designed with" and "shipped with" come from the record's `uses` and the `VERB` map. A release's date and note come from the project's GitHub Release (tag `v<version>`, `<version>` or `<repo>@<version>`), and a project without one has no line under "Recent releases".
- The paragraph under line 1 is written by hand. No sentence starts with "I", and no diagram stands above the projects (his words).
- `make check` is offline (`bun test scripts/`, `bun scripts/profile.ts --check`). Run the rewrite by hand with `bun scripts/profile.ts`; `PROFILE_PROJECTS_URL` points it at another record.
- The workflow commits with `[skip ci]`. A stale README means the last `profile.yml` run failed, or the repo went 60 days without activity and GitHub paused the schedule: run `gh workflow run profile.yml --repo jkrumm/jkrumm`. No keep-alive commit. `make verify` fails on either.
- Pins: Bun in `.bun-version`, actions by commit sha with the version in a comment.
- Pushes go straight to master (`project.yaml`: `ship: push`); CI runs after the push.
