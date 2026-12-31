---
type: "term"
title: "Identity Theft (#4)"
description: "A threat cluster where an attacker presents or uses authentication credentials (passwords, tokens, keys, session identifiers, biometrics) they do not authentically control to impersonate a legitimate identity (human or technical)."
resource: "tlctc:term:identity-theft-4"
tags:
  - "glossary"
---
# Identity Theft (#4)

A threat cluster where an attacker presents or uses authentication credentials (passwords, tokens, keys, session identifiers, biometrics) they do not authentically control to impersonate a legitimate identity (human or technical). The generic vulnerability is insufficient binding, at the point of authentication, between a presented credential and the authentic holder of the identity it claims. Credential storage and transmission are prevention controls that reduce acquisition; acquisition-side failures classify to the enabling cluster (#2/#5/#7/#8), not to #4.

**Critical distinction:** Credentials have dual operational nature:

- **Acquisition/Exposure:** When credentials are obtained through another cluster (e.g., #2 SQL injection, #5 MitM, #7 keylogger, #9 Phishing), map to the enabling cluster (Loss of Confidentiality consequence)
- **Use/Application:** The subsequent *use* of acquired credentials to authenticate as an identity other than the presenter's own—regardless of acquisition method—always maps to #4 Identity Theft (Loss of Control / system compromise event)

Non-Overlap Rule: Credential acquisition maps to the enabling threat cluster; presenting a credential as an identity other than the presenter's own always maps to #4.

**Peer authenticity *(v2.8)*:** certificate validation, chain of trust, hostname matching and expiry or revocation checking bind a presented identity to its authentic holder, so they are identity binding under `#4` (core Appendix A, C1). A check missing or weak by design is `#4`; a designed check broken in code is `#2`/`#3`, then `#4` at the presentation (R-CRED). Accepting a forged certificate as the server is a `#4` step; reading the traffic that follows is `#5` (R-MITM).

**Related reading:** [AD → Domain Admin → Ransomware cascade](https://www.tlctc.net/ad-ransomware-tlctc-cascade.html), [CVE-2026-35414: 15-year-old OpenSSH cert flaw](https://www.tlctc.net/cve-2026-35414.html), [CrowdStrike 2025 Global Threat Report — TLCTC](https://www.tlctc.net/tlctc-crowdstrike-2025-report.html), [CrowdStrike 2025 Threat Hunting Report — TLCTC](https://www.tlctc.net/tlctc-crowdstrike-2025-threat-report.html), [Verizon DBIR 2025 — TLCTC](https://www.tlctc.net/tlctc-dbir-2025.html), [MFA bypass attacks through the TLCTC lens](https://www.tlctc.net/blog-MFAbypass.html)
