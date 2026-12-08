---
type: "rule"
title: "R-REPL-2"
description: "A replication group requires homogeneous instances — one cluster sequence, many targets."
resource: "tlctc:rule:R-REPL-2"
tags:
  - "taxonomy"
  - "rule"
  - "must"
enforcement_level: "must"
machine_enforceable: false
---
# R-REPL-2

A replication group requires homogeneous instances — one cluster sequence, many targets. It contains no unresolved step and no nested replication group. Heterogeneous spread MUST be expressed as separate paths or a pattern study.

# Schema

- **Enforcement level:** must
- **Machine enforceable:** false
