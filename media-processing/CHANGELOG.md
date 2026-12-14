# Media Processing Contract History

## 1.0.0 - 2026-12-14

- Introduced a versioned media metadata JSON Schema.
- Defined required metadata fields and bounded values.
- Documented compatibility and schema evolution rules.
- Documented retry-safe processing and explicit schema compatibility expectations.

Implementation note:
This release versions the metadata contract. It does not claim that all existing
processing endpoints enforce this schema until their runtime validators are integrated.