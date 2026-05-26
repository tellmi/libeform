# eForm Designer Guide

Project: open-eform  

The specification version is defined in `README.md`.

This guide explains how to create eForm layouts using vector design tools such as Inkscape.

The visual structure of an eForm is defined using SVG.

Interactive behavior is attached through field anchors embedded in the SVG layout.

This document is informative but aligned with the normative eForm specifications.

---

# 1. Purpose

The layout defines:

- page geometry
- visual structure
- printable representation
- field positioning

The layout does not define:

- data semantics
- validation
- formulas
- business logic

These responsibilities belong to the schema and data resources.

---

# 2. Page Setup

Create the document using real-world dimensions.

Example for A4:

```text
width: 210 mm
height: 297 mm
```

Example SVG root element:

```xml
<svg
  width="210mm"
  height="297mm"
  viewBox="0 0 210 297">
```

Rules:

- the `viewBox` defines the coordinate system
- coordinates SHOULD correspond to real-world units
- millimeter-based layouts are recommended
- layouts SHOULD remain printable without scaling artifacts

---

# 2.1 Coordinate System

Rules:

- origin `(0,0)` is top-left
- x-axis increases to the right
- y-axis increases downward

Design recommendation:

```text
1 user unit = 1 millimeter
```

This simplifies print-oriented layout design.

---

# 2.2 Multi-Page Forms

Each page MUST be represented by one SVG file.

Example:

```text
layout/default/page1.svg
layout/default/page2.svg
```

Rules:

- page order is defined by `manifest.json`
- pages SHOULD use consistent dimensions
- pages SHOULD share a consistent coordinate system

---

# 2.3 Layout Variants

An eForm MAY define multiple layout variants.

Typical variants:

```text
layout/default/page1.svg
layout/mobile/page1.svg
```

Rules:

- all variants represent the same form
- all schema-defined fields MUST exist in each variant
- variants MAY differ visually and structurally

Design recommendations:

- default layout → paper-oriented
- mobile layout → simplified vertical structure

---

# 3. Designing the Form

Use standard SVG elements for visual design.

Recommended elements:

- text
- line
- rect
- path
- g

Example:

```xml
<text x="20" y="60">
  First name
</text>
```

Rules:

- layouts SHOULD resemble traditional forms
- labels MUST remain readable
- structure MUST remain understandable without interaction

---

# 4. Creating Field Areas

A field area defines the interactive geometry of a field.

Example:

```xml
<rect
  x="70"
  y="65"
  width="100"
  height="10"/>
```

Rules:

- geometry defines the interactive region
- field regions SHOULD match expected input size
- interactive regions SHOULD NOT overlap

---

# 5. Defining Field Anchors

Field anchors connect layout geometry to schema fields.

Use:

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

- anchor identifiers MUST match schema field identifiers
- anchors define binding only
- anchors MUST NOT define semantics

---

# 5.1 Multiple Representations

Multiple anchors MAY reference the same field.

Example:

```xml
<text data-eform-field="f5"/>
<rect data-eform-field="f5"/>
```

Rules:

- all occurrences MUST remain synchronized
- all occurrences within the same scope represent the same value

---

# 5.2 Recommended Anchor Geometry

Recommended anchor shapes:

- rect
- circle
- ellipse
- path

Recommendations:

- rectangular regions are easiest to maintain
- interaction areas SHOULD remain visually aligned
- anchor geometry SHOULD closely match rendered values

Avoid:

- extremely small anchors
- hidden interaction regions
- overlapping interactive areas

---

# 6. Repeating Groups

Repeating groups define dynamic collections of items.

Use:

```text
data-eform-group
```

Example:

```xml
<g data-eform-group="entries">

  <g data-eform-role="template">

    <text x="20" y="100">
      Date
    </text>

    <rect
      data-eform-field="f4"
      x="60"
      y="95"
      width="30"
      height="10"/>

    <text x="100" y="100">
      Amount
    </text>

    <rect
      data-eform-field="f6"
      x="140"
      y="95"
      width="30"
      height="10"/>

  </g>

</g>
```

Rules:

- group names MUST match schema definitions
- template defines one repeated item
- viewers replicate the template per group entry

---

# 6.1 Repeating Group Design Recommendations

Recommended:

- consistent row heights
- aligned columns
- sufficient vertical spacing
- avoidance of overlapping dynamic content

Avoid:

- variable geometry inside templates
- overlapping replicated regions

---

# 7. Multi-Option Fields

Selection fields MAY use multiple visual elements.

Use:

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

- each element defines exactly one value
- values MUST match schema options
- only selection fields MAY use option anchors

---

# 8. Example Field Layout

Example:

```xml
<text x="20" y="60">
  First name
</text>

<rect
  data-eform-field="f1"
  x="70"
  y="65"
  width="100"
  height="10"/>
```

Result:

- text defines visual label
- rectangle defines interaction area
- viewer attaches editing behavior automatically

---

# 9. Visual Styling

Field areas SHOULD remain visually recognizable.

Example:

```css
.field {
  fill: none;
  stroke: black;
  stroke-width: 0.3;
}
```

Rules:

- styling MUST NOT affect geometry
- styling MUST preserve readability
- layouts SHOULD remain printable

---

# 9.1 Recommended Visual Design

Recommended:

- clear labels
- visible field boundaries
- consistent spacing
- moderate contrast
- printable styling

Avoid:

- dense layouts
- overlapping fields
- excessive decoration
- dependency on color alone

---

# 10. Field Modes and Visual Design

Field behavior is defined in the schema.

Design implications:

- input fields → SHOULD appear editable
- constant fields → MAY appear fixed
- computed fields → MAY be visually distinguished

Possible computed-field styling:

- shaded background
- bold value
- bordered summary area

Rules:

- layout MUST NOT override schema mode
- visual distinction is optional

---

# 11. Mobile Layout Recommendations

For mobile-oriented variants:

Recommended:

- vertical stacking
- large touch regions
- section separation
- reduced table density

Avoid:

- small interaction targets
- wide tables
- tightly packed controls

---

# 12. Fonts

Fonts MAY optionally be embedded.

Example container path:

```text
fonts/
```

Rules:

- embedded fonts are optional
- fallback fonts MUST remain supported
- layouts MUST remain readable without embedded fonts

Recommended fallback families:

- sans-serif
- serif
- monospace

---

# 13. Printable Design

Layouts SHOULD remain printable on standard paper sizes.

Recommendations:

- preserve margins
- avoid clipped regions
- maintain readable font sizes
- avoid excessive decoration

Printable readability is a core design goal of eForm.

---

# 14. Layering Recommendations

Recommended SVG layer structure:

```text
background
labels
field geometry
decorations
```

Recommendations:

- labels SHOULD remain above background graphics
- field regions SHOULD remain identifiable
- decorative elements SHOULD NOT obscure fields

---

# 15. Safe SVG Usage

Layouts SHOULD use only safe SVG features.

Recommended:

- declarative geometry
- static text
- simple grouping

Avoid:

- scripts
- animations
- external resources
- embedded HTML
- complex filter chains

The layout SHOULD remain deterministic and self-contained.

---

# 16. Preview Awareness

The layout is not the final preview.

Preview rendering later combines:

- layout
- canonical data
- computed values

Designers SHOULD therefore:

- leave sufficient text space
- anticipate variable content length
- avoid clipping-sensitive designs

---

# 17. Accessibility Recommendations

Recommended:

- readable font sizes
- clear labels
- consistent spacing
- sufficient contrast
- visible interaction regions

Avoid:

- color-only meaning
- extremely small text
- visually ambiguous structures

---

# 18. Canonical Design Philosophy

eForm layouts are intended to behave like durable printable documents.

Design goals include:

- readability
- stability
- deterministic rendering
- long-term maintainability

The layout should resemble a structured document rather than a dynamic web application.
