# eForm Formula Specification

Project: open-eform  

The specification version is defined in `README.md`.

This document defines how formulas are used in eForm documents.  
It is part of the eForm specification.

Formulas allow form filling software to compute values based on other fields.

They are optional and serve as assistance for form filling software.

They do not replace validation performed by receiving systems.

All formula evaluation MUST be deterministic.

---

# Normative Language

The key words "MUST", "MUST NOT", "SHOULD", and "MAY" are to be interpreted as described in RFC 2119.

---

# 1. Field Identifier Principle

Each form field is identified by a field identifier.

Field identifiers:

- MUST remain stable across form revisions
- MUST be used consistently across:
  - schema definitions
  - SVG layout anchors
  - data.json
  - formulas

Field identifiers MUST follow:

```text
^f[1-9][0-9]*$
```

Examples:

```text
f1
f2
f25
```

Field identifiers:

- MUST NOT contain spaces
- MUST NOT contain semantic meaning

The colon character `:` is reserved for range expressions and MUST NOT appear in identifiers.

Formulas MUST NOT define new fields.

They MAY only assign values to fields defined in the schema.

The key of each formula MUST reference an existing schema-defined field.

A formula MUST NOT reference its own target field directly or indirectly.

Invalid example:

```json
{
  "f1": "f1 + 1"
}
```

---

# 2. Numeric Representation

Numbers MUST follow JSON number syntax.

Examples:

```text
10
10.5
-3.25
0.75
```

All numbers MUST be interpreted as IEEE 754 double precision floating point values.

Implementations MUST NOT apply implicit rounding or formatting during evaluation.

String formatting of results is outside the scope of formula evaluation.

---

# 3. Formula Definition

Formulas are defined in:

```text
formulas/formulas.json
```

Structure:

```json
{
  "formulas": {
    "f7": "f5 - f6"
  }
}
```

Rules:

- each key is the target field identifier
- each value is an expression string
- target fields SHOULD be schema fields with mode `computed`

Formulas MUST be:

- deterministic
- side-effect free
- pure

Formulas MUST NOT modify any field other than their target field.

Invalid formulas MUST NOT be evaluated.

The target field of an invalid formula MUST remain undefined.

Invalid formulas MUST NOT participate in dependency resolution.

---

# 4. Field Value Precedence

Computed values MUST always override stored values.

```text
computed value
→ overrides data.json
```

Stored values MUST NOT override computed results.

Computed fields MUST NOT be persisted into canonical stored form data.

---

# 5. Supported Operations

The following operators MUST be supported:

```text
+
-
*
/
```

Parentheses MAY be used.

Example:

```text
(f5 - f6) * 0.2
```

No implicit rounding MUST occur.

---

## 5.1 Percentage Values

Percentages are numeric values between `0` and `100`.

Example:

```text
f5 * f6 / 100
```

Percentage semantics are purely numeric.

No special percentage type exists.

---

# 6. Operator Precedence

Evaluation order:

1. parentheses
2. multiplication and division
3. addition and subtraction

Operators of equal precedence MUST be evaluated left to right.

---

# 7. Evaluation Model (Normative)

Implementations MUST evaluate formulas as follows:

```text
1. Build dependency graph
2. Detect dependency cycles
3. Remove cyclic formulas
4. Topologically sort remaining formulas
5. Evaluate formulas in order
6. Assign result immediately
```

Evaluation context MUST be mutable during execution.

Each formula MUST read from the current evaluation state, which includes:

- original input values
- constant values
- previously computed values

Values computed earlier in evaluation order MUST be visible to subsequent formulas.

If multiple valid evaluation orders exist, implementations MUST use stable ordering.

Formulas MUST be ordered lexicographically by target field identifier before topological sorting.

Evaluation MUST remain deterministic across compliant implementations.

---

# 8. Dependency Resolution

Implementations MUST build a dependency graph from formula references.

Dependencies are defined by referenced field identifiers.

Example:

```text
f7 = f5 - f6
```

Dependencies:

```text
f7 → f5
f7 → f6
```

Unknown identifiers MUST resolve to `undefined`.

---

# 9. Cyclic Dependencies

Dependency cycles MUST NOT be evaluated.

Implementations MUST:

- detect cycles
- exclude cyclic formulas from evaluation
- continue evaluating unrelated formulas

Cyclic formulas MUST produce undefined results.

Cycle handling MUST remain deterministic.

---

# 10. Undefined Values

If a referenced value is undefined:

- the expression result MUST become undefined
- evaluation MUST continue safely
- no runtime exception MUST escape evaluation

Undefined propagation MUST remain deterministic.

---

# 11. Division by Zero

Division by zero MUST produce:

```text
undefined
```

It MUST NOT:

- throw runtime exceptions
- terminate evaluation
- corrupt unrelated formula evaluation

---

# 12. Built-in Functions

Implementations MAY support deterministic built-in functions.

Supported built-ins MUST:

- be deterministic
- be side-effect free
- return deterministic outputs for identical inputs

Unsupported functions MUST evaluate to `undefined`.

---

## 12.1 sum()

`sum()` MUST support numeric aggregation.

Example:

```text
sum(f1,f2,f3)
```

If any argument is undefined, the result MUST become undefined.

---

## 12.2 round()

`round(value, digits)` MUST perform deterministic decimal rounding.

Example:

```text
round(f1 / 3, 2)
```

Implementations MUST use deterministic IEEE 754 rounding semantics.

---

# 13. Range Expressions

Range expressions MAY be used.

Example:

```text
sum(f1:f3)
```

Equivalent expansion:

```text
sum(f1,f2,f3)
```

Rules:

- ranges MUST expand inclusively
- ranges MUST preserve ordering
- invalid ranges MUST evaluate to `undefined`

Example invalid range:

```text
f5:f1
```

---

# 14. Formula Safety

Formula evaluation MUST remain sandboxed.

Implementations MUST NOT permit:

- arbitrary code execution
- file access
- network access
- DOM access
- runtime mutation outside computed targets
- asynchronous execution

The following MUST NOT be supported:

- eval
- Function constructors
- embedded scripting
- executable expressions

---

# 15. Canonical Processing Guarantees

Given identical:

- schema
- data
- formulas

compliant implementations MUST produce identical computed outputs.

Evaluation MUST remain:

- deterministic
- side-effect free
- stable across executions

---

# 16. Error Handling

Formula evaluation MUST fail safely.

Invalid formulas MUST:

- produce undefined results
- avoid runtime crashes
- avoid corrupting unrelated formulas

Implementations MAY expose diagnostic metadata.

Diagnostic metadata MUST NOT alter evaluation semantics.

---

# 17. Serialization

Computed values MUST NOT be serialized into canonical stored input data.

Canonical persistence MUST preserve:

- user-entered values
- constant values

Computed values MAY be serialized into:

- generated previews
- exports
- detached render targets
- profile-specific artifacts

---

# 18. Future Compatibility

Implementations MUST ignore unsupported optional formula extensions safely.

Unsupported features MUST NOT:

- terminate processing
- invalidate unrelated formulas
- corrupt canonical data

Future extensions MUST preserve deterministic evaluation guarantees.
