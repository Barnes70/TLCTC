---
type: "attack-path"
title: "UBIQUITI-BEC-2015"
description: "Business Email Compromise (BEC) attack on Ubiquiti Networks, June 2015."
resource: "tlctc:attack-path:ubiquiti-bec-2015"
tags:
  - "attack-path"
  - "TLCTC-09.20"
  - "confidence-high"
timestamp: "2026-03-20T00:00:00Z"
tlctc_version: "2.9"
---
# UBIQUITI-BEC-2015

## Attack path

```
TLCTC-09.20 ||[human][@External→@Ubiquiti]|| + [DRE: If]
```

# Schema

| Step | Cluster | Boundary | Δt→next | DRE |
|---|---|---|---|---|
| s1-executive-impersonation | [TLCTC-09.20](/clusters/cluster-TLCTC-09.20.md) | \|\|[human][@External→@Ubiquiti]\|\| |  | If |

## Step notes

- **s1-executive-impersonation:** Attacker sent emails impersonating Ubiquiti senior executives and external entities, requesting urgent wire transfers to overseas accounts. Used spoofed email addresses or lookalike domains to create the appearance of legitimate executive communication. #9 Social Engineering: the generic vulnerability is human psychological susceptibility — authority bias (impersonating C-suite executives), urgency (framing requests as time-sensitive), and trust in email as an authentic communication channel. The boundary crossing is via the human context: the attacker manipulates the employees' perception of the communication's source. No technical system was compromised — the attack is entirely against human judgment. V2.5 R-SCOPE: this is the only Attack-row step in the incident. The wire transfer that followed was carried out by the deceived employees and is no step of its own. v2.9: for #9 the R-SCOPE questions are asked about the attacker, not about the deceived person. The step is complete when the employees order the payments. DRE: If, because the orders claim a free decision that was obtained by deception; see metadata notes.

# Citations

Business Email Compromise (BEC) attack on Ubiquiti Networks, June 2015. Attackers impersonated Ubiquiti executives and third-party entities via email, tricking finance department employees into making fraudulent wire transfers totaling $46.7M to overseas accounts ($14.9M later recovered). No malware, no system exploitation — purely social engineering combined with abuse of legitimate financial processes. Attack path: #9.2 ||[human][@External→@Ubiquiti]|| + [DRE: If] + [BRE: Fraudulent transfers]. V2.5 R-SCOPE determination (2026-09-09): the record previously carried a second step, #1, for the wire transfer itself. That step has been removed. The transfer was performed by the deceived finance employees, who were entitled to operate the payment system and did not intend the fraudulent outcome; question 2 of the cause-side partition places that action in Error in Use — operational risk, no cluster. It also produced no System Risk Event: the banking systems obeyed and did not fail, so there is no system-altitude event to record as a step. The attacker never touched the payment system, so no Attack-row action occurred there. The deception is the whole of the attack. Correction (2026-12-30): the [DRE: I] recorded here until now has been removed. The payment orders were genuine and given by entitled employees; booking a genuine payment is not a Data Risk Event. The loss is a business risk event. Sources: Ubiquiti Networks SEC 10-Q filing (August 2015), FBI IC3 BEC advisories, Krebs on Security reporting. v2.6 requalification (2026-09-23): checked against the v2.6 changes - #10 subversion test (planting counts as subversion), federation (#4 unless the identity provider was subverted), successes only, the data-vs-code boundary and the R-SPECIFIC consolidation - classification unchanged. v2.9 reclassification (2026-12-31): #9 has two bridges since v2.9. This step is #9.2 (TLCTC-09.20), bridge into fraud or extortion, because the deceived employees ordered the payments themselves and opened no system to the attacker. The case therefore counts as fraud, not as a cyber incident. The step carries [DRE: If]: the payment orders claim the free decision of the people who gave them, and that decision was not there. This replaces the correction of 2026-12-30, which recorded no data event. The booking of the payment is still not a data event; the loss is the business risk event (BRE-FIN.11 in a TLCTC+ record).
