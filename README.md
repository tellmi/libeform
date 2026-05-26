# eForm

Version: 1.0

eForm is an open document format for electronic forms.

It combines:

- SVG (visual layout)
- JSON (structured data and schema)
- ZIP (self-contained packaging)

Result:

```text
a form that is:
- human-readable
- machine-readable
- directly processable
```

eForm is designed as the digital equivalent of a paper form while remaining fully processable as structured data.

No OCR is required.

---

# Core Idea

An eForm combines:

- a stable visual document
- structured machine-readable data
- deterministic processing rules

The format separates concerns into distinct components:

| Component | Purpose |
|---|---|
| Layout (SVG) | editable visual structure |
| Schema (JSON) | logical field definition |
| Data (JSON/XML) | canonical stored values |
| Preview (SVG) | static human-readable rendering |
| Formulas (optional) | computed values |

Each component is authoritative for its own domain.

Rules:

- layout does not define semantics
- schema does not define geometry
- formulas do not mutate canonical input data
- computed values remain derived runtime state

---

# Key Characteristics

- human-readable
- machine-readable
- self-contained
- deterministic
- secure by design
- based on open standards

The format intentionally avoids:

- executable document logic
- proprietary runtimes
- mandatory external dependencies

---

# File Structure

An `.eform` file consists of:

```text
SVG preview
+ embedded hexadecimal ZIP container
```

Conceptual structure:

```text
form.eform
├ preview.svg
└ embedded container
   ├ manifest.json
   ├ schema.json
   ├ data.json
   ├ layout/
   ├ formulas/ (optional)
   ├ registries/ (optional)
   └ signatures/ (optional)
```

The container is embedded directly inside the root SVG element:

```xml
<!-- eform-container:start -->
HEX_PAYLOAD
<!-- eform-container:end -->
```

Rules:

- the SVG document is the primary transport container
- the preview provides fallback readability
- structured resources are embedded in the container
- documents remain readable without specialized software

---

# Processing Model

Typical processing flow:

```text
parse SVG
→ extract container
→ decode hexadecimal ZIP
→ load manifest
→ load schema and data
→ sanitize resources
→ normalize runtime state
→ validate structures
→ evaluate formulas
→ bind fields
→ render output
```

Processing must remain:

- deterministic
- side-effect free
- implementation-independent

---

# Features

## Structured Data

eForms contain structured field data directly inside the document.

This enables:

- automatic processing
- system integration
- direct data extraction

without OCR or visual parsing.

---

## Layout Variants

Multiple layouts may exist for the same form:

```text
layout/default/
layout/mobile/
```

Examples:

- print-oriented layouts
- mobile-friendly layouts
- accessibility-focused layouts

All variants share the same schema and data model.

---

## Repeating Groups

eForm supports structured repeating data:

```json
{
  "entries": [
    { "f6": 100 },
    { "f6": 200 }
  ]
}
```

Features:

- ordered group instances
- scoped field resolution
- deterministic rendering

---

## Formula System

Optional formulas support computed values.

Features:

- deterministic evaluation
- dependency resolution
- cycle detection
- side-effect-free execution

Example:

```json
{
  "formulas": {
    "f3": "f1 - f2"
  }
}
```

Computed values:

- are derived runtime state
- do not overwrite canonical input data
- may be recomputed at any time

---

# Security Model

The security model is part of the core architecture.

Core principles:

- all input is untrusted
- SVG is sanitized
- executable content is forbidden
- external resources are blocked
- formula execution is deterministic only

The format intentionally excludes:

- runtime scripting
- embedded executable logic
- mandatory network dependencies

---

# Version 1.0

eForm v1.0 defines the stable core architecture.

Included in scope:

- SVG-based layout model
- structured JSON data model
- deterministic formula system
- repeating groups
- scoped field resolution
- embedded ZIP container model
- static SVG preview model
- validation and processing rules
- layout variants
- secure SVG processing

---

# Reference Architecture

The reference architecture separates responsibilities into independent layers.

| Layer | Responsibility |
|---|---|
| core | canonical processing |
| runtime | interaction orchestration |
| render | rendering |
| viewer | UI integration |

Canonical runtime ownership:

```text
viewerState.form
```

Canonical structures:

```text
schema
data
formulas
computed
layout
graph
```

---

# Tooling

The current ecosystem includes:

- importer pipeline
- viewer runtime
- deterministic formula engine
- rendering infrastructure
- packing and embedding tooling

Capabilities include:

- multi-page rendering
- interactive editing
- formula recomputation
- repeating group rendering
- deterministic ZIP generation
- canonical hexadecimal embedding

---

# Profiles

eForm supports optional profile derivations.

Examples:

- eBill
- eCase

Profiles extend domain-specific behavior while preserving compatibility with the base format.

Rules:

- profiles remain valid eForm containers
- unsupported profiles fail safely
- preview rendering remains possible

---

# Intentional Non-Goals

Version 1.0 intentionally does not define:

- business workflows
- domain validation rules
- application logic
- transport protocols
- signature infrastructures
- backend integration models

These concerns remain external to the core specification.

---

# Long-Term Vision

The long-term goal of eForm is to provide:

- an open form document standard
- durable document structures
- human-readable digital forms
- machine-readable structured data
- interoperable processing foundations

The project aims to bridge:

```text
traditional documents
↔
structured digital processing
```

without sacrificing:

- readability
- portability
- simplicity
- long-term durability

---

# Specification Status

The eForm 1.0 core specification is considered stable.

Frozen architectural areas include:

- container model
- schema structure
- canonical field semantics
- formula processing model
- repeating group behavior
- deterministic processing guarantees
- runtime separation principles

Future evolution prioritizes:

- backward compatibility
- ecosystem tooling
- interoperability
- optional extensions

---

# Summary

eForm v1.0 provides:

```text
a stable, deterministic, and secure document format
```

with:

- aligned specifications
- canonical processing rules
- deterministic computation
- structured repeating data
- interchangeable layout variants
- secure rendering principles
- stable runtime semantics

The format is ready for:

- independent implementations
- interoperability testing
- ecosystem tooling
- profile development
- long-term archival usage
