# Mapping and Semantics Guide

Project: open-eform  

The specification version is defined in `README.md`.

This document provides guidance for semantic field identifiers and mapping eForm data to external systems.

This document is informative and non-normative.

The goals are to:

- improve interoperability
- support automation
- preserve simplicity of the core eForm format

---

# 1. Purpose

eForm intentionally separates:

- document structure
- visual layout
- structured data
- semantic interpretation

Semantic interpretation and system integration are external concerns.

This document describes recommended approaches for:

- semantic identifiers
- mapping models
- interoperability conventions

---

# 2. Core Principles

---

## 2.1 Separation of Concerns

The core eForm specification defines:

- container structure
- layout binding
- schema structure
- data representation

The core specification does not define:

- business semantics
- database structures
- integration workflows
- application-specific mappings

These concerns belong to:

- publishers
- integrators
- domain-specific profiles
- external systems

---

## 2.2 Optional Semantics

Semantic identifiers are optional.

Rules:

- semantics must not affect document validity
- semantics must not affect rendering
- semantics must not alter processing behavior
- implementations may ignore semantics safely

---

## 2.3 System Independence

Semantic identifiers should remain independent from:

- internal database schemas
- application code
- vendor-specific models

This improves:

- portability
- interoperability
- long-term maintainability

---

## 2.4 Privacy Considerations

Semantic identifiers should avoid exposing:

- internal system structures
- sensitive implementation details
- proprietary database naming

Recommended:

```text
person.name
```

Avoid:

```text
sap_customer_master_tbl.customer_name
```

---

# 3. Semantic Identifiers

---

## 3.1 Purpose

Semantic identifiers describe the meaning of fields independently from field identifiers.

Example:

```json
{
  "f1": {
    "type": "string",
    "semantic": "person.name"
  }
}
```

Here:

- `f1` → stable structural identifier
- `person.name` → semantic meaning

---

## 3.2 Recommended Structure

Recommended format:

```text
category.field
category.subCategory.field
```

Examples:

```text
person.name
person.birthDate
address.street
invoice.total
invoice.currency
```

---

## 3.3 Naming Rules

Recommended conventions:

- lowercase letters
- dot notation
- descriptive naming
- stable identifiers

Avoid:

- spaces
- special characters
- unnecessary abbreviations

Recommended:

```text
invoice.total
```

Avoid:

```text
invTot
```

---

## 3.4 Optional Namespaces

Optional namespaces may be used.

Examples:

```text
gov.de.tax.person.id
com.example.customer.number
```

Use cases:

- large ecosystems
- shared registries
- conflict avoidance

---

## 3.5 Stability

Semantic identifiers should remain stable over time.

Changing semantic identifiers may break:

- mappings
- automation
- interoperability

Recommended:

- reuse existing semantics where possible
- introduce new semantics conservatively

---

# 4. Minimal Semantic Convention

This section defines a lightweight recommended convention.

The convention is:

- optional
- extensible
- non-binding

It is not intended to be a universal ontology.

---

## 4.1 Recommended Categories

| Category | Description |
|---|---|
| person | individual data |
| address | postal address |
| contact | communication data |
| organization | company or institution |
| invoice | invoice-related data |
| payment | payment information |
| document | document metadata |
| system | technical fields |

---

## 4.2 Examples

Examples:

```text
person.name
person.birthDate
address.street
address.postalCode
contact.email
organization.name
invoice.total
invoice.currency
payment.amount
document.date
```

---

## 4.3 Date and Time Fields

Recommended patterns:

```text
person.birthDate
document.createdAt
invoice.issueDate
```

Recommended formats:

- ISO 8601
- profile-defined standards

---

## 4.4 Identifiers

Recommended patterns:

```text
person.id
organization.id
invoice.number
document.id
```

---

## 4.5 Financial Fields

Examples:

```text
invoice.total
invoice.tax
payment.amount
payment.currency
```

---

## 4.6 Namespaced Examples

Examples:

```text
gov.de.tax.person.id
org.example.invoice.total
```

---

# 5. Mapping Concepts

---

## 5.1 Overview

Mappings define how eForm data is transferred into external systems.

Mappings are external configuration.

Mappings are not part of the core eForm specification.

---

## 5.2 Field-Based Mapping

Example:

```text
f1 → customer.first_name
f2 → invoice.total_amount
```

Advantages:

- simple
- deterministic
- implementation-friendly

Limitations:

- weak interoperability
- tied to specific forms

---

## 5.3 Semantic-Based Mapping

Example:

```text
person.name → customer.first_name
invoice.total → invoice.total_amount
```

Advantages:

- reusable mappings
- easier automation
- better interoperability

Limitations:

- depends on semantic consistency

---

# 6. Mapping Configuration Examples

---

## 6.1 Field Identifier Mapping

Example:

```json
{
  "mappings": {
    "f1": "db.customer.first_name",
    "f2": "db.invoice.total"
  }
}
```

---

## 6.2 Semantic Mapping

Example:

```json
{
  "semanticMappings": {
    "person.name": "db.customer.first_name",
    "invoice.total": "db.invoice.total"
  }
}
```

---

# 7. Import Integration Workflow

Typical processing:

```text
1. load data resources
2. resolve schema fields
3. evaluate semantics (optional)
4. apply mappings
5. normalize values
6. validate results
7. integrate into target system
```

Rules:

- mappings should remain external configuration
- mappings should not alter original documents
- mappings should remain deterministic

---

# 8. Mapping Strategies

Possible strategies include:

- direct database mapping
- API payload mapping
- XML transformation
- staging model normalization
- domain object mapping

The eForm specification intentionally does not mandate any strategy.

---

# 9. Repeating Groups Mapping

Repeating groups should remain structured collections.

Example:

```json
{
  "entries": [
    {
      "f6": 100
    },
    {
      "f6": 200
    }
  ]
}
```

Recommended mapping:

```text
entries[]
```

Avoid:

```text
f6_1
f6_2
f6_3
```

Rules:

- group order should be preserved
- item structure should remain stable

---

# 10. Computed Fields

Computed fields are derived values.

Rules:

- computed values should not be treated as authoritative source data
- integrations may recompute values
- integrations should distinguish:
  - stored input
  - derived values

---

# 11. Best Practices

---

## 11.1 For Form Designers

Recommended:

- use stable field identifiers
- define semantics where useful
- avoid implementation-specific naming

Avoid:

- embedding backend structures
- using unstable semantic identifiers

---

## 11.2 For Importers

Recommended:

- support field-based mapping
- support semantic mapping
- allow mapping overrides
- isolate mapping configuration from code

---

## 11.3 For Architects

Recommended:

- use staging systems
- validate before integration
- separate semantics from implementation details

---

# 12. Limitations

Semantic identifiers:

- do not guarantee interoperability
- do not enforce validation
- do not define canonical business logic

Mappings:

- remain implementation-specific
- require maintenance
- may evolve independently

---

# 13. Future Directions

Possible future extensions include:

- shared semantic registries
- standardized vocabularies
- mapping discovery systems
- automated integration tooling
- domain-specific semantic profiles

Rules:

- future extensions should remain optional
- backward compatibility should be preserved
- core eForm simplicity should remain intact

---

# 14. Determinism Requirement

Mappings should remain deterministic.

Given identical:

- documents
- schema
- mappings
- semantics

processing should produce semantically equivalent results.

Mappings should avoid:

- runtime heuristics
- nondeterministic inference
- hidden side effects

---

# 15. Relationship to Core Specification

This document supplements the core eForm specification.

If conflicts occur:

```text
core eForm specification
→ overrides mapping guidance
```

Semantic interpretation must never invalidate base eForm behavior.
