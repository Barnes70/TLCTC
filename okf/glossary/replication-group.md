---
type: "term"
title: "Replication Group"
description: "A parenthesised attack subpath followed by a multiplier, recording that the same cluster sequence was instantiated many times: ×N (exact), ×~N (estimate), ×?"
resource: "tlctc:term:replication-group"
tags:
  - "glossary"
---
# Replication Group

A parenthesised attack subpath followed by a multiplier, recording that the same cluster sequence was instantiated many times: `×N` (exact), `×~N` (estimate), `×?` (count unknown) or `×*` (self-propagation, a worm); `x` is the ASCII alias. A sequential subpath in parentheses is legal only with a multiplier; groups do not nest and contain no unresolved step. The group counts once in statistics and the multiplier is a separate scale dimension. Only `×*` carries annotations of its own, written directly after it (`×*[Δt=~12h/gen]`, `×*[gen=~5]`); a single step in parentheses without a multiplier is not a group. In Layer-3 JSON a group is a `replication_group` item whose inner parallel groups hold classified steps only. Example: `#1 → (#1 → #7)×~2000 + [DRE: Ac]`. See also: R-REPL, Parallel Operator.

**Reference:** core paper §7.8; handbook §11.19
