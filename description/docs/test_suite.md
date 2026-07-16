# libeform Test Suite

Version: 1.0

## Purpose

The libeform test suite is not a software framework.

The test suite is a collection of deliberately manipulated eForm containers used to demonstrate and verify the behavior of:

- Web Viewer
- Web Importer
- Validation Engine
- Sanitization Engine
- Reporting Infrastructure

Each test form intentionally violates one or more rules of the libeform specification.

Expected behavior:

- detect problems
- sanitize when possible
- reject when necessary
- generate reproducible reports

The test suite serves as the official regression suite for libeform v1.0.

---

# Processing Pipeline

An imported eForm passes through the following stages:

Load
→ Sanitize
→ Validate
→ Extract Schema
→ Normalize
→ Compute
→ Render

Each stage may contribute information to one or more reporters.

---

# Reporter Architecture

libeform currently uses three specialized reporters.

## Container Validation Reporter

Purpose:

Report container-level defects.

Examples:

- invalid ZIP container
- missing manifest
- missing schema.json
- malformed JSON resources
- missing layout resources

Typical result:

Import cannot continue.

Severity:

Critical

Output:

Container Validation Report

---

## Sanitization Reporter

Purpose:

Report content that was modified or removed during sanitization.

Examples:

- script element removed
- foreignObject removed
- javascript URL removed
- event handler removed
- unsafe SVG content removed

Important:

Sanitization findings do not necessarily invalidate a form.

The sanitizer attempts remediation whenever possible.

Typical result:

Form remains usable.

Output:

Sanitization Report

---

## Form Validation Reporter

Purpose:

Validate canonical runtime integrity.

Examples:

- invalid field identifiers
- schema/layout mismatches
- invalid metadata
- formula errors

Typical result:

Form may be rejected.

Output:

Form Validation Report

---

# Report Dialog

The report dialog aggregates information from all reporters.

Sources:

1. Container Validation Reporter
2. Sanitization Reporter
3. Form Validation Reporter

The dialog provides:

- JSON report
- HTML report
- issue categories
- severity
- source attribution
- field attribution

Example:

Source: schema.json
Field: f3
Category: invalid-field-type

---

# Container Test Cases

## invalid_container_basic

Purpose:

Verify detection of invalid containers.

Expected:

Container Validation Report

---

## missing_manifest_basic

Purpose:

Verify manifest requirements.

Expected:

Import rejected.

---

## missing_resource_basic

Purpose:

Verify referenced resources exist.

Examples:

- missing schema.json
- missing data.json
- missing SVG layout

Expected:

Import rejected.

---

# Sanitization Test Cases

## malicious_script_basic

Contains:

SVG script elements.

Expected:

- script removed
- sanitization finding generated

---

## malicious_event_handler_basic

Contains:

onclick and similar event handlers.

Expected:

- handler removed
- sanitization finding generated

---

## malicious_javascript_url_basic

Contains:

javascript: URLs.

Expected:

- URL removed
- sanitization finding generated

---

## malicious_foreignobject_basic

Contains:

foreignObject content.

Expected:

- content removed
- sanitization finding generated

---

## malicious_svg_payload_basic

Contains:

Complex SVG attack vectors.

Expected:

- attack vectors neutralized
- sanitization findings generated

---

# Schema/Layout Alignment Test Cases

## schema_alignment_basic

Purpose:

Verify correct schema/layout alignment.

Expected:

No validation findings.

---

## field_invalid_id

Tests:

- invalid-field-id
- missing-rendered-field
- orphan-svg-field
- field-sequence-gap

Expected:

Form Validation Report

---

## field_sequence_gap

Tests:

Missing field identifiers within a sequence.

Example:

f1
f2
f3
f28

Expected:

field-sequence-gap findings.

---

## field_duplicate_svg

Tests:

duplicate-svg-field

Expected:

Field rendered multiple times in layout.

---

## field_duplicate_svg_invalid_id

Tests:

Combination of:

- duplicate-svg-field
- invalid-field-id
- schema/layout mismatch

Expected:

Multiple validation findings.

---

# Metadata Validation Test Cases

## field_invalid_type_basic

Tests:

invalid-field-type

Important:

Unknown SVG render hints are intentionally ignored.

Only schema field types are validated.

Expected:

invalid-field-type findings only.

---

## field_metadata_basic

Tests:

- invalid-field-type
- invalid-field-mode
- invalid-maxlength
- invalid-precision

Examples:

maxLength = 0

precision = 1.5

mode = invalid value

Expected:

Form Validation Report

---

# Formula Validation Test Cases

## formula_target_missing

Tests:

formula-target-missing

Expected:

Formula references non-existing target.

---

## formula_reference_missing

Tests:

formula-reference-missing

Expected:

Formula references non-existing field.

---

## formula_invalid

Tests:

invalid-formula

Expected:

Formula parser failure.

---

## formula_self_reference

Tests:

self-referencing-formula

Expected:

Formula references its own target.

---

## formula_circular

Tests:

circular-formula

Expected:

Circular dependency detection.

---

# Validation Categories

Current categories:

Field Integrity

- invalid-field-id
- missing-rendered-field
- orphan-svg-field
- duplicate-svg-field
- field-sequence-gap

Metadata Integrity

- invalid-field-type
- invalid-field-mode
- invalid-maxlength
- invalid-precision

Formula Integrity

- formula-target-missing
- formula-reference-missing
- invalid-formula
- self-referencing-formula
- circular-formula

Security / Sanitization

- script removed
- event handler removed
- javascript URL removed
- foreignObject removed
- unsafe SVG content removed

Container Integrity

- invalid container
- missing manifest
- missing resources
- malformed JSON resources

---

# Validation Philosophy

libeform follows the principle:

Reject invalid canonical definitions.

Sanitize unsafe content.

Ignore unknown non-authoritative UI hints.

Authoritative source:

schema.json

Non-authoritative source:

page*.svg

Therefore:

Invalid schema field type
→ validation error

Unknown SVG render hint
→ ignored

This behavior is defined by the specification and verified by the test suite.

---

# Test Suite Status

Current status:

COMPLETE for libeform v1.0

Coverage:

✓ Container Processing

✓ Sanitization

✓ Schema/Layout Alignment

✓ Metadata Validation

✓ Formula Validation

✓ Reporting

The test suite serves as the official regression suite for libeform v1.0.
