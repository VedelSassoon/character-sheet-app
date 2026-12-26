# ADR-0016: OpenTelemetry with a capped telemetry budget

- **Status:** Accepted
- **Date:** 2026-12-26

## Context and problem statement

Production issues must be diagnosable end to end (NFR-OBS-1) without ingestion costs beyond the free allowance.

## Decision drivers

- Vendor-neutral instrumentation
- Correlation from browser to database
- A hard cost ceiling
- No personal data in telemetry

## Considered options

1. OpenTelemetry SDK with the Azure Monitor exporter to workspace-based Application Insights
2. The classic Application Insights SDK
3. A third-party observability service

## Decision outcome

Chosen option: **OpenTelemetry → Application Insights**, because the instrumentation is portable and Azure-native storage is within the free allowance.

**Instrumentation**
- `Azure.Monitor.OpenTelemetry.AspNetCore` and the shared `ServiceDefaults`.
- W3C `traceparent` header from the web client.

**Cost controls**
- A Log Analytics daily cap (about 0.15 GB/day).
- Trace sampling.
- Log levels: `Information` for `Game.*`, `Warning` for framework categories.

**Privacy:** never log tokens, emails or bodies. Log `UserId` only.

**Monitoring:** no synthetic monitors against data endpoints.

### Consequences

- Good, because the same telemetry appears in the local Aspire dashboard and in production.
- Bad, because telemetry stops for the rest of the day when the cap is reached.

### Confirmation

- Terraform sets the daily cap.
- A logging test checks that the redaction rules hold.
