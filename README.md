# PrivacyGuard — Intelligent Client-Side PII Detection, Privacy Protection & Data Sanitization Platform

> **Your Data. Your Privacy. Your Control.**  
> **Detect. Protect. Verify. Share Safely.**

PrivacyGuard is a 100% client-side, offline-capable Progressive Web Application (PWA) built with **React, TypeScript, Vite, Tailwind CSS, Lucide React, PapaParse, and Web Workers**. All PII detection, Luhn validation, redaction, privacy verification, live self-tests, and audit report generation happen strictly inside browser volatile memory — zero servers, zero external APIs, zero third-party CDNs, and zero persistent document storage.

---

## Core Capabilities

- **Secured Local Access Gate**: Name & phone validation with volatile Web Crypto SHA-256 session binding and masked display in the UI (`+91 XXXXX X3210`). Credentials never leave browser RAM.
- **Dark Cyber-Aurora Animated UI**: Animated orbiting shield radar, live real-time sanitization preview, ambient cyber telemetry, and live boot/workspace self-diagnostics.
- **Smart PII Detection Engine**:
  - **Mandatory Categories**: Emails, Indian & international phones, IPv4/IPv6 (strict octet & grammar validation), Indian PAN, 12-digit Aadhaar-format candidates, and 13–19 digit payment cards validated with the **Luhn checksum algorithm**.
  - **Configurable Contextual Categories**: Person names (including Unicode combining marks), residential addresses, dates of birth, bank account candidates, IFSC codes, passport identifiers, and employee IDs.
  - Non-blocking execution via Web Workers (`src/workers/scanner.worker.ts`) with deterministic overlap resolution.
- **Three Redaction Modes**:
  1. **Full Masking** (`[REDACTED]` or customizable replacement label)
  2. **Partial Masking** (`XXXXXX3210`, `XXXX-XXXX-XXXX-0366`, `r***@gmail.com`, `AB******4F`)
  3. **Consistent Pseudonymization** (`EMAIL_01`, `PHONE_01`, `PAN_01`, `CARD_01`) with volatile per-category counters
- **TXT & Structure-Safe CSV Processing**:
  - Uses locally bundled PapaParse to preserve column headers, row order, empty cells, delimiters, quoted values, embedded commas, and embedded line breaks.
  - Mitigates CSV formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`) on export with explicit user notification.
- **Redaction Studio**: Synchronized side-by-side comparison, interactive highlights, individual/category selection, undo/redo, rescan, and output re-scan highlighting.
- **Privacy Risk Analyzer & Detection Analytics**: Tiered sensitivity breakdown (`HIGH`, `MEDIUM`, `CONTEXT_DEPENDENT`), duplication ratio, rejected Luhn candidate tracking, and actionable privacy recommendations.
- **Privacy Verification Engine**: Pre-export verification gate (`NOT_SCANNED`, `PROCESSING`, `VERIFICATION_FAILED`, `REVIEW_REQUIRED`, `VERIFIED_WITH_WARNINGS`, `VERIFIED`) that blocks unsafe, stale, or structurally drifted exports.
- **Privacy Audit Reports**: Downloadable privacy-safe JSON and locally generated PDF 1.4 reports containing aggregate metrics only (zero raw PII or mappings).
- **Security Center, Live Self-Tests & Offline PWA**: Real-time client-side engine diagnostics (`src/security/liveSelfTest.ts`), live browser storage audit, prominent **Clear Session** volatile memory cleanup, strict CSP configuration, and static-only Service Worker caching (`public/sw.js`).

---

## Architecture

```text
src/
├── components/       # LoginGate, AnimatedShieldHero, CyberBackgroundLayer, DragDropUpload,
│                     # DetectionHighlightEditor, VerificationBadge, SessionClearModal
├── engine/           # detector.ts, patterns.ts, validators.ts, luhn.ts, classifier.ts,
│                     # overlapResolver.ts, redactor.ts, pseudonymizer.ts
├── fileProcessing/   # txtProcessor.ts, csvProcessor.ts, exportManager.ts
├── hooks/            # usePrivacySession.ts, useDebouncedValue.ts, useOfflineStatus.ts
├── layouts/          # AppLayout.tsx (collapsible sidebar + responsive mobile drawer)
├── pages/            # Dashboard, Scanner, Redaction Studio, Risk Analyzer, Analytics,
│                     # Audit Reports, Security Center, Learning Center, Settings
├── security/         # verifier.ts, liveSelfTest.ts, memoryCleanup.ts, fileValidation.ts,
│                     # securityPolicy.ts, auditReport.ts
├── tests/            # 8 Vitest + React Testing Library test suites (28 automated tests)
├── types/            # Strict TypeScript domain definitions
├── utils/            # crypto.ts, sanitize.ts, sampleData.ts (synthetic only)
└── workers/          # scanner.worker.ts
```

---

## Environment Requirements & Local Setup

- **Node.js**: v20+ or v22 LTS
- **npm**: v10+

```bash
git clone https://github.com/tanmaybhoyar2008/cybersecurity-and-data-privacy.git
cd cybersecurity-and-data-privacy
npm install
npm run dev       # Start local development server
npm test          # Execute all 8 Vitest + React Testing Library test files (28 tests)
npm run lint      # Strict TypeScript check (tsc --noEmit)
npm run build     # Produce static production bundle in dist/
npm run preview   # Preview production bundle locally
```

---

## Static Hosting & Deployment

Because PrivacyGuard has zero backend infrastructure, `dist/` can be deployed directly to any static host:

- **Netlify**: Uses `netlify.toml` and `public/_headers` with strict CSP, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, and `X-Content-Type-Options: nosniff`.
- **Cloudflare Pages**: Uses `public/_headers` automatically. Build command: `npm run build`, output directory: `dist`.
- **Vercel**: Uses `vercel.json` for strict CSP and security headers.
- **GitHub Pages**: Build with `npx vite build --base=/cybersecurity-and-data-privacy/` and publish `dist/`. Note that GitHub Pages does not support custom HTTP response headers; the `<meta http-equiv="Content-Security-Policy">` tag in `index.html` enforces CSP client-side.

---

## Honest Security Boundaries

- Clearing a session releases all JavaScript object references, worker instances, and pseudonym maps for garbage collection, **but browser-managed memory cannot guarantee immediate physical RAM overwriting**.
- A browser web app cannot protect against a compromised OS, keyloggers, screen capture tools, or malicious browser extensions.
- Automated verification confirms that enabled detection rules found no remaining matching patterns; it cannot guarantee 100% absence of unstructured PII.
