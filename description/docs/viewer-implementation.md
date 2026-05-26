# eForm Viewer Implementation Guide

This document describes how to implement an eForm viewer or editor.

The goal is to provide:

- deterministic behavior
- implementation consistency
- secure document handling
- predictable rendering and editing

A viewer may support:

- rendering
- editing
- computation
- validation assistance
- saving

All processing must remain deterministic.

---

# 1. Viewer Responsibilities

A viewer is responsible for:

- opening `.eform` documents
- extracting the embedded container
- loading structured resources
- rendering layouts
- binding data to fields
- optionally editing values
- optionally evaluating formulas
- optionally regenerating previews

The viewer must treat all input as untrusted.

---

# 2. eForm Loading

An `.eform` file consists of:

```text
SVG preview
+ embedded hexadecimal ZIP container
```

The file itself must not be treated as a ZIP archive.

---

## 2.1 Loading Process

The recommended loading sequence is:

```text
1. parse SVG document
2. locate container markers
3. extract hexadecimal payload
4. decode hexadecimal payload
5. open ZIP container
6. read manifest.json
7. load schema
8. load data
9. load selected layout variant
10. evaluate formulas (optional)
11. bind fields
12. render output
```

Processing must be deterministic.

---

## 2.2 Container Extraction

The embedded container is located inside the root SVG element.

Canonical structure:

```xml
<!-- eform-container:start -->
HEX_PAYLOAD
<!-- eform-container:end -->
```

Rules:

- content outside the root svg element must be ignored
- whitespace inside the payload may be ignored
- hexadecimal payload must use lowercase characters only

---

# 3. Manifest Processing

The viewer loads:

```text
manifest.json
```

Typical structure:

```json
{
  "type": "eform",
  "version": "1.0",
  "layout": [
    "layout/default/page1.svg"
  ],
  "schema": "schema.json",
  "data": "data.json"
}
```

The manifest defines:

- layout resources
- schema resource
- data resource
- formulas resource (optional)
- profile information (optional)

Unknown properties must be ignored.

---

# 4. Layout Selection

An eForm may contain multiple layout variants.

Examples:

```text
layout/default/page1.svg
layout/mobile/page1.svg
```

Rules:

- viewers may choose any available variant
- selection may depend on:
  - viewport
  - device
  - user preference
- the `default` variant should be preferred when available

Layout selection must not affect:

- data interpretation
- formulas
- field values
- scope resolution

---

# 5. Layout Processing

Layouts are SVG documents.

Layouts define:

- geometry
- field positions
- printable structure

Layouts do not define:

- semantics
- validation logic
- field meaning

---

## 5.1 Allowed SVG Elements

Supported elements:

```text
svg
g
rect
line
path
circle
ellipse
polyline
polygon
text
tspan
```

Unsupported or unsafe elements must be removed or ignored.

---

## 5.2 Forbidden Features

The following must not be processed:

```text
script
foreignObject
iframe
object
embed
image
style
```

External resources must not be loaded.

---

# 6. Field Detection

Fields are identified using:

```text
data-eform-field
```

Example:

```xml
<rect
  data-eform-field="f1"
  x="70"
  y="65"
  width="100"
  height="10"
/>
```

Rules:

- anchors bind layout to schema fields
- anchors define geometry only
- anchors must not define semantics

---

## 6.1 Multi-Anchor Fields

Multiple anchors may reference the same field.

Rules:

- all anchors within the same scope must remain synchronized
- updating one representation must update all others

---

# 7. Repeating Groups

Repeating groups are declared using:

```text
data-eform-group
```

Example:

```xml
<g data-eform-group="entries">
```

Rules:

- group names must match schema definitions
- groups define repeating contexts

---

## 7.1 Templates

A repeating group may define:

```text
data-eform-role="template"
```

Rules:

- template defines a single group instance
- viewers must replicate the template for each data item
- geometry and positioning must be preserved

---

## 7.2 Group Scope Resolution

Fields inside groups resolve to:

```text
(groupName, index)
```

Fields outside groups resolve to:

```text
root scope
```

All field occurrences within the same scope must share the same value.

---

# 8. Data Binding

Values are loaded from:

```text
data.json
```

Example:

```json
{
  "f1": "Anna"
}
```

Binding rules:

- schema defines field meaning
- layout defines placement
- data defines current values

Structured data is authoritative over preview rendering.

---

# 9. Field Modes

Field behavior is defined by schema mode.

Supported modes:

```text
input
constant
computed
```

---

## 9.1 Input Fields

Behavior:

- editable
- persisted to data.json

---

## 9.2 Constant Fields

Behavior:

- read-only
- persisted to data.json

Constant fields must not be editable.

---

## 9.3 Computed Fields

Behavior:

- derived from formulas
- read-only
- must not be stored in data.json

Computed fields must be recalculated whenever dependencies change.

---

# 10. Field Type Rendering

Suggested rendering behavior:

| Type | Suggested UI |
|---|---|
| string | text input |
| number | numeric input |
| date | date input |
| boolean | checkbox |
| selection | radio or dropdown |
| signature | SVG drawing area |

Rendering implementation is viewer-specific.

---

# 11. Formula Evaluation

Formula resources are optional.

Typical location:

```text
formulas/formulas.json
```

Example:

```json
{
  "formulas": {
    "f3": "f1 - f2"
  }
}
```

---

## 11.1 Formula Processing

Recommended processing:

```text
1. parse formulas
2. build dependency graph
3. detect cycles
4. topologically sort formulas
5. evaluate formulas
6. assign computed values
```

Processing must remain deterministic.

---

## 11.2 Formula Scope

Formulas may reference:

- root fields
- group fields

Group formulas must evaluate per instance.

---

## 11.3 Undefined Values

Undefined propagation rules:

```text
undefined + 5 → undefined
5 * undefined → undefined
```

Undefined values must not implicitly become zero.

---

# 12. Rendering

Rendering combines:

- layout geometry
- field values
- computed values

Preview rendering should remain visually consistent with structured data.

Minor visual differences are acceptable if semantic meaning is preserved.

---

# 13. Editing

Editing support is optional.

If editing is supported:

- changes must update the internal data model
- computed fields must update reactively
- constant fields must remain read-only

The viewer must maintain synchronization between:

- data model
- rendered fields
- computed values

---

# 14. Saving

When saving:

```text
1. update structured data
2. regenerate formulas if needed
3. regenerate preview
4. rebuild ZIP container
5. hexadecimal-encode ZIP
6. embed container into SVG
```

Rules:

- computed values must not be persisted
- preview should reflect current data
- canonical container structure must be preserved

---

# 15. Preview Handling

The preview SVG provides:

- static rendering
- fallback readability
- printable representation

Rules:

- preview is not authoritative
- structured data is authoritative
- viewers should regenerate preview after edits

---

# 16. Error Handling

Viewers must fail safely.

Examples of recoverable problems:

- missing optional resources
- unsupported field types
- invalid formulas
- unknown properties

Rules:

- viewers must not crash
- best-effort rendering should be attempted
- errors may be reported to users

---

# 17. Security Requirements

All input must be treated as untrusted.

Viewers must:

- sanitize SVG
- block external resources
- ignore executable content
- remove event handlers
- disable script execution

Formula execution must remain deterministic and non-executable.

---

# 18. Forward Compatibility

Viewers must support forward compatibility.

Rules:

- unknown properties must be ignored
- unknown optional resources must be ignored
- unsupported extensions should not break rendering

This ensures long-term interoperability.

---

# 19. Determinism Requirement

Given identical input documents:

```text
all compliant viewers must produce equivalent results
```

Implementation-specific behavior must not affect:

- scope resolution
- formula evaluation
- field binding
- data interpretation
- processing order
