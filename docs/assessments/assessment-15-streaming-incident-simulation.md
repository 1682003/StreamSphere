# Assessment 15 — Streaming Incident Simulation

## Incident scenarios

1. Media-processing service outage.
2. Recovery of media-processing service.
3. Frontend/backend/media/proxy health and latency baseline.
4. Subscription entitlement mismatch and playback interruption:
   investigate through existing playback authorization tests and logs.
5. CDN/storage degradation:
   document as a provider-level scenario because current integrations are mocks.

## Safe execution

Run baseline:
`powershell -ExecutionPolicy Bypass -File .\scripts\incidents\simulate-streaming-incident.ps1 -Scenario baseline`

Simulate media outage:
`powershell -ExecutionPolicy Bypass -File .\scripts\incidents\simulate-streaming-incident.ps1 -Scenario media-outage`

Restore media service:
`powershell -ExecutionPolicy Bypass -File .\scripts\incidents\simulate-streaming-incident.ps1 -Scenario recovery`

Measure local endpoint latency:
`powershell -ExecutionPolicy Bypass -File .\scripts\incidents\simulate-streaming-incident.ps1 -Scenario latency`

The outage scenario stops only media-processing. Recovery must be executed
immediately after the outage test. PostgreSQL, Redis, persistent volumes and
user data are not intentionally modified.

## Response procedure

- Detect: inspect health endpoints, container health and logs.
- Triage: identify affected service and distinguish application failure
  from dependency/provider failure.
- Contain: isolate the affected service; do not delete data or volumes.
- Recover: restart the affected service and verify health.
- Validate: verify frontend, backend, media service and playback authorization.
- Record: preserve timestamps, HTTP statuses, logs and recovery observations.

## Limitations

CDN latency, object-storage outage and real payment-provider incidents cannot
be faithfully simulated because integrations are mock/sandbox implementations.
No production traffic, real subscribers or real payment data are involved.
## Execution outcome

Controlled media-processing outage and recovery were executed. Post-recovery frontend, backend, media and proxy checks returned HTTP 200. PostgreSQL and Redis remained healthy. Backend and Python regression suites were executed. See docs/evidence/assessment-15 for recorded results.

