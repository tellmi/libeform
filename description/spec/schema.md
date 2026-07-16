# eForm Schema Specification

Project: open-eform  

The specification version is defined in `README.md`.

This document defines the schema model used by eForm documents.

It is part of the eForm specification.

---

# Normative Language

The key words "MUST", "MUST NOT", "SHOULD", and "MAY" are to be interpreted as described in RFC 2119.

---

# 1. Purpose

The schema defines the logical structure of the form.

It describes:

- field types
- field modes
- validation hints
- standard references
- semantic references
- group structures
- optional UI hints

The schema MUST NOT define layout geometry.

Field positions are defined exclusively in SVG layout files using field anchors.

The schema is the authoritative definition of field semantics.

---

# 2. Field Structure

Example:

```json
{
  "fields": {
    "f1": {
      "type": "string",
      "label": "First name",
      "maxLength": 40
    }
  }
}
```

Each field SHOULD correspond to one or more field anchors in the layout.

Example:

```xml
<rect data-eform-field="f1"/>
```

Rules:

- the schema defines logical meaning
- the layout defines visual placement
- the layout MUST NOT redefine schema semantics

---

# 3. Field Properties

Supported properties:

| Property | Description |
|---|---|
| type | field data type |
| label | human-readable label |
| maxLength | expected maximum length |
| required | indicates mandatory field |
| pattern | optional validation pattern |
| standard | reference to a standard registry entry |
| semantic | semantic reference |
| options | allowed values for selection fields |
| ui | optional UI hints |
| mode | field mode (`input`, `constant`, `computed`) |
| precision | display and normalization precision hint |
| min | optional numeric minimum |
| max | optional numeric maximum |
| step | optional numeric increment hint |

Rules:

- unknown properties MUST be ignored
- properties MUST NOT alter canonical stored values
- properties provide hints unless explicitly defined otherwise

---

## 3.1 maxLength

Defines expected maximum capacity.

Rules:

- MAY restrict input behavior
- MUST NOT enforce canonical validation
- MUST NOT alter stored data
- interpretation (characters vs bytes) is implementation-specific

---

## 3.2 precision

Precision defines an optional normalization and display hint for numeric values.

Rules:

- precision MUST NOT affect canonical computation semantics
- implementations MAY use precision for display formatting
- implementations MAY use precision for normalized input handling
- absence of precision implies no preferred formatting

---

# 4. Field Types

Supported field types:

```text
string
number
date
boolean
selection
signature
```

Rules:

- unsupported field types MUST fall back to string behavior
- number fields MUST represent JSON numbers only
- boolean values MUST be `true` or `false`

---

## 4.1 String

Represents textual content.

Rules:

- values MUST be JSON strings
- empty strings are valid values

---

## 4.2 Number

Represents numeric values.

Rules:

- values MUST be valid JSON numbers
- implementations MUST NOT silently convert invalid values

---

## 4.3 Date

Represents calendar dates.

Recommended canonical format:

```text
YYYY-MM-DD
```

Rules:

- implementations MAY support localized display formatting
- canonical stored representation SHOULD remain stable

---

## 4.4 Boolean

Represents binary values.

Allowed values:

```text
true
false
```

---

## 4.5 Selection

Represents one selected value from a defined set.

Rules:

- values MUST match either:
  - the schema-defined `options`, or
  - the entries defined by the referenced `standard`
- layout MUST NOT introduce additional values
- selection fields MUST define exactly one of:
  - `options`
  - `standard`

---

## 4.6 Signature

Signature represents SVG-based drawing content.

Canonical stored structure:

```json
{
  "type": "svg",
  "value": "<svg ...>"
}
```

Rules:

- signature content MUST be treated as untrusted SVG
- implementations MUST sanitize signature SVG
- signatures SHOULD remain self-contained

---

# 5. UI Hints

Fields MAY define optional UI hints.

Example:

```json
{
  "f22": {
    "type": "number",
    "min": 0,
    "max": 10,
    "step": 1,
    "ui": {
      "widget": "slider"
    }
  }
}
```

Example widgets:

```text
text
textarea
checkbox
radio
dropdown
slider
```

Rules:

- UI hints are optional
- UI hints MUST NOT alter canonical values
- implementations MAY ignore UI hints entirely

---

# 6. Validation Hints

Validation hints provide guidance only.

Examples:

```text
maxLength
pattern
required
```

Rules:

- validation hints MUST NOT enforce canonical validity
- receiving systems remain responsible for validation
- implementations MUST NOT reject values solely because validation hints fail
- values MUST still conform to declared field types

---

# 7. Standard References

A field MAY reference an externally defined standard using the `standard` property.

Example:

```json
{
  "f7": {
    "type": "string",
    "standard": "std_email"
  }
}
```

Example standard identifiers:

```text
std_email
std_e164
std_iban
std_bic
std_iso3166
std_iso4217
```

Standard identifiers reference entries in:

```text
registries/standards.json
```

Rules:

- standard references are optional
- referenced standards MUST identify an existing registry entry
- implementations MUST ignore unknown standards safely
- failure to resolve a standard MUST NOT terminate processing
- implementations MAY resolve standards through registries
- implementations MAY use registry metadata for:
  - validation
  - formatting
  - user interface hints
  - interoperability
---

# 8. Semantic Property

The semantic property provides external semantic meaning.

Example:

```json
{
  "f1": {
    "type": "string",
    "semantic": "person.name"
  }
}
```
For maximum interoperability, semantic names SHOULD be English and use lower_snake_case.

Rules:

- semantics MUST NOT affect rendering
- semantics MUST NOT affect validation
- semantics MUST NOT affect layout geometry

---

# 9. Field Identifiers

Field identifiers:

- MUST be unique within their scope
- MUST match:

```text
^f[1-9][0-9]*$
```

- MUST NOT contain leading zeros

Examples:

```text
f1
f2
f25
```

Rules:

- identifiers MUST NOT contain semantic meaning
- identifiers MUST remain stable across revisions

---

# 10. Field Modes

Each field MUST operate in exactly one mode.

Supported modes:

```text
input
constant
computed
```

---

## 10.1 input

Rules:

- default mode
- value is user-editable
- value is stored in `data.json`

---

## 10.2 constant

Rules:

- value is fixed
- value MUST be stored in `data.json`
- value MUST NOT be user-editable
- value MUST remain globally scoped

---

## 10.3 computed

Rules:

- value is derived from formulas
- value MUST NOT be user-editable
- value MUST NOT be stored in canonical form data
- value MUST be recalculated during processing
- value SHOULD have a corresponding formula definition
- if no valid formula exists, value MUST be undefined

---

## 10.4 Mode Rules

Rules:

- absent mode implies `input`
- mode interpretation MUST remain deterministic
- implementations MUST enforce read-only behavior for:
  - constant fields
  - computed fields
- legacy properties such as `isComputed` MUST be ignored

---

# 11. Repeating Groups

Schemas MAY define repeating groups.

A repeating group represents an ordered collection of items.

Each item contains values for a defined field set.

Example:

```json
{
  "groups": {
    "entries": {
      "type": "array",
      "fields": {
        "f4": { "type": "date" },
        "f5": { "type": "string" },
        "f6": { "type": "number" },
        "f7": { "type": "number" }
      }
    }
  }
}
```

Rules:

- group names MUST be unique
- group fields MUST reference valid identifiers
- group item order MUST be preserved
- group items MUST preserve structure

---

# 12. Field Scope

Field values are resolved by scope.

Scopes:

```text
root
group(groupName, index)
```

Rules:

- root fields have exactly one value
- group fields have one value per group item
- field identifiers MAY be reused across scopes

A field instance is defined as:

```text
(fieldID, scope)
```

---

# 13. Field Consistency

All occurrences of a field within the same scope MUST represent identical values.

Rules:

- multiple anchors for the same field MUST remain synchronized
- group instances MUST remain isolated from each other

---

# 14. Data Mapping

Canonical data is stored in:

```text
data.json
```

Example:

```json
{
  "f1": "Anna",
  "f2": "Müller",
  "entries": [
    { "f6": 100 },
    { "f6": 200 }
  ]
}
```

Rules:

- keys MUST match schema identifiers
- group data MUST use arrays
- unknown fields MUST be ignored
- values MUST match declared types

---

# 15. Field Anchor Mapping

Field mapping is defined using:

```text
data-eform-field
```

Example:

```xml
<rect data-eform-field="f1"/>
```

Rules:

- mapping MUST remain direct
- layout files MUST NOT introduce unknown fields
- unknown layout field identifiers MUST be ignored safely

---

# 16. Layout Metadata Interaction

Layout files MAY contain metadata.

Example:

```xml
<rect
  data-eform-field="f1"
  data-eform-type="string"/>
```

Rules:

- schema definitions always override layout metadata
- layout metadata is optional
- layout metadata MUST remain non-authoritative

---

# 17. Selection Fields

Selection fields MUST define exactly one of:

- options
- standard

Example:

```json
{
  "f21": {
    "type": "selection",
    "options": [
      "email",
      "phone",
      "none"
    ]
  }
}
```

Rules:

- if both exist, `options` take precedence
- values MUST match allowed entries
- layout files MUST NOT introduce additional values

---

# 18. Determinism Requirement

Given identical:

- schema
- input data

all compliant implementations MUST interpret fields identically.

Implementation-specific interpretation is not allowed for:

- field types
- field identifiers
- field modes
- computed behavior
- group structure

---

# 19. Forward Compatibility

Implementations MUST:

- ignore unknown properties
- ignore unsupported field types using string fallback behavior
- ignore unknown UI hints
- ignore unknown metadata safely

---

# 20. Backward Compatibility

Backward-compatible changes include:

- adding optional properties
- adding optional UI hints
- adding new field types with defined fallback behavior

Non-backward-compatible changes include:

- altering existing semantics
- redefining field mode behavior
- changing canonical type interpretation

---

# 21. Security Requirements

Schema content MUST be treated as untrusted input.

Implementations MUST NOT allow schema content to:

- execute code
- load resources
- define executable behavior
- override processing rules dynamically

Schemas are declarative only.

---

# 22. Processing Constraints

Implementations SHOULD limit:

- schema size
- nesting depth
- group complexity
- option count
- metadata size

Limits MUST fail safely and deterministically.

---

# 23. Canonical Behavior

The canonical behavior of schemas is:

- declarative
- deterministic
- non-executable
- implementation-independent

Schemas define logical form structure only.
