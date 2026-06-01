---
name: Bug report
about: A wrong or unexpected lint result (incl. YAML parsing)
title: ""
labels: bug
assignees: ""
---

**What happened**
A clear description of the bug.

**Minimal reproduction**
The smallest spec snippet that triggers it:

```yaml
openapi: 3.0.3
info:
  title: X
paths: {}
```

```bash
apilint scan ...
```

**Expected vs actual**
What you expected, and what apilint reported (paste the rule id, e.g.
`broken-ref`). If it's a parse error, include the exact YAML.

**Environment**
- apilint version: (`apilint --version`)
- Node version: (`node -v`)
- OS:
