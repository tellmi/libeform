# eForm Format Derivations

Project: open-eform  

The specification version is defined in `README.md`.

This document defines how specialized formats may derive from eForm.

Derived formats are called profiles.

Profiles extend eForm for domain-specific use cases while preserving compatibility with the base format.

It is part of the eForm specification.

---

# Normative Language

The key words "MUST", "MUST NOT", "SHOULD", and "MAY" are to be interpreted as described in RFC 2119.

---

# 1. Overview

eForm is intentionally designed as a minimal core format.

Specialized domains MAY define profile specifications on top of eForm.

Examples:

- eBill
- eCase

Rules:

- all profiles MUST remain valid eForm containers
- core eForm processing MUST remain possible
- unsupported profiles MUST fail safely
- unsupported profiles MUST NOT break preview rendering

---

# 2. Design Principles

The base eForm format defines:

- visual layout
- structured data
- schema definitions
- optional formulas

The base format intentionally excludes:

- workflows
- business process semantics
- executable logic
- transport protocols
- attachment semantics

Profiles MAY define such features externally without modifying core eForm behavior.

---

# 3. Profile Declaration

Profiles MAY be declared in `manifest.json`.

Example:

```json
{
  "profile": "eBill"
}
```

Rules:

- profile declaration is optional
- unknown profiles MUST be ignored safely
- documents MUST remain renderable without profile support
- the base processing model MUST remain valid

---

# 4. Compatibility Model

Profiles extend eForm but MUST NOT redefine core semantics.

Profiles MUST NOT modify:

- embedded container structure
- SVG processing model
- hexadecimal container encoding
- core field semantics
- deterministic processing requirements

Profiles MAY extend:

- resource types
- metadata
- domain-specific interpretation
- validation models
- external mappings

---

# 5. eBill Profile

The eBill profile defines an invoice-oriented derivation of eForm.

Potential integrations include standards such as:

- XRechnung
- ZUGFeRD

The eBill profile does not redefine invoice standards.

eForm acts as:

- transport container
- visual rendering layer
- integration wrapper

---

## 5.1 Core Principle

In eBill documents:

- invoice XML is authoritative
- SVG preview is visual representation only
- eForm provides deterministic packaging and rendering

The invoice standard remains authoritative for business semantics.

---

## 5.2 Data Model

The standard `data.json` resource MAY be replaced by:

```text
data.xml
```

Rules:

- XML MUST conform to a recognized invoice standard
- XML becomes the primary business data source
- XML MUST remain self-contained
- XML MUST NOT require external resources

---

## 5.3 Example Structure

```text
invoice.ebill
├ preview.svg
└ embedded container
   ├ manifest.json
   ├ schema.json
   ├ data.xml
   ├ layout/
   │   └ invoice.svg
   └ registries/
```

---

## 5.4 Manifest Requirements

Example:

```json
{
  "type": "eform",
  "version": "1.0",
  "profile": "eBill",
  "schema": "schema.json",
  "data": "data.xml"
}
```

Rules:

- manifest MUST declare the profile
- manifest MUST reference the XML resource
- XML becomes authoritative business data

---

## 5.5 Behavior

Rules:

- XML data is authoritative
- preview MUST reflect XML content
- layout values MUST NOT override XML semantics
- computed values MUST NOT modify XML

---

## 5.6 Optional Mapping

Schema definitions MAY provide mapping hints.

Example:

```json
{
  "fields": {
    "f10": {
      "type": "number",
      "source": "/Invoice/LegalMonetaryTotal/PayableAmount"
    }
  }
}
```

Rules:

- mappings are optional
- mappings are implementation-defined
- mappings MUST NOT modify source XML
- mapping behavior MUST remain deterministic

---

## 5.7 Generic Viewer Compatibility

Rules:

- eBill MUST remain valid eForm
- generic viewers SHOULD render the preview
- generic viewers MAY ignore XML semantics
- unsupported invoice standards MUST NOT break rendering

If both resources exist:

```text
data.xml  → authoritative
data.json → optional compatibility layer
```

---

## 5.8 Constraints

Rules:

- XML MUST use UTF-8
- XML MUST remain self-contained
- external resource references are forbidden
- invoice validation is outside eForm scope

---

# 6. eCase Profile

The eCase profile defines a container-oriented derivation.

The goal is grouping related documents into one structured package.

---

## 6.1 Conceptual Structure

```text
case.ecase
├ manifest.json
├ forms/
│   ├ form1.eform
│   └ form2.eform
└ attachments/
    ├ document.pdf
    └ image.png
```

---

## 6.2 Manifest Example

```json
{
  "type": "ecase",
  "version": "1.0",
  "forms": [
    "forms/form1.eform"
  ],
  "attachments": [
    "attachments/document.pdf"
  ]
}
```

---

## 6.3 Behavior

Rules:

- eCase acts as a container only
- contained eForms MUST remain independently valid
- attachments are opaque resources
- attachment semantics are outside eForm scope

---

## 6.4 Attachment Rules

Attachments MAY include:

- PDF documents
- images
- office documents
- arbitrary binary resources

Rules:

- attachments MUST NOT affect eForm semantics
- attachments MUST NOT modify contained forms
- implementations MAY ignore unsupported attachments

---

# 7. Processing Compatibility

Implementations supporting only base eForm SHOULD still be able to:

- extract embedded forms
- render previews
- process standard resources
- ignore unsupported profile extensions safely

Profiles MUST degrade gracefully.

---

# 8. Naming Rules

Reserved profile names include:

- eForm
- eBill
- eCase

Rules:

- reserved names SHOULD only be used by compliant specifications
- incompatible formats MUST NOT reuse reserved identifiers

---

# 9. Future Profiles

Future profiles MAY define additional use cases such as:

- legal filings
- archival bundles
- healthcare forms
- procurement workflows
- invoice archives

Rules:

- extensions MUST remain optional
- unsupported extensions MUST fail safely
- base eForm processing MUST remain possible

---

# 10. Determinism Requirement

Profiles MUST preserve deterministic behavior.

Given identical:

- container resources
- schema
- data
- layout
- formulas

compliant implementations SHOULD produce semantically equivalent results.

Profiles MUST NOT introduce:

- executable behavior
- runtime scripting
- nondeterministic processing

---

# 11. Relationship to Core Specification

This document extends the core eForm specification.

If conflicts occur:

```text
core eForm specification
→ overrides profile definitions
```

Profiles MAY extend behavior but MUST NOT invalidate core guarantees.
