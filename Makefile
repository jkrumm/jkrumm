# The profile repo: a README that scripts/profile.ts rewrites daily from jkrumm.com/projects.json.
# Nothing deploys: the README on the default branch is what GitHub shows on the profile.
# Every target ends in a one-line verdict.
.DEFAULT_GOAL := help
.PHONY: help check deploy verify version

help: ## List targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | sed -E 's/:.*## /\t/'

check: ## Offline: the script's tests, then the first line and both markers of README.md
	@bun test scripts/
	@bun scripts/profile.ts --check

deploy: ## Nothing to deploy: a push to master is what the profile shows
	@echo "deploy: nothing deployed from here; the README on master is the profile"

verify: ## Read-only: profile.yml is active and its last run succeeded
	@s=$$(gh api repos/jkrumm/jkrumm/actions/workflows/profile.yml --jq .state); \
	[ "$$s" = active ] || { echo "verify: the profile workflow is '$$s'"; exit 1; }
	@r=$$(gh run list --repo jkrumm/jkrumm --workflow profile.yml --limit 1 --json conclusion --jq '.[0].conclusion'); \
	[ "$$r" = success ] && echo "verify: the workflow is active and its last run succeeded" || { echo "verify: the last profile run is '$$r'"; exit 1; }

version: ## Print the checked-out commit sha (nothing is deployed from here)
	@git rev-parse HEAD
