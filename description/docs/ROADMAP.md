# eForm Project Roadmap

Project: open-eform  

The specification version is defined in `README.md`.

---

# 1. Status

The eForm core specification has reached version 1.0.

The architecture is considered stable.

The core format is now feature-complete.

---

# 2. Version 1.0 Scope

Version 1.0 defines the stable core architecture of eForm.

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
- importer and viewer architecture
- secure SVG processing

---

# 3. Version 1.0 Characteristics

eForm v1.0 provides:

- deterministic behavior
- stable processing rules
- implementation consistency
- secure document handling
- interoperable structure
- canonical separation of concerns
- stable runtime semantics

The format is ready for:

- independent implementations
- ecosystem tooling
- profile development
- interoperability testing
- long-term archival usage

---

# 4. Core Architecture

The core architecture is finalized.

---

## 4.1 Separation of Concerns

The architecture separates:

| Component | Responsibility |
|---|---|
| Layout | visual structure |
| Schema | logical definition |
| Data | canonical stored values |
| Formulas | computed values |

Rules:

- layout does not define semantics
- schema does not define geometry
- formulas do not mutate canonical input data
- computed values remain derived runtime state

---

## 4.2 Stable Container Format

The canonical container format is:

```text
SVG preview
+ embedded hexadecimal ZIP container
```

Characteristics:

- self-contained
- deterministic
- human-readable
- machine-processable
- long-term durable

The canonical format uses:

- hexadecimal ZIP encoding
- embedded XML comment markers
- deterministic ZIP generation

---

## 4.3 Deterministic Formula System

The formula system defines:

- dependency resolution
- cycle detection
- stable evaluation order
- side-effect-free execution
- strict undefined propagation

---

## 4.4 Repeating Groups

The repeating group model defines:

- ordered array structures
- scoped field resolution
- template-based layout replication
- deterministic instance handling

---

## 4.5 Layout Variants

The layout system supports:

- multiple interchangeable layouts
- print-oriented layouts
- mobile-oriented layouts
- consistent schema binding across variants

---

# 5. Runtime and Tooling

---

## 5.1 Viewer

Reference viewer capabilities include:

- multi-page rendering
- interactive editing
- field synchronization
- formula recomputation
- repeating group rendering
- layout variant handling
- computed and constant field modes

---

## 5.2 Import Pipeline

The importer architecture supports:

- safe container extraction
- schema loading
- structured data parsing
- formula evaluation
- sanitization of untrusted input
- deterministic runtime generation

---

## 5.3 Packer Tooling

The packer provides:

- deterministic ZIP generation
- canonical hexadecimal container generation
- preview embedding
- integrity validation
- reproducible output

---

# 6. Security Model

The security model is finalized.

Core principles:

- all input is untrusted
- SVG is sanitized
- executable content is forbidden
- external resources are blocked
- formula execution is deterministic only

The format intentionally excludes:

- runtime scripting
- embedded executable logic
- mandatory external dependencies

---

# 7. Intentional Non-Goals

Version 1.0 intentionally does not define:

- business workflows
- domain validation rules
- application logic
- transport protocols
- signature infrastructures
- backend integration models

These concerns remain external to the core specification.

---

# 8. Future Evolution

Future work MAY include:

- additional tooling
- profile ecosystems
- interoperability suites
- reference implementations
- profile-specific extensions

Future extensions MUST preserve:

- deterministic processing
- backward compatibility
- canonical architecture separation
- non-executable document behavior

---

# 9. Specification Freeze

The following areas are considered frozen for version 1.0:

- container model
- schema structure
- canonical field semantics
- formula processing model
- repeating group behavior
- runtime separation principles
- validation staging
- rendering responsibilities
- deterministic processing guarantees

Future changes SHOULD prioritize compatibility preservation.

---

# 10. Canonical Philosophy

The eForm project aims to provide a durable and interoperable document format for structured digital forms.

Core principles:

- declarative processing
- deterministic behavior
- implementation independence
- safe handling of untrusted input
- long-term maintainability
- human-readable representation
- machine-readable structure
