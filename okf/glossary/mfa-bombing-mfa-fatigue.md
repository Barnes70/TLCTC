---
type: "term"
title: "MFA Bombing / MFA Fatigue"
description: "An authentication bypass technique where an attacker, having obtained valid credentials, repeatedly triggers MFA push notifications to overwhelm the user into accidentally approving one."
resource: "tlctc:term:mfa-bombing-mfa-fatigue"
tags:
  - "glossary"
---
# MFA Bombing / MFA Fatigue

An authentication bypass technique where an attacker, having obtained valid credentials, repeatedly triggers MFA push notifications to overwhelm the user into accidentally approving one. In TLCTC, this is the sequence `#1 → #9 → #4`:

1. **#1 Abuse of Functions:** Repeatedly triggering legitimate MFA challenge requests (abusing intended functionality, not a code flaw)
2. **#9 Social Engineering:** Psychologically manipulating the user through fatigue/annoyance into approving a request
3. **#4 Identity Theft:** The completed authentication as the victim

Where only the approval and the login are evidenced, the path is `#9 → #4`. The password presentation that triggers each prompt is not a `#4` step of its own: authentication is incomplete until the approval, so it records no System Risk Event (successes only, since v2.6). Editions before v2.6 showed the pattern as `#4 → #1 → #9 → #4`. Prompts that nobody approves are attempts and no path steps.

This example demonstrates how TLCTC decomposes a single "buzzword attack" into its constituent generic vulnerabilities.

**Reference:** V1.9.1 §Attack Path Notation (MFA Bombing Example)

See also: Identity Theft (#4), Abuse of Functions (#1), Social Engineering (#9)
