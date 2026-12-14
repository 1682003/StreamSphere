# Assessment 03 - Media Database

## Objective

Provide persistent relational storage for streaming content, accounts, subscriptions, playback and integration workflows.

## Implementation

PostgreSQL is the primary relational database. Database schema migrations are maintained in `backend/`.

The migration workflow is invoked using:

`npm run db:migrate`

Run this command from the backend directory with the required database environment variables configured.

## Data responsibilities

The application database supports the platform's relational records, including:

- User and authentication records.
- Content and media asset metadata.
- Subscription and entitlement records.
- Playback sessions and watch history.
- Integration and webhook processing records.
- Notification and job-related records.

The exact schema is defined by the SQL migrations. This document does not replace those migration definitions.

## Deployment

The Docker deployment uses PostgreSQL 16 with a named persistent volume. PostgreSQL is attached to the internal data network.

The Docker database uses its configured host mapping and remains separate from the local PostgreSQL data directory.

## Verification

Migration execution and database-related backend regression results are recorded in the assessment evidence directories.

Relevant evidence:
- `docs/evidence/assessment-04/`
- `docs/evidence/assessment-09/`
- `docs/evidence/assessment-12/`

## Operational considerations

- Preserve database volumes during routine service maintenance.
- Keep credentials outside source control.
- Backups require encryption and off-host retention.
- A backup file alone does not prove successful restoration.
- Restore testing and recovery objectives remain operational requirements.