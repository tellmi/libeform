# eForm Validation Specification

Project: open-eform  

The specification version is defined in `README.md`.

This document defines validation behavior for eForm documents.

Validation verifies whether imported resources conform to expected structural and semantic rules.

Validation is part of canonical eForm processing.

---

# Normative Language

The key words "MUST", "MUST NOT", "SHOULD", and "MAY" are to be interpreted as described in RFC 2119.

---

# 1. Purpose

Validation exists to:

- detect malformed documents
- detect invalid structures
- stabilize processing behavior
- improve interoperability
- support safe rendering and computation

Validation does not:

- sanitize content
- normalize content
- execute formulas
- repair documents automatically

---

# 2. Validation Principles

Validation must remain:

- deterministic
- side-effect free
- implementation-independent
- non-executable

Validation must not:

- modify canonical source resources
- execute arbitrary code
- depend on external services
- require network access

---

# 3. Validation Stages

Canonical processing order:

```text
1. extraction
2. sanitization
3. normalization
4. validation
5. computation
6. rendering
```

Rules:

- validation occurs after sanitization
- validation occurs after normalization
- validation occurs before formula evaluation
- invalid documents MAY still render partially
- implementations MAY reject invalid documents entirely

---

# 4. Validation Scope

Validation may include:

| Category | Description |
|---|---|
| container | ZIP and resource validation |
| schema | schema structure validation |
| data | data structure validation |
| layout | SVG structure validation |
| formulas | formula validation |
| dependencies | graph and cycle validation |
| rendering | renderability checks |

---

# 5. Validation Severity Levels

Validation issues may use the following severity levels.

---

## 5.1 Error

Errors represent invalid canonical structures.

Examples:

- malformed JSON
- missing required resources
- invalid ZIP structure
- unsafe SVG structure

Rules:

- processing MAY terminate
- rendering MAY fail safely
- implementations SHOULD report deterministic errors

---

## 5.2 Warning

Warnings represent non-fatal inconsistencies.

Examples:

- unknown optional properties
- unsupported metadata
- layout inconsistencies
- deprecated structures

Rules:

- processing SHOULD continue safely
- warnings MUST NOT alter canonical behavior

---

## 5.3 Informational Messages

Informational diagnostics MAY be produced.

Examples:

- unused fields
- optional compatibility notes
- optimization hints

Rules:

- informational diagnostics MUST NOT alter processing behavior

---

# 6. Container Validation

Container validation verifies:

- SVG transport structure
- embedded payload structure
- ZIP integrity
- required resources

Required resources:

```text
manifest.json
schema.json
data.json
```

Rules:

- unsafe paths MUST be rejected
- path traversal MUST be blocked
- malformed containers MUST fail safely

Forbidden examples:

```text
../schema.json
C:\absolute\path
```

---

# 7. Manifest Validation

Manifest validation verifies:

- valid JSON structure
- required references
- supported container metadata

Example:

```json
{
  "type": "eform",
  "version": "1.0",
  "schema": "schema.json",
  "data": "data.json"
}
```

Rules:

- required references MUST exist
- unknown properties MUST be ignored safely
- unsupported metadata MUST NOT break processing

---

# 8. Schema Validation

Schema validation verifies:

- field structure
- field identifiers
- field modes
- field types
- group structures

---

## 8.1 Field Identifier Validation

Field identifiers MUST follow:

```text
^f[1-9][0-9]*$
```

Rules:

- identifiers MUST remain unique within their scope
- identifiers MUST remain stable
- identifiers MUST NOT contain semantic meaning

Invalid examples:

```text
field1
f01
myField
```

---

## 8.2 Field Type Validation

Supported canonical field types:

```text
string
number
date
boolean
selection
signature
```

Rules:

- unsupported types SHOULD fall back to string behavior
- implementations MUST fail safely

---

## 8.3 Field Mode Validation

Supported field modes:

```text
input
constant
computed
```

Rules:

- absent mode implies `input`
- computed fields SHOULD have formulas
- computed fields MUST remain read-only

---

## 8.4 Selection Validation

Selection fields SHOULD define:

- `options`
- or `codeList`

Rules:

- layout MUST NOT introduce unknown values
- values SHOULD match declared options

---

## 8.5 Group Validation

Repeating groups MUST:

- use object-based field registries
- preserve deterministic structure
- preserve item ordering

Rules:

- invalid group structures MUST fail safely

---

# 9. Data Validation

Data validation verifies:

- structural correctness
- type consistency
- group consistency

---

## 9.1 Type Validation

Rules:

- string fields MUST contain strings
- number fields MUST contain JSON numbers
- boolean fields MUST contain booleans
- selection fields SHOULD contain allowed values

Examples:

```json
{
  "f1": "Anna",
  "f2": 100,
  "f3": true
}
```

---

## 9.2 Unknown Fields

Unknown fields SHOULD be ignored safely.

Rules:

- unknown fields MUST NOT break processing
- unknown fields SHOULD produce warnings

---

## 9.3 Group Data Validation

Group data MUST use arrays.

Example:

```json
{
  "entries": [
    {
      "f6": 100
    }
  ]
}
```

Rules:

- item ordering MUST remain preserved
- group structures MUST remain deterministic

---

# 10. Layout Validation

Layout validation verifies:

- valid SVG structure
- safe SVG usage
- valid field anchors
- deterministic geometry

---

## 10.1 SVG Validation

Forbidden content includes:

- scripts
- foreignObject
- iframe
- embed
- object
- executable behavior

Rules:

- unsafe content MUST be removed or rejected
- unsupported content MUST fail safely

---

## 10.2 Field Anchor Validation

Field anchors use:

```text
data-eform-field
```

Rules:

- referenced identifiers SHOULD exist in the schema
- unknown identifiers SHOULD produce warnings
- layout metadata MUST remain non-authoritative

---

## 10.3 Group Validation

Group declarations use:

```text
data-eform-group
```

Rules:

- group names SHOULD exist in the schema
- template roles SHOULD remain deterministic

---

# 11. Formula Validation

Formula validation verifies:

- valid syntax
- dependency consistency
- deterministic evaluation safety

---

## 11.1 Formula Structure

Example:

```json
{
  "formulas": {
    "f7": "f5 - f6"
  }
}
```

Rules:

- keys SHOULD reference schema-defined fields
- formulas MUST remain side-effect free
- formulas MUST NOT execute arbitrary code

---

## 11.2 Dependency Validation

Validation responsibilities:

- dependency extraction
- cycle detection
- deterministic ordering

Rules:

- cyclic dependencies MUST NOT evaluate
- invalid formulas SHOULD produce undefined results
- unrelated formulas SHOULD continue evaluating safely

---

## 11.3 Undefined References

Unknown references SHOULD resolve to:

```text
undefined
```

Rules:

- undefined propagation MUST remain deterministic
- invalid references MUST NOT crash processing

---

# 12. Rendering Validation

Rendering validation verifies:

- renderability
- field binding consistency
- layout consistency

Rules:

- rendering validation MUST NOT alter canonical data
- rendering caches are derived state only

---

# 13. Computed Field Validation

Computed values are derived runtime state.

Rules:

- computed values MUST NOT overwrite canonical input data
- computed fields MUST remain read-only
- computed values MAY be regenerated at any time

---

# 14. Semantic Validation

Semantic identifiers are optional.

Rules:

- semantics MUST NOT affect document validity
- unknown semantics MUST be ignored safely
- semantics MUST remain non-authoritative

---

# 15. Registry Validation

Registries are optional resources.

Rules:

- missing registries SHOULD produce warnings
- unresolved registry references MUST NOT terminate processing
- registry failures MUST fail safely

---

# 16. Security Validation

Implementations MUST validate against:

- executable SVG behavior
- external resource loading
- prototype pollution
- malformed ZIP structures
- unsafe XML constructs

Validation MUST treat all imported content as untrusted.

---

# 17. Processing Constraints

Implementations SHOULD limit:

- file size
- recursion depth
- formula complexity
- dependency depth
- SVG node count
- nesting depth

Constraint failures MUST fail safely and deterministically.

---

# 18. Error Reporting

Implementations SHOULD expose deterministic diagnostics.

Recommended structure:

```json
{
  "severity": "error",
  "code": "SCHEMA_INVALID",
  "message": "Invalid schema structure"
}
```

Rules:

- diagnostics MUST remain implementation-independent where possible
- diagnostics MUST NOT alter processing semantics

---

# 19. Partial Processing

Implementations MAY continue processing partially invalid documents.

Examples:

- invalid formulas
- unsupported metadata
- missing optional resources

Rules:

- unrelated valid content SHOULD remain usable
- processing MUST remain deterministic

---

# 20. Determinism Requirement

Given identical:

- resources
- schema
- data
- formulas
- layouts

compliant implementations SHOULD produce semantically equivalent validation results.

Minor implementation-specific diagnostic wording differences are acceptable.

---

# 21. Relationship to Other Specifications

Validation operates on canonical runtime structures produced by:

- extraction
- sanitization
- normalization

Validation does not redefine:

- rendering behavior
- formula semantics
- layout semantics
- schema ownership

If conflicts occur:

```text
core eForm specifications
→ override validation heuristics
```

---

# 22. Canonical Philosophy

Validation is intended to behave as a deterministic document verification layer.

Core principles:

- safe processing
- predictable behavior
- renderer independence
- strict separation of concerns
- derived-state isolation
- implementation-independent semantics

Validation must prioritize:

- stability
- interoperability
- safety
- long-term maintainability
