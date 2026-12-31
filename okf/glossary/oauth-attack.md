---
type: "term"
title: "OAuth Attack"
description: "A commonly used but imprecise term that conflates multiple distinct attack mechanisms targeting OAuth implementations."
resource: "tlctc:term:oauth-attack"
tags:
  - "glossary"
---
# OAuth Attack

A commonly used but imprecise term that conflates multiple distinct attack mechanisms targeting OAuth implementations. In TLCTC, the framework's precision requirement reveals that "OAuth attack" must be decomposed into its specific mechanism:

- **Misconfigured redirect_uri:** `#1 Abuse of Functions` (abusing legitimate OAuth functionality via configuration)
- **XSS stealing OAuth tokens:** `#2 Exploiting Server` or `#3 Exploiting Client` → `#7 Malware` (the script executes) → `#4 Identity Theft` (the token is used)
- **Phishing OAuth consent:** `#9.1 + [DRE: If]` → `#1 Abuse of Functions` *(v2.9)*: the app acts under its own identity, so nobody is impersonated. Where the attacker obtains and presents the person's own token, for example in device code phishing, it is `#9.1 → #4`
- **Authorization code injection:** `#1` (if design abuse) or `#2` (if server-side validation flaw)

This decomposition is not creating ambiguity — it is exposing the security industry's imprecise terminology and enabling more targeted control implementation.

**Reference:** V1.9.1 §F (Industry Term Decomposition)

See also: Identity Theft (#4), Abuse of Functions (#1), Exploiting Client (#3)
