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
## Assessment 10 implementation verification

### Metadata schema tests
Automated pytest checks cover:
- JSON schema structure.
- Required media metadata fields.
- Declared field types.
- Media type and processing status enumerations.
- Non-negative duration constraint.
- Unknown-property policy.
- Schema version identification.

These are schema-contract tests. They do not claim full JSON Schema Draft compliance or runtime enforcement by the media-processing API.

### Git workflow evidence
The initial repository baseline is maintained on `main`.
Assessment changes are isolated in `assessment/10-git-media-workflow`.
The feature branch is pushed separately for pull-request review.

### Branch protection limitation
Git branch protection is a GitHub repository setting, not a local Git configuration.
Protection is not considered active until verified in GitHub repository settings.
