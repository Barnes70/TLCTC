---
type: "term"
title: "SBOM (Software Bill of Materials)"
description: "A formal, machine readable inventory of all software components, libraries, and dependencies used in a software product."
resource: "tlctc:term:sbom-software-bill-of-materials"
tags:
  - "glossary"
---
# SBOM (Software Bill of Materials)

A formal, machine-readable inventory of all software components, libraries, and dependencies used in a software product. In TLCTC: SBOM supports the controls for `#10 Supply Chain Attack` — it shows which third-party components are in use, so that a subverted one can be found quickly; integrity itself is verified by signatures and hashes. It also shows the exposure to ordinary vulnerabilities in dependencies, which are classified where they are exploited (`#2`/`#3`), not as `#10`.

See also: Supply Chain Attack (#10), SCA, Third-Party Trust Link
