# Reengineering_PDF_principle.md

## Goal

Transform an existing PDF form into an eform package.

The objective is not a pixel-perfect PDF clone.

The objective is a complete reconstruction of all information contained in the original form.

---

## Core Principle

Completeness is more important than geometric precision.

All information must be preserved:

- fields
- labels
- headings
- explanatory texts
- lines
- frames
- checkboxes
- radio buttons
- page numbers
- footers

Minor geometric deviations are acceptable.
All reengineering artifacts shall be page-aware.

---

## PDF Import Workflow

### Step 1: Analyze the PDF

Extract:

- pages
- form fields
- field types
- field positions
- field dimensions
- visible texts
- graphical elements

---

### Step 1a: Extract a Structural SVG

Before creating the analysis.yaml, generate a structural SVG representation of each PDF page.

Goal:

- preserve visible texts
- preserve lines
- preserve rectangles
- preserve page structure
- preserve field positions

The generated SVG is not the final page layout.

It is an intermediate extraction artifact.

Example workflow:

```text
PDF
 ↓
AcroForm extraction
 ↓
SVG extraction
 ↓
layout_page1.svg
```

---

### Step 1b: Extract AcroForm Information

If the PDF contains AcroForm fields, extract:

- field names
- field types
- field positions
- field dimensions
- field order

The field order determines the generated eform field IDs.

Example:

```text
PDF field order

1. Vorname/Name
2. Straße
3. Telefon
4. PLZ/Ort
5. Datum
```

becomes:

```text
f1
f2
f3
f4
f5
```

The generated field ID becomes the permanent technical identity of the field.

---

### Step 1c: Attach eform Field Anchors

Create technical field anchors based on the extracted AcroForm fields.

Example:

```xml
<rect data-eform-field="f1"/>

<rect data-eform-field="f2"/>

<rect data-eform-field="f3"/>
```

The anchors are inserted into the structural SVG.

Result:

```text
layout_page1.svg
```

---

### Step 1d: Create a Structured SVG

Add logical structure groups.

Example:

```text
header
guardian-data
court-data
ward-data
introduction
section-1
section-2
section-3
```

Result:

```text
layout_page1_structured.svg
```

This SVG now contains:

- visible texts
- lines
- rectangles
- page structure
- field anchors

and serves as the primary source for generating the analysis.yaml.

---

### Step 1e: Classify SVG Elements

The structured SVG contains all extracted visual elements of the original PDF.

Before creating the analysis.yaml, all SVG elements should be automatically classified.

Supported SVG element types:

```text
TEXT
RECTANGLE
LINE
CIRCLE
```

The classification process converts low-level graphical objects into semantic form elements.

---

#### Text Classification

Text elements are classified according to their spatial relationship to form fields.

```text
Text above or next to a field
    → field.label

Text next to a radio button
    → option.label

Text without field relationship
    → static_element.text
```

Example:

```text
Vorname/Name d. Betreuers/Vormunds/Pflegers
```

becomes:

```yaml
label: Vorname/Name d. Betreuers/Vormunds/Pflegers
```

Example:

```text
ja
```

becomes:

```yaml
options:
  - value: yes
    label: ja
```

Example:

```text
Sehr geehrte Damen und Herren,
```

becomes:

```yaml
static_elements:
  - type: text
    text: Sehr geehrte Damen und Herren,
```

---

#### Rectangle Classification

Rectangles are classified according to their relationship to field anchors.

```text
Rectangle with field anchor
    → field.geometry

Rectangle without field anchor
    → static_element.rectangle
```

Example:

```yaml
geometry:
  type: rectangle

  x: 10
  y: 20

  width: 80
  height: 6
```

---

#### Circle Classification

Circles are typically radio buttons.

```text
Circle associated with field option
    → option.geometry

Circle without field relationship
    → static_element.circle
```

Example:

```yaml
options:

  - value: yes

    geometry:
      type: circle

      x: 100
      y: 50

      radius: 1.5
```

---

#### Line Classification

Lines are typically layout elements.

```text
Line
    → static_element.line
```

Example:

```yaml
type: line

geometry:

  x1: 0
  y1: 100

  x2: 210
  y2: 100
```

---

#### Classification Result

The classification process generates the canonical analysis.yaml.pych

Workflow:

```text
PDF
 ↓
AcroForm extraction
 ↓
SVG extraction
 ↓
layout_page1_structured.svg
 ↓
SVG element classification
 ↓
analysis.yaml
```

The goal is to preserve all information contained in the original PDF while converting graphical elements into semantic form structures.

---

### Benefits

- The classification process is performed only once.
- Future PDF imports follow the same workflow.
- analysis.yaml becomes a generated artifact rather than a manually maintained file.
- PDF reconstruction and new form design converge on the same intermediate representation.

Key principle:

> analysis.yaml becomes a generated artifact rather than a manually maintained file.

---
### Step 2: Create an analysis.yaml

The analysis.yaml should preferably be generated from the structured SVG and AcroForm metadata.

Example workflow:

```text
PDF
 ↓
layout_page1_structured.svg
 ↓
analysis.yaml
```

This approach minimizes information loss and preserves all visible PDF elements.

The analysis.yaml is the canonical intermediate representation.

It describes:

- fields
- groups
- static elements

The analysis.yaml becomes the common foundation for both:

- PDF reconstruction
- newly designed forms

---

### Step 3: Identify Fields

For each field collect:

- id
- label
- semantic_name
- type
- geometry

Example:

```yaml
id: f1

label: Vorname/Name d. Betreuers/Vormunds/Pflegers

semantic_name: guardian_name

type: text
```

---

## Field Identity

The field ID is the only technical identity.

Example:

```yaml
id: f8
```

The field ID is used by:

- schema.json
- data.json
- layout.svg

The field ID is the only technical truth.

---

## Labels

The label contains the original text found in the PDF.

Example:

```yaml
label: geboren am
```

When importing an existing PDF the label should remain unchanged.

---

## Semantic Names

Semantic names describe the business meaning of a field.

Example:

```yaml
semantic_name: date_of_birth
```

Semantic names:

- may be changed later
- may use any language
- should preferably use English lower_snake_case

Recommendation:

```yaml
date_of_birth
guardian_name
case_reference
```

but not mandatory.

---

## Data Storage

Values are always stored using field IDs.

Example:

```json
{
  "f8": "1900-01-01"
}
```

Values are never stored using labels or semantic names.

---

## Geometry

Geometry belongs to the field definition.

### Text Fields

```yaml
geometry:
  type: rectangle

  x: 10
  y: 20

  width: 80
  height: 6
```

---

### Text Areas

```yaml
geometry:
  type: rectangle

  x: 10
  y: 50

  width: 180
  height: 40
```

---

### Checkboxes

```yaml
geometry:
  type: rectangle

  x: 20
  y: 80

  width: 3
  height: 3
```

---

### Radio Buttons

```yaml
geometry:
  type: circle

  x: 40
  y: 80

  radius: 1.5
```

---

## Groups

Fields may be assigned to groups.

Example:

```text
guardian-data
court-data
ward-data
section-1
section-2
```

Groups support:

- layout generation
- navigation
- future form designers

---

## Static Elements

Elements that never contain data are stored as static elements.

Examples:

- headings
- explanatory texts
- page numbers
- logos
- frames
- decorative lines

Example:

```yaml
type: text

text: Very important notice
```

Example:

```yaml
type: line

x1: 0
y1: 100

x2: 210
y2: 100
```

Example:

```yaml
type: rectangle

x: 10
y: 10

width: 190
height: 50
```

Static elements should also contain geometry information whenever required for reconstruction.

---

## Reconstruction Principle

The analysis.yaml should contain enough information to reconstruct the complete form without requiring access to the original PDF.

This includes:

- all fields
- all labels
- all headings
- all explanatory texts
- all page decorations
- all lines
- all rectangles
- all radio buttons
- all checkboxes

The goal is information completeness, not pixel-perfect reproduction.

---

## Final Goal

The analysis.yaml must contain enough information to generate:

- schema.json
- page1.svg
- page2.svg
- pageN.svg

without requiring access to the original PDF.

The PDF is the source.

The structured SVG is the extraction artifact.

The analysis.yaml is the canonical intermediate representation.

The eform package is the result.
