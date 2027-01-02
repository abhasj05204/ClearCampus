# F07 synthetic performance validation (2027-01-02)

Reproduce with npm run test:auth against disposable PostgreSQL 17; F07_BROWSER=1 adds Playwright. The native harness reports sanitized timing distributions and query plan node/index names only. No real account or institutional data is used.

Observed local run: 129 native functional assertions passed, including 22 academic scope assertions. Five additional concurrent synthetic login operations and five password hash+verify iterations succeeded.

| Workload | Samples | p50 (ms) | p95 (ms) | Max (ms) |
|---|---:|---:|---:|---:|
| HTTP login (mixed results) | 16 | 214.77 | 257.96 | 278.15 |
| HTTP session query | 13 | 6.09 | 10.42 | 98.64 |
| HTTP context/grant operations | 9 | 12.35 | 20.32 | 23.00 |
| Other auth HTTP requests | 50 | 13.54 | 224.05 | 443.10 |
| Scrypt hash and verification pair | 5 | 413.67 | 424.96 | 445.07 |
| Five concurrent logins | 5 | 622.55 | 826.53 | 1028.11 |

Observed EXPLAIN: session lookup uses uq_sessions_1 index; grant lookup uses ix_role_grants_1 bitmap index; small audit table uses sequential scan + sort. The RSS delta was negative because runtime memory was reclaimed; it is not an estimate of peak password hashing consumption. Current scrypt N=32768, r=8, p=3 and maxmem 64 MiB per invocation. Benchmark production capacity and concurrency limits before deployment. These results are not a production SLA; same-user login serialization intentionally prevents race conditions. Dedicated tenant/identity pools currently have at most eight connections each. Test covers concurrent tenant requests and concurrent invitation redemption, not production-scale contention or resilience.
