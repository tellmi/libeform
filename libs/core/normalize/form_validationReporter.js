// libs/core/normalize/form_validationReporter.js

/**
 * Form validation reporter.
 *
 * Responsibilities:
 * - collect form integrity issues
 * - provide deterministic reporting
 * - support normalization validation
 *
 * IMPORTANT:
 * This reporter validates:
 * - formula targets
 * - formula references
 * - formula syntax
 * - formula self references
 * - formula cycles
 *
 * Additional validation categories
 * may be added over time.
 */

/* ==================================
   FORMULA INFRASTRUCTURE
================================== */

import {
  parse
}
from "../compute/parser.js";

import {
  buildGraph
}
from "../compute/graph.js";

import {
  topoSort
}
from "../compute/topo-sort.js";

/* ==================================
   FIELD TYPE CONSTANTS
================================== */

const VALID_FIELD_TYPES = [

  "string",
  "number",
  "date",
  "boolean",
  "selection",
  "signature"
];

const VALID_FIELD_MODES = [

  "input",
  "constant",
  "computed"
];

/* ==================================
   REPORTER
================================== */

export class FormValidationReporter
{
  constructor()
  {
    this.reportVersion = 1;

    this.status =
      "clean";

    this.message =
      "";

    this.issueCount =
      0;

    this.issues =
      [];

    this._nextId =
      1;
  }

  /* ----------------------------------
     ISSUE REGISTRATION
  ---------------------------------- */

  addIssue(
    {
      category = "",

      severity = "critical",

      source = "",

      field = "",

      fragment = "",

      message = ""
    } = {}
  )
  {
    this.issues.push({

      id:
        `ISSUE-${String(
          this._nextId++
        ).padStart(
          4,
          "0"
        )}`,

      category,

      severity,

      source,

      field,

      fragment,

      message
    });

    this.issueCount =
      this.issues.length;

    this.status =
      "rejected";
  }

  /* ----------------------------------
     REPORT STATE
  ---------------------------------- */

  hasIssues()
  {
    return (
      this.issues.length > 0
    );
  }

  toJSON()
  {
    return {

      reportVersion:
        this.reportVersion,

      status:
        this.status,

      message:
        this.message,

      issueCount:
        this.issueCount,

      issues:
        [...this.issues]
    };
  }
}

/* ==================================
   VALIDATION ENTRYPOINT
================================== */

/**
 * Validate normalized form integrity.
 */
export function validateFormIntegrity(
  state,
  reporter
)
{
  if (

    !state ||

    !reporter
  )
  {
    return;
  }

  const fields =

    state.schema?.fields ||

    {};

  const formulas =

    state.formulas ||

    {};

  validateFormulaTargets(
    formulas,
    fields,
    reporter
  );

  validateFormulaReferences(
    formulas,
    fields,
    reporter
  );

  validateFormulaSyntax(
    formulas,
    reporter
  );

  validateFormulaCycles(
    formulas,
    reporter
  );

  validateSchemaLayoutAlignment(
    state,
    reporter
  );
  
  validateFieldTypes(
    state,
    reporter
  );
  
  validateFieldModes(
    state,
    reporter
  );

  validateMaxLengths(
    state,
    reporter
  );

  validatePrecisions(
    state,
    reporter
  );

}

/* ==================================
   SCHEMA ↔ LAYOUT ALIGNMENT
================================== */

/**
 * Validate schema/layout consistency.
 *
 * Detects:
 * - invalid-field-id
 * - missing-rendered-field
 * - orphan-svg-field
 */
function validateSchemaLayoutAlignment(
  state,
  reporter
)
{
  const schemaFields =
    Object.keys(
      state.schema?.fields || {}
    )

    .map(
      (field) => ({

        field,

        source:
          "schema.json"
      })
    );

  const layoutFields =
    collectLayoutFields(
      state.layout || []
    );

  validateFieldIdentifiers(
    schemaFields,
    layoutFields,
    reporter
  );

  validateDuplicateSvgFields(
    layoutFields,
    reporter
  );

  validateMissingRenderedFields(
    schemaFields,
    layoutFields,
    reporter
  );

  validateOrphanSvgFields(
    schemaFields,
    layoutFields,
    reporter
  );

  validateFieldSequence(
    schemaFields,
    reporter
  );
}

/* ==================================
   FIELD VALIDATION HELPERS
================================== */

function collectLayoutFields(
  pages
)
{
  const fields =
    [];

  pages.forEach(

    (
      svg,
      index
    ) =>
    {
      if (
        typeof svg !==
        "string"
      )
      {
        return;
      }

      const source =
        `page${index + 1}.svg`;

      const fieldRegex =
        /<g\b([^>]*?)data-eform-field="([^"]+)"([^>]*?)>/g;

      let match;

      while (
        (
          match =
            fieldRegex.exec(
              svg
            )
        ) !== null
      )
      {
        const attributes =
          `${match[1]} ${match[3]}`;

        const typeMatch =
          /data-eform-type="([^"]+)"/
            .exec(
              attributes
            );

        const valueMatch =
          /data-eform-value="([^"]+)"/
            .exec(
              attributes
            );

        fields.push({

          field:
            match[2],

          source,

          type:
            typeMatch?.[1] ||
            null,

          value:
            valueMatch?.[1] ||
            null
        });
      }
    }
  );

  return fields;
}

function validateFieldIdentifiers(
  schemaFields,
  layoutFields,
  reporter
)
{
  const allFields = [

    ...schemaFields,

    ...layoutFields
  ];

  for (
    const entry
    of allFields
  )
  {
    if (
      !/^f[1-9][0-9]*$/.test(
        entry.field
      )
    )
    {
      reporter.addIssue({

        category:
          "invalid-field-id",

        source:
          entry.source,

        field:
          entry.field,

        message:
          "Invalid canonical field identifier"
      });
    }
  }
}

function validateDuplicateSvgFields(
  layoutFields,
  reporter
)
{
  const groups =
    new Map();

  for (
    const entry
    of layoutFields
  )
  {
    const key =
      `${entry.source}:${entry.field}`;

    if (!groups.has(key))
    {
      groups.set(
        key,
        []
      );
    }

    groups
      .get(key)
      .push(entry);
  }

  for (
    const [
      key,
      entries
    ]
    of groups
  )
  {
    if (
      entries.length <= 1
    )
    {
      continue;
    }

    /* --------------------------
       RADIO GROUP EXCEPTION

       Multiple SVG instances of a
       selection field are allowed
       when each instance represents
       a unique selectable value.

       Example:

         f21/email
         f21/phone
         f21/none
    -------------------------- */

    const allSelections =
      entries.every(
        (e) =>
          e.type ===
          "selection"
      );

    const allValuesPresent =
      entries.every(
        (e) =>
          typeof e.value ===
            "string" &&
          e.value.length > 0
      );

    const uniqueValues =
      new Set(
        entries.map(
          (e) => e.value
        )
      );

    if (
      allSelections &&
      allValuesPresent &&
      uniqueValues.size ===
        entries.length
    )
    {
      continue;
    }

    /* --------------------------
       TRUE DUPLICATE
    -------------------------- */

    const first =
      entries[0];

    reporter.addIssue({

      category:
        "duplicate-svg-field",

      source:
        first.source,

      field:
        first.field,

      message:
        "Field rendered multiple times in layout"
    });
  }
}

function validateMissingRenderedFields(
  schemaFields,
  layoutFields,
  reporter
)
{
  const layoutSet =
    new Set(

      layoutFields.map(
        (x) => x.field
      )
    );

  for (
    const entry
    of schemaFields
  )
  {
    if (
      !layoutSet.has(
        entry.field
      )
    )
    {
      reporter.addIssue({

        category:
          "missing-rendered-field",

        source:
          entry.source,

        field:
          entry.field,

        message:
          "Field exists in schema but is not rendered in layout"
      });
    }
  }
}

function validateOrphanSvgFields(
  schemaFields,
  layoutFields,
  reporter
)
{
  const schemaSet =
    new Set(

      schemaFields.map(
        (x) => x.field
      )
    );

  for (
    const entry
    of layoutFields
  )
  {
    if (
      !schemaSet.has(
        entry.field
      )
    )
    {
      reporter.addIssue({

        category:
          "orphan-svg-field",

        source:
          entry.source,

        field:
          entry.field,

        message:
          "Field rendered in layout but missing from schema"
      });
    }
  }
}

function validateFieldSequence(
  schemaFields,
  reporter
)
{
  const numbers =
    [];

  for (
    const entry
    of schemaFields
  )
  {
    const match =
      /^f([1-9][0-9]*)$/
        .exec(
          entry.field
        );

    if (!match)
    {
      continue;
    }

    numbers.push(
      Number(
        match[1]
      )
    );
  }

  if (
    !numbers.length
  )
  {
    return;
  }

  const existing =
    new Set(
      numbers
    );

  const max =
    Math.max(
      ...numbers
    );

  for (
    let i = 1;
    i <= max;
    i++
  )
  {
    if (
      existing.has(i)
    )
    {
      continue;
    }

    reporter.addIssue({

      category:
        "field-sequence-gap",

      source:
        "schema.json",

      field:
        `f${i}`,

      message:
        "Missing canonical field identifier"
    });
  }
}

/* ==================================
   FIELD TYPE VALIDATION
================================== */

function validateFieldTypes(
  state,
  reporter
)
{
  const fields =
    state.schema?.fields || {};

  for (
    const [
      fieldId,
      field
    ]
    of Object.entries(
      fields
    )
  )
  {
    const type =
      field?.type;

    if (
      !VALID_FIELD_TYPES.includes(
        type
      )
    )
    {
      reporter.addIssue({

        category:
          "invalid-field-type",

        source:
          "schema.json",

        field:
          fieldId,

        message:
          "Unknown field type"
      });
    }
  }
}

/* ==================================
   FIELD METADATA VALIDATION
================================== */

function validateFieldModes(
  state,
  reporter
)
{
  const fields =
    state.schema?.fields || {};

  for (
    const [
      fieldId,
      field
    ]
    of Object.entries(
      fields
    )
  )
  {
    if (
      field.mode ===
      undefined
    )
    {
      continue;
    }

    if (
      !VALID_FIELD_MODES.includes(
        field.mode
      )
    )
    {
      reporter.addIssue({

        category:
          "invalid-field-mode",

        severity:
          "critical",

        source:
          "schema.json",

        field:
          fieldId,

        message:
          "Unknown field mode"
      });
    }
  }
}

function validateMaxLengths(
  state,
  reporter
)
{
  const fields =
    state.schema?.fields || {};

  for (
    const [
      fieldId,
      field
    ]
    of Object.entries(
      fields
    )
  )
  {
    if (
      field.maxLength ===
      undefined
    )
    {
      continue;
    }

    if (

      !Number.isInteger(
        field.maxLength
      ) ||

      field.maxLength < 1
    )
    {
      reporter.addIssue({

        category:
          "invalid-maxlength",

        severity:
          "critical",

        source:
          "schema.json",

        field:
          fieldId,

        message:
          "maxLength must be a positive integer"
      });
    }
  }
}

function validatePrecisions(
  state,
  reporter
)
{
  const fields =
    state.schema?.fields || {};

  for (
    const [
      fieldId,
      field
    ]
    of Object.entries(
      fields
    )
  )
  {
    if (
      field.precision ===
      undefined
    )
    {
      continue;
    }

    if (
      !Number.isInteger(
        field.precision
      )
    )
    {
      reporter.addIssue({

        category:
          "invalid-precision",

        severity:
          "critical",

        source:
          "schema.json",

        field:
          fieldId,

        message:
          "Precision must be an integer"
      });
    }
  }
}

/* ==================================
   FORMULA TARGETS
================================== */

/**
 * Validate formula target fields.
 */
function validateFormulaTargets(
  formulas,
  fields,
  reporter
)
{
  for (
    const target
    of Object.keys(
      formulas
    )
  )
  {
    /* ------------------------------
       INVALID TARGET IDENTIFIER
    ------------------------------ */

    if (
      !/^f[1-9][0-9]*$/.test(
        target
      )
    )
    {
      reporter.addIssue({

        category:
          "invalid-field-id",

        field:
          target,

        message:
          "Invalid canonical field identifier"
      });

      continue;
    }

    /* ------------------------------
       MISSING TARGET FIELD
    ------------------------------ */

    if (
      !fields[target]
    )
    {
      reporter.addIssue({

        category:
          "formula-target-missing",

        field:
          target,

        message:
          "Formula target field missing"
      });
    }
  }
}

/* ==================================
   FORMULA REFERENCES
================================== */

/**
 * Validate formula dependencies.
 */
function validateFormulaReferences(
  formulas,
  fields,
  reporter
)
{
  const graph =
    buildGraph(
      formulas
    );

  const formulaTargets =
    new Set(
      Object.keys(
        formulas
      )
    );

  for (
    const node
    of Object.values(
      graph.nodes
    )
  )
  {
    for (
      const dep
      of node.deps
    )
    {
      /* ----------------------------
         INVALID IDENTIFIER
      ---------------------------- */

      if (
        !/^f[1-9][0-9]*$/.test(
          dep
        )
      )
      {
        reporter.addIssue({

          category:
            "invalid-field-reference",

          field:
            dep,

          fragment:
            node.id,

          message:
            "Non-canonical field identifier"
        });

        continue;
      }

      /* ----------------------------
         SKIP FORMULA TARGETS

         IMPORTANT:
         Missing formula targets
         already produce:

           formula-target-missing

         Avoid duplicate root-cause
         reporting.
      ---------------------------- */

      if (
        formulaTargets.has(
          dep
        )
      )
      {
        continue;
      }

      /* ----------------------------
         UNKNOWN FIELD REFERENCE
      ---------------------------- */

      if (
        !fields[dep]
      )
      {
        reporter.addIssue({

          category:
            "formula-reference-missing",

          field:
            dep,

          fragment:
            node.id,

          message:
            "Formula references unknown field"
        });
      }
    }
  }
}

/* ==================================
   FORMULA SYNTAX
================================== */

/**
 * Validate formula syntax.
 */
function validateFormulaSyntax(
  formulas,
  reporter
)
{
  for (
    const [

      field,

      expr

    ]
    of Object.entries(
      formulas
    )
  )
  {
    try
    {
      parse(
        expr
      );
    }

    catch
    {
      reporter.addIssue({

        category:
          "invalid-formula",

        field,

        fragment:
          expr,

        message:
          "Invalid formula syntax"
      });
    }
  }
}

/* ==================================
   FORMULA CYCLES
================================== */

/**
 * Validate formula dependency graph.
 */
function validateFormulaCycles(
  formulas,
  reporter
)
{
  const graph =
    buildGraph(
      formulas
    );

  const selfReferences =
    new Set();

  /* ----------------------------------
     SELF REFERENCES
  ---------------------------------- */

  for (
    const node
    of Object.values(
      graph.nodes
    )
  )
  {
    if (
      node.deps.includes(
        node.id
      )
    )
    {
      selfReferences.add(
        node.id
      );

      reporter.addIssue({

        category:
          "self-referencing-formula",

        field:
          node.id,

        message:
          "Formula references itself"
      });
    }
  }

  /* ----------------------------------
     CIRCULAR DEPENDENCIES
  ---------------------------------- */

  const result =
    topoSort(
      graph
    );

  if (
    result.hasCycle
  )
  {
    for (
      const field
      of result.cycleNodes
    )
    {
      /* ----------------------------
         SELF REFERENCES ALREADY
         REPORTED SEPARATELY
      ---------------------------- */

      if (
        selfReferences.has(
          field
        )
      )
      {
        continue;
      }

      reporter.addIssue({

        category:
          "circular-formula",

        field,

        message:
          "Circular formula dependency"
      });
    }
  }
}

