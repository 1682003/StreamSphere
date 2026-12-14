# Assessment 08 — Media Integrations

## Implemented integration boundaries

| Capability | Implementation | Production status |
|---|---|---|
| Object storage upload authorization | HMAC-signed, five-minute mock URL | Mock only |
| Upload validation | Allowlisted MIME types, filename validation, 5 MB limit | Enforced by API |
| CDN access | Five-minute user-bound signed URL | Mock only |
| Transcoding | Persistent idempotent job record | Queue mock; no worker |
| Payment | INR sandbox checkout transaction | Sandbox mock |
| Payment webhook | HMAC-SHA256 verification and event deduplication | Implemented |
| Email | Persistent notification outbox | Mock; no delivery provider |

## API routes

- POST `/api/v1/integrations/storage/upload-url`
- POST `/api/v1/integrations/cdn/signed-url`
- POST `/api/v1/integrations/transcoding/jobs`
- POST `/api/v1/integrations/payments/checkout`
- POST `/api/v1/integrations/webhooks/payment`
- POST `/api/v1/integrations/notifications/email`

## Security and reliability

- Role-based authorization is enforced on protected integration routes.
- Upload filename, MIME type, and byte-size are validated server-side.
- Signed URLs expire after five minutes.
- Payment and transcoding requests require idempotency keys.
- Reusing an idempotency key with different request data returns HTTP 409.
- Payment webhooks require HMAC-SHA256 signatures.
- Webhook event IDs are unique and processed inside a database transaction.
- Payment rows are locked during webhook processing.
- Duplicate webhook events do not create duplicate subscriptions.
- Secrets are read from environment variables and are not returned by API responses.

## Explicit limitations

This assessment provides integration boundaries and sandbox/mock adapters.
It does not claim a real S3 upload server, real CDN delivery, a transcoding worker,
a real payment processor, or actual email delivery. The mock URLs are not
production media URLs. No real payment credentials or customer payment data
are used.

## Configuration

Optional environment variables:

- `INTEGRATION_SIGNING_SECRET`: at least 32 characters; falls back to `JWT_ACCESS_SECRET`.
- `INTEGRATION_WEBHOOK_SECRET`: at least 32 characters; required for payment webhook acceptance.

Use unique random secrets in non-test environments. Never commit actual secrets.
