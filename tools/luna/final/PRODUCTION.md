# Production Control — initial integration
One controller, no new agent or runtime. Run from repository root.

- LC01: state (live SHA/hash + project state); LC02: errors.json and doctor; LC03–04: plan/run paths -> conservative test domains; LC05: source audit and actual hero runtime capture; LC06: asset lookup and existing manifest check (not complete usage graph); LC07: hero evidence report, acceptance stays pending; LC08: visual compare delegates to existing kit; LC09: build executes existing generators; LC10: doctor reads supplied logs; LC11: benchmark delegates to existing measured-only comparator; LC12: production.py entrypoint.

Commands:
    python tools/luna/final/production.py selftest
    python tools/luna/final/production.py state
    python tools/luna/final/production.py plan --base HEAD^ --head HEAD
    python tools/luna/final/production.py run --base HEAD^ --head HEAD --browser
    python tools/luna/final/production.py doctor /tmp/action.log
    python tools/luna/final/production.py build
    python tools/luna/final/production.py audit runtime
    python tools/luna/final/production.py audit visual compare before.png after.png --output /tmp/review.png

Use tools/game-production/README.md for scoped installation, contact sheets, crop/atlas/FFmpeg. Do not replace runtime or regenerate art. No hidden automatic push or Cloud. Record run results and error IDs; a test failure blocks claiming completion, not unrelated edits. Full historical regression remains available; explicit [full-ci] only at milestone. Manual Web Review for current branch. Screenshot metrics do not establish beauty. Current hero production acceptance is pending. Dependency classification is path-based and conservative, not a full JS dependency graph; unknown files route integration. Asset usage graph and automatic CI log retrieval remain future work. Actual gameplay code and canonical HTML are unchanged in this control integration.

The CI quick job now chooses hero-only or control-only scopes when safe; all unknown/mixed runtime scopes retain broad quick coverage. The hero path runs 12 desktop tabs, live runtime coverage and CL-P4, including the production roster. Current commit's browser proof is still required. Existing full regression retained. No claim of complete dependency graph or visual quality.
