---
type: "cluster"
title: "#1 Abuse of Functions"
description: "An attacker abuses the logic or scope of existing, legitimate software functions for malicious purposes without exploiting a code flaw."
resource: "tlctc:cluster:#1"
tags:
  - "taxonomy"
  - "cluster"
  - "internal"
strategic_id: "#1"
operational_root_id: "TLCTC-01.00"
generic_vulnerability: "The inherent trust, scope, and complexity designed into software functionality and configuration."
topology: "internal"
---
# #1 Abuse of Functions

**Definition:** An attacker abuses the logic or scope of existing, legitimate software functions for malicious purposes without exploiting a code flaw.

**Scope:** Manipulation of legitimate software capabilities—features, APIs, configurations, administrative settings, workflows—through standard interfaces using built-in input types and valid sequences of actions (including configuration changes). The step achieves an attacker advantage **without requiring an implementation flaw**.

**Generic Vulnerability:** The inherent trust, scope, and complexity designed into software functionality and configuration.

**Attacker’s View:** “I abuse a functionality, not a coding issue.”

**Developer’s View:** “I must understand and constrain the functional domain of my code. Every feature and configuration surface needs explicit boundaries and misuse assumptions.”

**Boundary Tests (normative):**

- If an implementation flaw is required → #2 or #3.
- If this step enables execution of Foreign Executable Content (FEC, see #7) → record #1 for enablement and `→ #7` for execution (`#1 → #7`).
- If the step is primarily the use/presentation of a credential to act as another identity → #4.
- If the step abuses a designed enrolment/registration function to obtain an identity or permissions outside its intended population or scope → #1; subsequent authentication as self is not a #4 step (R-CRED).
- Natural-language instructions to a model or agent — prompt injection (direct or indirect), jailbreaks, RAG or context poisoning, agent tool abuse — are #1: the model's designed function acting on input it was designed to accept, no implementation flaw, no FEC.
- If the agent then executes code or commands whose content the attacker controls, including code it generated at the attacker's instruction → `#1 → #7` (R-EXEC); a flaw in the model-serving or agent software → #2/#3 (R-ROLE); a subverted third-party model, dataset or tool → #10 at the TAE.

**Topology:** Internal.

---

# Schema

- **Strategic ID:** #1
- **Operational root:** TLCTC-01.00
- **Generic vulnerability:** The inherent trust, scope, and complexity designed into software functionality and configuration.
- **Topology:** internal

# Relationships

- Governing axioms: [Axiom III](/axioms/axiom-iii.md), [Axiom VI](/axioms/axiom-vi.md), [Axiom VII](/axioms/axiom-vii.md)
- Classification rules: see [/rules/index.md](/rules/index.md)
- Control objectives: [/controls/cluster-1.md](/controls/cluster-1.md)
- Mapped techniques: [ATT&CK](/mappings/attack/cluster-1.md) · [CWE](/mappings/cwe/cluster-1.md) · [Sigma](/mappings/sigma/cluster-1.md)
