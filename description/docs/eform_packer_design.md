# eForm Packer Design

Project: open-eform

Status: Design Document

This document describes the architecture and behavior of the reference implementation:

```text
eform_packer.py
```

The packer is responsible for creating a distributable `.eform` container from an extracted eForm project.

This document is informational.

Normative eForm behavior is defined by the official eForm specifications.

---

# 1. Purpose

The packer transforms a valid extracted eForm project into a transportable eForm container.

Responsibilities:

- validate extracted project structure
- generate a canonical preview SVG
- create a deterministic ZIP container
- embed the ZIP container into the preview
- verify container integrity

The packer is intentionally unaware of business semantics.

It does not:

- interpret form meaning
- evaluate formulas
- modify schema definitions
- modify layout definitions

---

# 2. Scope

Input:

```text
<Form>/
```

Output:

```text
<Form>.eform
```

The resulting file is both:

- a valid SVG preview
- a self-contained transport container

---

# 3. Directory Structure

Example:

```text
MyForm/

├── MyForm.pdf

├── PDF2eform.svg
├── PDF2eform.yaml

├── preview.svg

└── extracted/

    ├── manifest.json
    ├── schema.json
    ├── data.json

    ├── formulas/
    │   └── formulas.json

    └── layout/

        ├── page1.svg
        ├── page2.svg
        └── pageN.svg
```

---

## 3.1 User Interface

The reference implementation uses a graphical selection dialog.

At startup the packer scans the directory containing the script.

Each immediate subdirectory is treated as a candidate form project.

The user selects a project.

The packer then operates on:

```text
<project>/extracted/
```

and creates:

```text
<project>/preview.svg

<project>/<project>.eform
```

---

# 4. Responsibilities

The packer performs the following steps:

```text
validate
↓
build preview
↓
create deterministic ZIP
↓
HEX encode ZIP
↓
embed ZIP into preview
↓
verify container
↓
write .eform
```

---

# 5. Validation

The packer validates the extracted project before packaging.

Minimum requirements:

```text
manifest.json
schema.json
data.json
layout/page1.svg
```

must exist.

Missing required files terminate packaging.

The packer validates only the minimum structure required for packaging.

The packer is not responsible for validating:

- schema semantics
- formula semantics
- layout semantics

These responsibilities belong to the tools that generate those artifacts.

---

## 5.1 Optional Directories

Optional directories MAY exist.

Examples:

```text
formulas/
fonts/
attachments/
```

The packer MUST ignore unknown directories.

---

# 6. Preview Generation

The preview is the canonical human-readable representation of the form.

The preview is generated automatically.

The preview is not stored inside the ZIP container.

The preview acts as the outer container document.

---

## 6.1 Source Pages

Preview generation uses:

```text
layout/page1.svg
layout/page2.svg
...
layout/pageN.svg
```

Pages are combined vertically.

The page order is preserved.

---

## 6.2 ViewBox

The resulting preview MUST define a viewBox covering all pages.

Width:

```text
maximum page width
```

Height:

```text
sum of all page heights
```

---

## 6.3 Style Handling

The preview SHOULD contain a single canonical style block.

The first encountered style block MAY be reused.

Additional style blocks MAY be ignored.

---

## 6.4 Page Translation

Each page is inserted into the preview using a vertical translation.

Example:

```xml
<g transform="translate(0,842)">
```

This preserves original page geometry.

---

# 7. Deterministic ZIP Container

The extracted project is packaged into a deterministic ZIP archive.

Determinism is required to ensure reproducible containers.

---

## 7.1 File Ordering

All files MUST be added in lexicographic order.

The ordering MUST be stable.

---

## 7.2 Metadata Normalization

The packer SHOULD normalize ZIP metadata.

Recommended normalization:

```text
timestamp = 1980-01-01 00:00:00
```

Implementations SHOULD avoid platform-specific metadata.

---

## 7.3 Compression

The reference implementation SHOULD use:

```text
stored
```

(no compression)

This simplifies verification and improves reproducibility.

---

# 8. ZIP Encoding

The ZIP container is converted into hexadecimal representation.

Example:

```text
504B0304...
```

The encoded payload MUST contain no whitespace.

---

# 9. Container Embedding

The hexadecimal ZIP payload is embedded into the preview SVG.

Markers:

```text
<!-- eform-container:start -->
```

```text
<!-- eform-container:end -->
```

The payload is inserted immediately before the closing:

```xml
</svg>
```

The resulting document remains valid SVG.

---

# 10. Container Verification

The generated container MUST be verified before completion.

Verification steps:

```text
HEX decode
↓
ZIP validation
```

If validation fails:

```text
packaging fails
```

and no output container is produced.

---

# 11. Output File

The final output file name is:

```text
<Form>.eform
```

Example:

```text
TaxDeclaration.eform
```

The file is a valid SVG document containing an embedded ZIP payload.

---

# 12. User Interaction

The reference implementation starts without command line arguments.

Example:

```bash
python eform_packer.py
```

At startup the packer scans the directory containing the script.

All immediate subdirectories are presented to the user in a graphical selection dialog.

The selected project becomes the packaging target.

---

# 13. Error Handling

The packer MUST fail safely.

Invalid inputs MUST NOT:

- produce corrupted containers
- produce partially packaged containers
- modify extracted source files

Errors SHOULD be reported clearly.

---

# 14. Separation of Concerns

The packer is not responsible for:

```text
PDF analysis
```

```text
PDF reengineering
```

```text
layout generation
```

```text
schema generation
```

```text
formula evaluation
```

These tasks belong to other tools.

---

# 15. Relationship to PDF2eform

Typical workflow:

```text
PDF
↓
PDF2eform.py
↓
PDF2eform.svg
PDF2eform.yaml
↓
eform_generator.py
↓
extracted/
↓
eform_packer.py
↓
<Form>.eform
```

The packer only requires:

```text
extracted/
```

It is intentionally independent of PDF processing.

---

# 16. Future Extensions

Future versions MAY add:

- digital signatures
- container encryption
- incremental packaging
- additional validation rules
- packaging profiles

Extensions SHOULD preserve deterministic behavior whenever possible.

---

# 17. Porting Rule:

All comment blocks from the Bash reference
implementation MUST be preserved verbatim.

No wording changes.

No spelling changes.

No capitalization changes.

No punctuation changes.

No reformatting.

---

# 18. Design Principle

The packer should remain intentionally simple.

Its primary responsibilities are:

```text
validate
package
verify
```

The packer should not interpret form semantics.

Business logic belongs elsewhere.

---

# 19. SVG Preservation Principle

The packer treats SVG files as opaque text.

SVG content MUST be preserved exactly as found.

The packer MUST NOT:

- normalize SVG
- pretty print SVG
- rewrite SVG
- reorder SVG elements
- rewrite comments

The only generated SVG is preview.svg.

Even preview.svg should preserve page fragments
verbatim whenever possible.

---

# 20. Payload Integration in preview.svg

The generated container markers and HEX payload
representation are part of the eForm transport format
and must be emitted exactly as specified.

The embedded ZIP payload MUST be enclosed by the
exact marker strings:

<!-- eform-container:start -->

and

<!-- eform-container:end -->

Implementations MUST preserve the marker text
verbatim.

Marker matching is case-sensitive.

# 21. Deterministic ZIP Requirements

- stable file ordering
- normalized timestamps
- normalized permissions
- deterministic compression method

Reference implementation:

ZIP_DEFLATED

# 22. Output filename rule:

The resulting .eform file MUST use
the basename of the source PDF.

e.g.

RJ145.pdf
    →
RJ145.eform

# 23. eform_packer.py Responsibilities

The packer is responsible for:

- validating extracted/
- generating preview.svg
- creating the deterministic ZIP container
- embedding the ZIP container
- validating the embedded container
- creating <Form>.eform

The packer is NOT responsible for:

- PDF analysis
- PDF reengineering
- schema generation
- layout generation
- formula evaluation
- preview rendering of field values
