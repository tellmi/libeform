# eForm Layout Specification

Project: open-eform  

The specification version is defined in `README.md`.

This document defines the SVG layout model used by eForm documents.

It is part of the eForm specification.

---

# Normative Language

The key words "MUST", "MUST NOT", "SHOULD", and "MAY" are to be interpreted as described in RFC 2119.

---

# 1. Purpose

The layout defines the editable visual structure of an eForm.

Layouts use SVG.

The layout is the authoritative source for:

- page geometry
- field positioning
- editable structure
- printable structure

Layout files MAY contain field anchors that reference fields defined in the schema.

The layout MUST NOT define field semantics.

Field semantics are defined exclusively by the schema.

---

# 2. Page Model

Each page MUST be represented by exactly one SVG file.

Example:

```text
layout/default/page1.svg
layout/default/page2.svg
```

Rules:

- each SVG represents one page
- page order is defined by `manifest.json`
- the order in the layout array MUST be preserved

---

# 2.1 Layout Variants

An eForm MAY define multiple layout variants.

A layout variant is a named collection of pages.

Example:

```text
layout/default/page1.svg
layout/default/page2.svg
layout/mobile/page1.svg
```

Rules:

- each variant MUST follow the same page model
- each variant MUST reference the same schema
- each variant MUST represent the complete form

---

# 2.2 Layout Consistency

All layout variants MUST satisfy:

- all schema-defined field identifiers MUST be present
- no additional field identifiers MAY be introduced

Field occurrences:

- MAY differ in number
- MAY differ in structure
- MUST remain semantically equivalent

---

# 2.3 Field Accessibility

All input fields MUST:

- be present in each layout variant
- be reachable
- be editable unless restricted by schema field mode

Computed and constant fields MAY be visually represented but MUST remain read-only.

---

# 3. Coordinate System

Layouts MUST define a consistent coordinate system.

The root SVG element MUST include a `viewBox`.

Example:

```xml
<svg viewBox="0 0 210 297">
```

Rules:

- origin `(0,0)` is top-left
- x increases to the right
- y increases downward

Interpretation:

- one user unit SHOULD be treated as one millimeter unless defined otherwise

Restrictions:

- transforms MUST NOT alter coordinate interpretation
- CSS MUST NOT affect coordinate calculations

---

# 4. Physical Page Size

Physical dimensions MAY optionally be defined.

Example:

```xml
<svg
  width="210mm"
  height="297mm"
  viewBox="0 0 210 297">
```

Rules:

- physical units are optional
- implementations MUST rely on `viewBox` for layout calculations

---

# 5. Allowed SVG Elements

Layouts MUST use a restricted subset of SVG.

Allowed elements:

- svg
- g
- rect
- line
- path
- circle
- ellipse
- polyline
- polygon
- text
- tspan

Rules:

- any element not listed above MUST be removed or ignored
- grouping elements MUST NOT define semantics
- allowed elements MUST be treated as structural or visual only

---

# 6. Forbidden SVG Features

The following MUST NOT be used:

- script elements
- foreignObject elements
- iframe elements
- object elements
- embed elements
- external resource references
- animations
- filters

Layouts MUST remain fully self-contained.

---

# 6.1 Security Requirements

Layout SVG content MUST be treated as untrusted input.

Implementations MUST:

- remove or ignore any element not listed in Section 5
- remove or ignore forbidden elements listed in Section 6
- remove all event handler attributes (`on*`)
- prevent execution of embedded code
- prevent loading of external resources
- ensure no executable behavior is possible during rendering

---

# 6.2 Attribute Restrictions

Only non-executable attributes MAY be processed.

Implementations MUST:

- ignore any attribute beginning with `on`
- ignore or remove external references in:
  - `href`
  - `xlink:href`
- treat unknown attributes as inert
- ensure attributes do not introduce executable behavior

---

# 6.3 Failure Handling

Invalid or unsafe SVG content MUST NOT cause crashes.

Implementations MUST:

- fail safely
- continue rendering remaining valid content when possible
- or reject the layout entirely if safe rendering cannot be guaranteed

---

# 6.4 CSS Restrictions

CSS is permitted only for basic visual styling.

Implementations MUST:

- ignore any use of `url()` in style attributes
- ignore `@import`
- ignore external stylesheets
- ignore `<style>` elements
- restrict style attributes to non-executable properties

CSS MUST NOT:

- load external resources
- execute code
- affect layout geometry

Recommended allowed CSS properties include:

- fill
- stroke
- stroke-width
- font-size
- font-family
- text-anchor
- opacity

---

# 7. Field Anchors

A field anchor is any SVG element containing:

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
  height="10"/>
```

Rules:

- the value MUST reference a valid schema field
- the `data-eform-*` namespace is reserved
- anchors define binding only
- anchors MUST NOT define field semantics

---

# 7.1 Group Binding

Repeating groups MUST be declared using:

```text
data-eform-group
```

Example:

```xml
<g data-eform-group="entries">
  <text data-eform-field="f6"/>
</g>
```

Rules:

- the group name MUST match a schema-defined group
- group elements define repeating context

---

# 7.2 Template Role

Repeating groups MAY define a template element:

```text
data-eform-role="template"
```

Rules:

- the template defines one group instance structure
- implementations MUST replicate the template for each group item
- replicated instances MUST preserve geometry and positioning

---

# 7.3 Field Resolution Context

Field anchors MUST resolve according to context:

- outside a group → root scope
- inside a group → current group instance

All field occurrences within the same scope MUST represent identical values.

---

# 8. Field Geometry

Field geometry is defined by the anchor element.

Supported anchor shapes include:

- rect
- circle
- ellipse
- path
- text

Rules:

- the interactive region MUST be based on the element bounding box
- geometry MUST be interpreted in layout coordinate space

---

# 9. Field Metadata

Field anchors MUST include:

```text
data-eform-field
```

Allowed additional eForm attributes:

- `data-eform-value`
- `data-eform-group`
- `data-eform-role`
- `data-eform-type`

Rules:

- no additional `data-eform-*` attributes are allowed
- all field semantics MUST be defined in `schema.json`
- layout metadata MUST remain optional and non-authoritative

---

# 10. Visual Field Indicators

Field anchors MAY be visible placeholders.

Example:

```xml
<rect
  class="field"
  data-eform-field="f1"
  x="70"
  y="65"
  width="100"
  height="10"/>
```

Rules:

- styling MUST NOT affect geometry
- CSS MAY only affect appearance
- implementations MUST NOT derive semantics from styling

---

# 10.1 Multi-Option Fields

Multiple elements MAY represent one field.

Each option MAY define:

```text
data-eform-value
```

Example:

```xml
<circle
  data-eform-field="f21"
  data-eform-value="email"/>

<circle
  data-eform-field="f21"
  data-eform-value="phone"/>
```

Rules:

- each element MUST define exactly one option value
- values MUST match schema-defined options
- layout MUST NOT introduce new values
- this mechanism is only valid for selection fields

---

# 11. Fonts

Fonts MAY optionally be embedded inside the container.

Example:

```text
fonts/
```

Rules:

- embedding is optional
- implementations MUST support fallback fonts
- layout MUST remain readable without embedded fonts

---

# 12. Layout vs Preview

Layout:

- defines editable structure
- contains field anchors
- MAY contain placeholders
- MAY contain repeated field representations

Preview:

- represents filled form state
- MUST contain final rendered values
- MUST NOT contain editable field anchors
- MUST NOT contain scripts
- MUST remain standalone readable SVG

The preview is the canonical human-readable representation.

---

# 13. Static Readability

Layouts SHOULD remain understandable without specialized software.

Design recommendations:

- labels SHOULD remain visible
- field regions SHOULD remain recognizable
- structure SHOULD resemble traditional forms

Static readability improves accessibility and long-term usability.

---

# 14. Preview Generation

Preview rendering SHOULD be generated from:

- layout
- canonical data
- computed values

Computed values override stored values during preview rendering.

Preview rendering MUST remain deterministic.

---

# 15. Determinism Requirement

Given identical:

- layout
- schema
- data
- computed values

all compliant implementations SHOULD produce semantically equivalent rendered output.

Minor visual differences are acceptable.

Semantic meaning and field content MUST remain equivalent.

---

# 16. Embedded Container Relationship

Layout SVG files are distinct from the outer preview SVG container.

Rules:

- layout files define editable structure only
- the embedded ZIP container exists only in the outer `.eform` SVG document
- layout files themselves MUST NOT embed containers

The outer `.eform` document is the canonical transport container.

---

# 17. Processing Constraints

Implementations SHOULD limit:

- SVG complexity
- path complexity
- node count
- nesting depth
- rendered page size

Limits MUST fail safely and deterministically.

---

# 18. Canonical Behavior

The canonical behavior of layouts is:

- declarative
- deterministic
- self-contained
- non-executable
- geometry-oriented

Layouts are intended solely to define editable visual structure for eForm documents.
