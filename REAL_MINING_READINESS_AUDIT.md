# SoloMine Cloud — Real Mining Readiness Audit

Date: 2026-12-18
Repository reviewed: `msylan881-a11/solomine-cloud-backend`
Scope: Read-only review of the current `main` branch. This report is added on a separate audit branch; production code and deployment are unchanged.

## Executive summary

**Current backend is a prototype/demo, not a verified real cloud-mining service.** It has no mining hardware telemetry, pool integration, proof-of-work share accounting, verified payout ingestion, or blockchain withdrawal flow. The displayed mining status is hard-coded and deposit approval only changes a user-recorded hashrate value.

Do not accept customer deposits or represent balances/hashrate as real until the remediation and verification steps below are completed.

## Findings

### Critical — Admin actions trust a caller-supplied email
Routes `POST /api/deposit/approve` and `POST /api/deposit/reject` accept `adminEmail` from request JSON and compare it to allowed email strings. This is not authentication; any caller can impersonate the admin and approve/reject requests.

**Remediation:** real admin authentication, server-side role authorization, secure session/JWT handling, MFA for privileged actions, and audit logging. Never authorize based on an email supplied in the request body.

### Critical — Hard-coded plaintext master password
The default user record includes a plaintext password in `server.js`. Anyone with repository access or the deployed source bundle may obtain it.

**Remediation:** remove all hard-coded credentials; provision users through a secure setup process; store Argon2id/bcrypt password hashes; rotate any credential that was ever deployed.

### Critical — Public deposit listing
`GET /api/deposit/all` returns the full deposit array without authentication or admin authorization. This can disclose user/payment data.

**Remediation:** require authenticated admin role; return only necessary fields; paginate and redact sensitive transaction/user data.

### High — Login implementation is unsafe
Login compares plaintext passwords, has no rate limiting by IP/account at the service layer, and can delete the user record after repeated failures. It also assumes `req.body.email` exists before calling `toLowerCase()`.

**Remediation:** hashed passwords, schema validation, generic auth errors, rate limiting, safe temporary lockout, monitoring, and never delete accounts as a brute-force response.

### High — Mining status is hard-coded
`GET /api/mining/status` returns a fixed hardware description and `2,650 GH/s` regardless of real hardware or pool state.

**Remediation:** remove these claims. Show `UNVERIFIED / OFFLINE` until a trusted adapter supplies timestamped pool/worker metrics, accepted/rejected shares, and source identity.

### High — Deposit approval creates fictitious hashrate
Admin approval increments `user.hashPowers` and `activePlans`; it does not verify a payment on-chain or purchase/allocate real mining capacity. The response claims a Bybit payment was confirmed without a server-side integration.

**Remediation:** deposit state machine with pending/verified/rejected statuses; verify payment independently using provider API or blockchain explorer; separate payments from mining capacity; capacity allocation must reference real hardware/provider contracts and measured output.

### High — JSON file is not a safe financial ledger
The service writes the entire database synchronously to a JSON file. This has concurrency, durability, backup, validation, and auditability problems. The default Render disk configuration is not proof of a production-grade financial database.

**Remediation:** PostgreSQL transactions, immutable double-entry ledger, idempotency keys, database migrations, backups, reconciliation, and append-only audit trail.

### Medium — Broad CORS and missing request controls
The service uses `cors()` with default broad behavior and has no visible request-size, schema, or security-header controls.

**Remediation:** explicit allowed origins, Helmet, bounded JSON body size, input validation, structured logging, and API versioning.

## Real-mining architecture required

1. **Real capacity:** own/leased ASIC equipment or a documented third-party mining provider. Cloud hosting alone does not supply Bitcoin mining capacity.
2. **Pool adapter:** integrate a supported pool API/Stratum worker reporting, with API credentials stored as server-side secrets.
3. **Verified metrics:** worker status, accepted/rejected shares, measured hashrate over defined windows, pool source and last-update time.
4. **Reward reconciliation:** ingest pool payouts and verify transaction IDs against the relevant blockchain; do not derive customer balances from timers or frontend code.
5. **Ledger:** store confirmed rewards, fees, adjustments and withdrawals as immutable ledger entries; display available, pending and paid balances separately.
6. **Withdrawals:** authenticated requests, risk checks, server-side signing/custody policy, idempotency, transaction broadcast and on-chain confirmation. Never ask users for seed phrases.
7. **Frontend:** remove simulated/random mining events and label any demo data clearly. Keep dashboard UI but bind it only to verified backend responses.
8. **Operations/legal:** disclose mining source, fees, payout rules, risks, service jurisdiction, and customer terms before accepting deposits.

## Safe implementation order

- Phase 0: disable deposit/withdrawal and fake mining claims; preserve demo data only with clear DEMO labels.
- Phase 1: authentication, roles, PostgreSQL, ledger, audit log, API validation and tests.
- Phase 2: read-only pool/hardware adapter and metric provenance.
- Phase 3: reward ingestion and reconciliation with testnet/staging first.
- Phase 4: controlled real payouts after independent security and operational review.

## Acceptance criteria

- No hard-coded credentials or admin-email authorization.
- Unauthenticated callers cannot access user/deposit records or mutate payment/mining state.
- Dashboard has no random/timer-generated earnings.
- Every displayed hashrate includes a real source and timestamp.
- Every credited reward maps to a reconciled pool payout or verified mining allocation.
- Every withdrawal has an auditable state and, when paid, a blockchain transaction ID.
- Automated tests cover auth, authorization, deposit verification, ledger invariants, idempotency and withdrawal states.

