# eForm Specification

Project: open-eform  

The specification version is defined in `README.md`.

---

# 1. Overview

eForm is an open document format for interactive digital forms.

The format combines:

- a stable visual representation (SVG)
- structured data (JSON)
- a machine-readable schema (JSON)

An eForm represents the digital equivalent of a paper form.

The document MUST remain readable and printable without specialized software.

---

# Normative Language

The key words "MUST", "MUST NOT", "SHOULD", and "MAY" are to be interpreted as described in RFC 2119.

---

# 2. Design Principles

## Long-term readability

Documents MUST remain readable over long time periods.

This is achieved using widely supported technologies:

- SVG
- ZIP
- JSON

---

## Self-contained documents

All resources required to process and render the form MUST be contained within the document.

External dependencies MUST NOT be required.

---

## Human-first design

eForm is a user interface format.

- Users MAY enter incorrect or incomplete data
- Final validation is the responsibility of the receiving system

---

## Graceful degradation

Without specialized software:

- the document MUST remain readable
- the document MUST remain printable

This is achieved through an embedded static SVG preview.

---

## Deterministic processing

Given identical document content:

- compliant implementations MUST produce identical processing results
- container decoding MUST be deterministic
- formula evaluation MUST be deterministic
- field resolution MUST be deterministic

---

# 3. File Structure

An `.eform` file consists of:

1. an SVG document (preview)
2. an embedded ZIP container holding structured resources

---

## Physical Structure

```xml
<svg>
  ...
  <!-- eform-container:start -->
  HEX_ENCODED_ZIP_DATA
  <!-- eform-container:end -->
</svg>
```

---

## Container Encoding

The embedded container MUST be encoded as a hexadecimal string.

Rules:

- only hexadecimal characters are allowed:
  - `0–9`
  - `a–f`
- lowercase hexadecimal is canonical
- implementations MAY accept uppercase hexadecimal
- no whitespace is required
- implementations MUST ignore whitespace if present

The encoded data MUST be placed between the canonical container markers inside the root SVG element.

---

## Container Markers

The following markers are normative:

```text
<!-- eform-container:start -->
<!-- eform-container:end -->
```

Implementations MUST use these exact markers when writing eForm documents.

---

## Container Placement

The container MUST be located inside the root `<svg>` element.

Content outside the root element MUST be ignored.

The embedded container MUST NOT terminate or invalidate the surrounding SVG document.

---

## ZIP Container Requirements

The decoded payload MUST represent a valid ZIP archive.

Implementations SHOULD preserve deterministic ZIP ordering when writing documents.

The ZIP container SHOULD avoid unnecessary metadata variations where possible.

---

## Processing Requirements

Implementations MUST:

1. parse the file as XML/SVG
2. locate the container markers
3. extract the hexadecimal payload
4. remove optional whitespace
5. decode the payload into binary
6. validate ZIP structure
7. process the resulting ZIP container

The file MUST NOT be treated as a ZIP archive directly.

The SVG document is the primary physical container.

---

## Container Structure (ZIP)

```text
/
├ manifest.json
├ schema.json
├ data.json
│
├ layout/
│   page1.svg
│   page2.svg
│
├ formulas/
│   formulas.json
│
├ signatures/
│
└ registries/
```

---

# 4. Components

## 4.1 Preview (SVG)

The preview is the primary visual document representation.

It MUST:

- be valid SVG
- represent the form visually
- reflect current form state
- contain no executable content
- contain no scripts
- contain no external resources

The preview SHOULD remain readable in generic SVG viewers.

---

## Preview Consistency

The preview MUST reflect the current form data.

Minor visual differences are acceptable.

The semantic content MUST match the structured data.

---

## Data Authority

If inconsistencies occur:

```text
computed values
→ override stored data
→ override preview
```

Structured data is authoritative over preview rendering.

---

## Preview Generation

The preview SHOULD be generated from:

- layout
- data
- computed values

Preview generation SHOULD be deterministic.

---

## 4.2 Layout

The layout defines the editable structure.

It MUST:

- use SVG
- define geometry and field positions
- contain no executable content
- contain no scripts
- contain no external references

---

## Layout Coordinate System

- origin `(0,0)` → top-left
- x-axis → right
- y-axis → down

Layouts MUST define a `viewBox`.

Implementations MUST rely on `viewBox` coordinates for geometry calculations.

---

## Layout Variants

Forms MAY define multiple layout variants.

All variants MUST:

- reference the same schema
- include all schema fields
- NOT introduce new fields

---

## Field Accessibility

All input fields MUST be editable in each layout variant unless restricted by schema mode.

---

## 4.3 Field Anchors

Field anchors are defined via:

```xml
data-eform-field
```

Example:

```xml
<rect data-eform-field="f1"/>
```

Rules:

- anchors define binding only
- SVG structure MUST NOT define semantics

---

## Multiple Representations

Multiple anchors MAY reference the same field.

All occurrences within the same scope MUST remain synchronized.

---

## Group Binding

Repeating groups use:

```xml
data-eform-group
```

Templates use:

```xml
data-eform-role="template"
```

Templates MUST be replicated per group item.

---

## Field Resolution

- outside group → root scope
- inside group → group instance scope

---

## 4.4 Schema

The schema defines:

- field types
- modes
- validation hints
- semantic meaning
- standard references

The schema is the authoritative definition of fields.

---

## Field Definition Rules

- all fields MUST be defined in schema
- layout references MUST match schema
- unknown fields MUST be ignored

---

## Field Identifiers

Identifiers MUST:

- match `^f[1-9][0-9]*$`
- be stable
- carry no semantic meaning

---

## Field Modes

Each field has exactly one mode:

- input (default)
- constant
- computed

Rules:

- constant fields are read-only and stored
- computed fields are read-only and derived
- computed fields MUST NOT be stored in data

---

## Field Scope

Fields are resolved by:

```text
(fieldID, scope)
```

Scopes:

- root
- `(groupName, index)`

Identifiers MAY be reused across scopes.

---

## Field Consistency

All occurrences of a field within a scope MUST share the same value.

---

## Repeating Groups

Groups are ordered collections of items.

Each item contains field values.

Group data MUST preserve order.

---

# 4.5 Data

Data is stored in:

```text
data.json
```

---

## Data Rules

- values MUST match JSON types
- no implicit conversion is allowed
- unknown fields MUST be ignored

---

## Storage Rules

Stored:

- input fields
- constant fields

Not stored:

- computed fields

---

## Computed Values

Computed values:

- are derived at runtime
- override stored values
- MUST NOT permanently mutate canonical stored input data

---

## Group Representation

Groups MUST be represented as arrays.

---

# 4.6 Formulas (Optional)

Formulas define relationships between fields.

They MUST be:

- deterministic
- side-effect free

Computed values override stored data.

---

# 4.7 Registries (Optional)

Registries provide reusable definitions referenced by eForm resources.

Standard references are defined in:

```text
registries/standards.json
```

Implementations MAY use registry metadata for:

- validation
- formatting
- user interface hints
- interoperability

Registry resolution MUST be optional and failure-safe.

---

# 4.8 Signatures

Signature fields store SVG-based drawing content.

Signature values MUST be stored as structured JSON values.

Example:

```json
{
  "type": "svg",
  "value": "<svg ...>"
}
```

Signature rendering:

- MUST preserve standalone SVG semantics
- MUST remain sanitizable
- MUST NOT introduce executable behavior

Implementations MAY additionally store extracted signature resources inside the container.

The optional `signatures/` directory MAY contain detached or profile-specific signature resources.

Signature resources MAY reference:

- `data.json`
- specific files
- specific directories

Profiles such as eCase MAY define broader signature scopes.

---

# 5. Multi-Page Documents

Page order is defined in `manifest.json`.

Implementations MUST preserve manifest-defined ordering.

---

# 6. Manifest

The manifest defines document structure.

Example:

```json
{
  "type": "eform",
  "version": "1.0",
  "layout": [
    "layout/page1.svg"
  ],
  "schema": "schema.json",
  "data": "data.json",
  "formulas": "formulas/formulas.json",
  "standards": "registries/standards.json"
}
```

## Document Lifecycle

A form MAY define an `end_of_life` property in the manifest.

The `end_of_life` property:

- MUST contain a calendar date in ISO 8601 format (`YYYY-MM-DD`)
- defines the date from which the issuer no longer accepts this form version
- applies to the specific form version represented by the document
- does not invalidate documents that were already submitted or accepted before the end-of-life date

If `end_of_life` is absent, no end-of-life date is specified.

Example:

~~~json
{
  "type": "eform",
  "version": "1.0",
  "end_of_life": "2027-12-31",
  "layout": [
    "layout/page1.svg"
  ],
  "schema": "schema.json",
  "data": "data.json",
  "formulas": "formulas/formulas.json",
  "standards": "registries/standards.json"
}
~~~

The end-of-life date takes effect at the beginning of the specified calendar date.

For example:

~~~text
2027-12-30 → accepted
2027-12-31 → no longer accepted
2028-01-01 → no longer accepted
~~~

The `end_of_life` property describes the acceptance lifecycle of the form version. 
It does not define the validity or retention period of documents 
created or submitted using that form version.

Rules:

- layout order defines page order
- unknown properties MUST be ignored

---

# 7. Encoding

All text resources MUST use UTF-8 encoding.

The embedded container MUST use hexadecimal encoding as defined in Section 3.

---

# 8. Media Type

```text
application/vnd.eform+zip
```

An eForm document is an SVG document containing an embedded ZIP container encoded as hexadecimal text.

---

# 9. Versioning

The eForm specification version is defined in `README.md`.

All specification documents are governed by that version.

The `manifest.json` version field defines the document format version and MUST be interpreted in the context of the specification version.

Implementations:

- MUST interpret documents according to the specification version defined in `README.md`
- MAY reject incompatible document versions
- SHOULD attempt compatible processing when possible

---

# 10. Security Considerations

All content MUST be treated as untrusted.

---

## SVG Sanitization (Normative)

Implementations MUST sanitize all SVG content.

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

Forbidden elements include:

- script
- foreignObject
- iframe
- object
- embed
- image
- style

---

## Attribute Rules

Implementations MUST:

- remove event handlers (`on*`)
- restrict href usage to internal references only
- block external URLs

---

## External Resources

External resources MUST NOT be loaded.

---

## Behavior

Sanitization MUST:

- remove unsafe content
- preserve safe content
- remain deterministic

---

## Data Handling

Implementations MUST:

- treat data as data only
- prevent HTML execution
- prevent script execution

---

## Formula Execution

Formula execution MUST remain:

- deterministic
- sandboxed
- side-effect free

Arbitrary code execution MUST NOT be permitted.

---

## Resource Limits

Implementations SHOULD limit:

- file size
- SVG complexity
- JSON size
- recursion depth
- formula dependency depth

---

# 11. Processing Model (Normative)

Implementations MUST:

```text
1. parse SVG
2. locate container markers
3. extract hexadecimal payload
4. decode payload
5. validate ZIP structure
6. unzip container
7. load manifest
8. load schema and data
9. resolve standard references (optional)
10. evaluate formulas
11. resolve scopes
12. bind fields to layout
13. render output
```

Processing MUST be deterministic.

# 12. Security Processing Order

The eForm import pipeline processes containers and content in the following order:

## 1. Container Validation

Reject malformed or ambiguous containers before they enter the eForm pipeline.

Examples:

- Duplicate ZIP entries
- Unsafe ZIP paths
- Corrupt ZIP structure
- Invalid container encoding

Result:

- Import rejected
- No sanitization performed
- No eForm state created

---

## 2. eForm Sanitization

Remove unsafe content while preserving valid form data whenever possible.

Examples:

- SVG `<script>` elements
- SVG event handlers (`onload`, `onclick`, ...)
- `javascript:` URLs
- `data:` URLs
- External resource references
- External CSS `url(...)` references
- `foreignObject` elements
- Unsafe layout references

Result:

- Content sanitized
- Sanitization report generated

---

## 3. Validation

Verify semantic correctness of the eForm.

Examples:

- Required files present
- Required schema elements
- Valid references
- Structural consistency

Result:

- Invalid forms rejected
- Validation diagnostics generated

---

## 4. Normalization

Convert imported content into canonical runtime structures.

Examples:

- Canonical path normalization
- Runtime structure normalization
- Consistent internal representations

Result:

- Stable runtime state

---

## 5. Computation

Execute derived calculations on trusted runtime data.

Examples:

- Formula evaluation
- Derived values
- Computed fields

Result:

- Fully initialized eForm runtime state

---

# Security Model

Container integrity and content sanitization are intentionally separated.

## Container Integrity Layer

Responsible for:

- ZIP structure validation
- Duplicate entry detection
- Path safety checks

Outcome:

- Reject invalid containers immediately

## Content Sanitization Layer

Responsible for:

- SVG sanitization
- Resource sanitization
- Unsafe content removal

Outcome:

- Import valid forms safely
- Generate a sanitization report when modifications occur

## Conformance Testing

libeform provides an official regression test suite.

The test suite consists of deliberately manipulated eForm containers that verify:

- container validation
- sanitization behavior
- schema/layout alignment
- metadata validation
- formula validation
- reporting behavior

Implementations are encouraged to execute the official test suite before release.

The test suite is maintained separately from this specification.

## Reporting

Implementations may expose findings through one or more reporting mechanisms.

The reference implementation uses:

- Container Validation Reporter
- Sanitization Reporter
- Form Validation Reporter

These reporters may be presented individually or aggregated into a unified report dialog.


Reference:

test_suite.md
