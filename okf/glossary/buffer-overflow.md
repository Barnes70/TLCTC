---
type: "term"
title: "Buffer Overflow"
description: "A class of implementation flaw where a program writes data beyond the boundaries of allocated memory, potentially allowing an attacker to execute arbitrary code or crash the application."
resource: "tlctc:term:buffer-overflow"
tags:
  - "glossary"
---
# Buffer Overflow

A class of implementation flaw where a program writes data beyond the boundaries of allocated memory, potentially allowing an attacker to execute arbitrary code or crash the application. In TLCTC: maps to `#2 Exploiting Server` or `#3 Exploiting Client` depending on whether the vulnerable component is in a server role (accepting inbound requests) or client role (consuming external responses) per R-ROLE. A crash or a data leak is `#2` or `#3` alone; where injected code executes, the sequence is `#2 → #7` or `#3 → #7`.

**Reference:** V1.9.1 §Definitions (#2, #3), Buzz-Word Refinement

See also: Exploiting Server (#2), Exploiting Client (#3), Implementation Flaw
