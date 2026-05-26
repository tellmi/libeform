# eForm Import Processing Specification

Project: open-eform  

The specification version is defined in `README.md`.

---

# 1. Overview

This document defines the canonical import and processing behavior for eForm documents.

Import processing transforms an `.eform` document into canonical runtime structures suitable for:

- rendering
- editing
- validation
- integration
- export
- recomputation

The processing pipeline must remain:

- deterministic
- side-effect free
- implementation-independent

---

# 2. Processing Goals

Import processing has four primary goals:

1. safely ingest untrusted documents
2. produce canonical runtime structures
3. preserve authoritative source data
4. stabilize rendering and computation behavior

Import processing must not:

- execute arbitrary code
- modify authoritative source documents implicitly
- depend on network access
- depend on external resources

---

# 3. Canonical Processing Pipeline

The canonical processing order is:

```text
1. container extraction
2. ZIP validation
3. resource loading
4. sanitization
5. normalization
6. schema extraction
7. validation
8. dependency graph construction
9. formula evaluation
10. runtime binding
11. rendering
```

Rules:

- implementations MUST preserve semantic pipeline order
- sanitization MUST occur before normalization
- normalization MUST occur before computation
- validation MUST NOT execute formulas
- formula evaluation MUST occur after canonical structures exist

---

# 4. Container Extraction

The outer `.eform` document must first be processed as SVG.

Processing steps:

```text
1. parse SVG
2. locate container markers
3. extract hexadecimal payload
4. remove optional whitespace
5. decode hexadecimal payload
6. validate ZIP archive
```

Rules:

- the SVG document is the primary transport container
- implementations MUST NOT treat `.eform` directly as ZIP
- invalid container payloads MUST fail safely
- extraction MUST remain deterministic

---

# 5. ZIP Validation

The decoded payload must represent a valid ZIP archive.

Required resources:

```text
manifest.json
schema.json
data.json
```

Optional resources include:

```text
layout/
formulas/
registries/
signatures/
fonts/
```

Rules:

- unsafe ZIP paths MUST be rejected
- path traversal MUST be blocked
- invalid ZIP structures MUST fail safely
- unsupported resources MAY be ignored

Examples of forbidden paths:

```text
../schema.json
/layout/../../evil.svg
C:\absolute\path
```

---

# 6. Resource Loading

Resources are loaded from the validated ZIP container.

Typical resources:

| Resource | Purpose |
|---|---|
| manifest.json | document metadata |
| schema.json | canonical schema |
| data.json | canonical data |
| layout/*.svg | editable layouts |
| formulas/*.json | formula definitions |

Rules:

- missing required resources MUST fail validation
- optional resources MAY be ignored
- unknown resources MUST remain inert
- loading MUST remain deterministic

---

# 7. Sanitization

All imported content must be treated as untrusted.

Sanitization responsibilities include:

- removing executable SVG content
- removing unsafe XML structures
- removing unsafe object keys
- stabilizing malformed data
- preventing prototype pollution
- blocking external resources

Sanitization must occur before any semantic interpretation.

---

## 7.1 SVG Sanitization

Implementations MUST sanitize SVG content.

Forbidden content includes:

- script elements
- foreignObject elements
- iframe elements
- embed elements
- object elements
- external references
- event handler attributes

Rules:

- unsafe content MUST be removed or ignored
- safe content SHOULD be preserved when possible
- sanitization MUST remain deterministic

---

## 7.2 Data Sanitization

Data sanitization must:

- remove unsafe keys
- remove unsupported values
- stabilize invalid primitives
- limit recursive depth

Forbidden keys include:

```text
__proto__
constructor
prototype
```

Rules:

- sanitization MUST fail safely
- unsupported structures MUST NOT execute behavior
- sanitization MUST remain schema-agnostic

---

## 7.3 Formula Sanitization

Formula sanitization must:

- remove unsafe definitions
- restrict executable syntax
- enforce deterministic behavior

Rules:

- formulas MUST NOT execute arbitrary code
- unsupported syntax MUST be rejected
- implementations MAY impose size limits

---

# 8. Normalization

Normalization transforms sanitized content into canonical runtime structures.

Responsibilities include:

- canonicalizing runtime shape
- materializing predictable structures
- removing unsupported runtime states
- stabilizing missing values

Normalization intentionally mutates runtime state.

---

## 8.1 Canonical Schema Structure

Canonical schema structure is:

```text
schema.fields[fieldId]
```

Rules:

- field registries MUST use map-based structures
- implementations MUST NOT depend on array ordering
- schema identifiers MUST remain stable

---

## 8.2 Canonical Runtime State

Canonical runtime state typically contains:

```text
schema
data
formulas
computed
layout
graph
```

Rules:

- runtime state MUST remain predictable
- computed values MUST remain separate from authoritative input
- runtime state MAY contain derived structures

---

## 8.3 Default Materialization

Runtime normalization MAY materialize deterministic defaults.

Examples:

| Type | Default |
|---|---|
| boolean | false |
| number | 0 |
| string | "" |
| signature | null |

Rules:

- defaults apply only to runtime state
- normalization MUST NOT rewrite authoritative source documents
- computed fields MUST NOT be materialized as input fields

---

# 9. Schema Extraction

Schema extraction derives layout-related metadata from SVG resources.

Examples:

- field anchors
- interaction geometry
- layout-derived metadata

Rules:

- schema.json remains authoritative
- SVG extraction may augment schema metadata
- SVG extraction MUST NOT overwrite canonical schema definitions

---

# 10. Validation

Validation verifies canonical structures.

Validation responsibilities include:

- structural validation
- type validation
- dependency validation
- formula validation

Validation must not:

- sanitize content
- normalize content
- execute arbitrary code

---

## 10.1 Structural Validation

Examples:

- required resources exist
- valid JSON structure
- valid XML structure
- valid schema structure

Rules:

- validation SHOULD produce deterministic error reports
- validation SHOULD avoid runtime mutation

---

## 10.2 Type Validation

Examples:

- numeric fields contain numbers
- boolean fields contain booleans
- selection values match schema options

Rules:

- validation MUST remain schema-driven
- layout MUST NOT define type semantics

---

# 11. Dependency Graph Construction

If formulas exist, implementations MUST construct dependency graphs.

Responsibilities include:

- dependency extraction
- reverse graph construction
- cycle detection
- deterministic evaluation order

Rules:

- graph traversal MUST remain deterministic
- cycles MUST be detected safely
- cyclic dependencies MUST NOT cause infinite recursion

---

# 12. Formula Evaluation

Formula evaluation derives computed values.

Canonical processing order:

```text
1. parse formulas
2. expand ranges
3. resolve dependencies
4. detect cycles
5. evaluate formulas
6. assign computed values
```

Rules:

- evaluation MUST remain deterministic
- evaluation MUST remain side-effect free
- arbitrary code execution MUST NOT be permitted
- division-by-zero SHOULD fail safely
- undefined dependencies SHOULD propagate deterministically

Computed values:

- are derived runtime data
- are non-authoritative
- MAY be recomputed at any time

---

# 13. Runtime Binding

Runtime binding connects canonical state to layout anchors.

Responsibilities include:

- field resolution
- group scoping
- runtime registration
- render target association

Rules:

- field resolution MUST remain scope-aware
- multiple anchors for one field MUST remain synchronized
- runtime binding MUST remain deterministic

---

# 14. Rendering Preparation

After import processing, implementations may prepare rendering structures.

Examples:

- page caches
- field runtime maps
- detached render targets
- preview rendering artifacts

Rules:

- rendering preparation MUST NOT alter authoritative data
- rendering structures MAY be implementation-specific
- rendering caches MUST remain derived state only

---

# 15. Error Handling

Import failures must fail safely.

Rules:

- malformed documents MUST NOT crash implementations
- partial failures SHOULD produce deterministic errors
- unsupported features MAY be ignored safely
- implementations MAY reject unsafe documents entirely

Typical error categories:

| Category | Example |
|---|---|
| container | invalid ZIP |
| schema | malformed schema |
| data | invalid type |
| formula | cyclic dependency |
| layout | invalid SVG |

---

# 16. Security Considerations

All imported content must be treated as untrusted.

Implementations MUST prevent:

- arbitrary code execution
- external resource loading
- XML entity attacks
- prototype pollution
- executable SVG behavior

Implementations SHOULD limit:

- recursion depth
- file size
- node count
- formula complexity
- dependency depth

Security handling must remain deterministic.

---

# 17. Determinism Requirements

Given identical:

- container payload
- schema
- data
- formulas
- layouts

all compliant implementations SHOULD produce semantically equivalent runtime state.

Minor internal implementation differences are acceptable.

Semantic interpretation and computed results must remain equivalent.

---

# 18. Canonical Philosophy

The import pipeline is intended to behave like a deterministic document-processing system.

Core principles:

- declarative processing
- canonical ownership separation
- strict pipeline staging
- derived-state isolation
- renderer independence
- safe handling of untrusted input

Import processing must prioritize:

- predictability
- stability
- interoperability
- long-term maintainability
