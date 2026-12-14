# Git Media Workflow

## Branches

- `main`: stable, reviewed project history.
- `assessment/*`: assessment implementation work.
- `feature/*`: isolated feature work.
- `fix/*`: defect and security fixes.

## Pull request requirements

1. Use a descriptive branch and commit message.
2. Explain the media/schema/processing impact.
3. Identify database migration and compatibility impact.
4. Include automated test results.
5. Review secrets, signed URLs, upload validation and authorization.
6. Update release notes and assessment evidence.
7. Merge only after review and successful required checks.

## Commit convention

- `feat:` new functionality
- `fix:` defect correction
- `test:` automated tests
- `docs:` documentation
- `security:` security hardening
- `chore:` maintenance

## Schema changes

- Never rewrite a released schema version.
- Add a new versioned contract for incompatible changes.
- Explain consumer compatibility and migration strategy.
- Keep processing retries idempotent.

## Protected main branch

Configure in GitHub repository Settings -> Rules -> Rulesets:

- Target branch: `main`
- Require a pull request before merging.
- Require at least one approval where collaborators are available.
- Require status checks after CI is configured.
- Block force pushes.
- Block branch deletion.
- Require conversation resolution.

A solo learner may not be able to obtain an independent approval.
Document that limitation rather than claiming a review occurred.