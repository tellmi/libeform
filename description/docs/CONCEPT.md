# eForm Concept

Project: open-eform  

The specification version is defined in `README.md`.

This document describes the conceptual architecture and design philosophy of eForm.

It is part of the eForm specification.

---

# Normative Language

The key words "MUST", "MUST NOT", "SHOULD", and "MAY" are to be interpreted as described in RFC 2119.

---

# 1. Overview

eForm is an open document format for electronic forms.

The goal of eForm is to provide a simple, durable, deterministic, and interoperable format for digital forms that combines:

- stable visual layout
- structured machine-readable data
- long-term readability

An eForm represents the digital equivalent of a paper form.

---

# 2. Core Idea

eForm separates concerns into independent components:

```text
layout
schema
data
formulas (optional)
```

| Component | Purpose |
|---|---|
| Layout (SVG) | visual editable representation |
| Schema (JSON) | logical field definition |
| Data (JSON) | canonical field values |
| Formulas (optional) | computed relationships |

Rules:

- components MUST remain independent
- responsibilities MUST NOT overlap
- each component MUST remain authoritative within its own domain

---

# 3. Design Principles

## 3.1 Simplicity

The format intentionally uses only widely supported technologies:

- SVG
- ZIP
- JSON

Rules:

- proprietary technologies MUST NOT be required
- runtime code execution MUST NOT be required
- mandatory external dependencies MUST NOT exist

---

## 3.2 Human-First Documents

An eForm MUST remain understandable without specialized software.

Opening the outer SVG preview SHOULD:

- display a readable document
- allow printing
- preserve semantic meaning

The preview acts as the primary human-readable representation of the form.

---

## 3.3 Long-Term Readability

Documents SHOULD remain accessible over long periods.

This is achieved through:

- open standards
- self-contained structure
- declarative processing
- absence of executable logic

---

## 3.4 Structured Data

eForms contain structured data alongside visual layout.

This enables:

- automated processing
- system integration
- data extraction
- deterministic rendering

Rules:

- structured data MUST remain independent of layout
- layout MUST NOT define semantics
- schema MUST define logical meaning

---

## 3.5 Assistive Computation

Formulas MAY define relationships between fields.

Rules:

- formulas are optional
- formulas MUST remain deterministic
- formulas MUST remain side-effect free
- formulas MUST NOT replace validation
- formulas MUST NOT execute arbitrary code

---

# 4. Architecture

An `.eform` file combines:

- a standalone SVG preview document
- an embedded ZIP container encoded as hexadecimal text

Conceptual structure:

```text
form.eform
├ preview.svg
└ embedded container
   ├ manifest.json
   ├ schema.json
   ├ data.json
   ├ layout/
   │   └ page1.svg
   ├ formulas/
   │   └ formulas.json
   └ registries/
```

Rules:

- the preview MUST remain readable without container extraction
- the container MUST contain all structured resources
- external resources MUST NOT be required

## 4.1 Form Lifecycle

An eForm represents a specific form version.

A form version MAY define an `end_of_life` date in its manifest.

The `end_of_life` property defines the date from which the issuer no longer accepts that form version.

The lifecycle of a form version is independent of the lifecycle of documents that were created or submitted using that version.

This allows recurring forms to be published as separate versions when their content or structure changes between periods.

For example:

~~~text
membership-application-2026
membership-application-2027
membership-application-2028
~~~

Each version MAY define its own `end_of_life` date.

The `end_of_life` property does not invalidate documents that were already submitted or accepted before the specified date.

---

# 5. Embedded Container Model

The embedded ZIP container is stored inside the root SVG element.

Conceptual structure:

```xml
<svg>
  ...
  <!-- eform-container:start -->
  HEX_ENCODED_ZIP
  <!-- eform-container:end -->
</svg>
```

Rules:

- the container MUST remain inside the outermost root `<svg>`
- the ZIP payload MUST use hexadecimal encoding
- implementations MUST ignore whitespace inside the encoded payload
- the file itself MUST NOT be treated as a ZIP archive directly

The SVG document remains the canonical outer transport structure.

---

# 6. Preview Model

The preview is the primary human-readable representation.

Rules:

- the preview MUST remain valid standalone SVG
- the preview MUST NOT contain executable behavior
- the preview MUST NOT require external resources
- the preview SHOULD reflect canonical data and computed values

Computed values override stored values during rendering.

Minor visual differences between implementations are acceptable.

Semantic meaning MUST remain equivalent.

---

# 7. Layout Model

Layout SVG files define editable structure.

Layouts define:

- page geometry
- field positioning
- interactive regions

Layouts MUST NOT define semantics.

Semantics are defined exclusively by the schema.

Layouts MAY contain field anchors.

---

# 8. Field Anchors

Field anchors bind schema fields to layout positions.

Example:

```xml
<rect data-eform-field="f1"/>
```

Rules:

- field anchors define binding only
- field anchors MUST NOT define semantics
- field anchors MUST reference schema-defined fields

Multiple anchors MAY reference the same field.

All occurrences within the same scope MUST remain synchronized.

---

# 9. Schema Model

The schema defines the logical structure of the form.

The schema defines:

- field types
- field modes
- semantic meaning
- validation hints
- group structures
- optional UI hints

The schema is the authoritative definition of field semantics.

Rules:

- schemas MUST remain declarative
- schemas MUST remain deterministic
- schemas MUST NOT contain executable behavior

---

# 10. Data Model

Canonical form data is stored independently from layout.

Rules:

- canonical stored data MUST remain structured
- canonical stored data MUST remain layout-independent
- values MUST conform to schema-defined types

Computed values:

- are derived during processing
- override stored values
- MUST NOT permanently mutate canonical stored input data

---

# 11. Formula Model

Formulas define computed relationships between fields.

Rules:

- formula evaluation MUST remain deterministic
- formulas MUST remain side-effect free
- formulas MUST remain sandboxed
- formulas MUST NOT execute arbitrary code

Formula evaluation is assistive only.

Receiving systems remain responsible for final validation.

---

# 12. Rendering Model

Rendering combines:

- layout
- canonical data
- computed values

Rendering SHOULD produce a semantically equivalent document across compliant implementations.

Minor visual differences are acceptable.

Rendering MUST remain deterministic.

---

# 13. Canonical Separation of Responsibilities

The following separation is normative:

| Component | Responsibility |
|---|---|
| Layout | visual editable structure |
| Schema | logical meaning |
| Data | canonical stored values |
| Formulas | derived relationships |
| Preview | human-readable rendering |

Rules:

- layout MUST NOT define semantics
- schema MUST NOT define geometry
- formulas MUST NOT mutate canonical input data
- preview MUST NOT become the authoritative semantic source

---

# 14. Deterministic Processing

Given identical:

- layout
- schema
- data
- formulas

compliant implementations MUST produce identical processing results.

Deterministic behavior includes:

- formula evaluation
- dependency resolution
- computed value generation
- field resolution
- canonical processing order

---

# 15. Security Model

All eForm content MUST be treated as untrusted input.

Implementations MUST:

- sanitize SVG content
- prevent script execution
- prevent external resource loading
- prevent arbitrary code execution
- fail safely

The format is declarative only.

Executable behavior is outside the scope of eForm.

---

# 16. Static Readability

Documents SHOULD remain readable even without eForm-aware software.

At minimum:

- the preview SHOULD remain viewable
- the document SHOULD remain printable
- semantic meaning SHOULD remain understandable

This principle is fundamental to long-term accessibility.

---

# 17. Self-Contained Documents

An eForm SHOULD remain self-contained.

Rules:

- all required resources SHOULD exist inside the container
- mandatory network access MUST NOT be required
- external dependencies MUST remain optional

---

# 18. Forward Compatibility

Implementations MUST ignore unknown optional structures safely.

Unknown content MUST NOT:

- terminate processing
- corrupt canonical data
- invalidate unrelated content

Future extensions MUST preserve deterministic behavior.

---

# 19. Canonical Behavior

The canonical behavior of eForm is:

- declarative
- deterministic
- self-contained
- non-executable
- implementation-independent
- human-readable
- machine-readable

eForm is intended to function as a durable digital document format for interactive forms.
