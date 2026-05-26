// libs/core/schema/extractSchema.eform.js

/**
 * Canonical schema extraction stage.
 *
 * Responsibilities:
 * - extract field metadata from SVG
 * - augment canonical schema
 * - derive runtime schema structures
 *
 * IMPORTANT:
 * Canonical schema structure:
 *
 *   schema.fields[fieldId]
 *
 * NEVER:
 * - array schemas
 * - schema.fields.find(...)
 *
 * IMPORTANT:
 * schema.json is the primary source
 * of truth for canonical schema data.
 *
 * SVG extraction may:
 * - augment schema
 * - backfill missing metadata
 *
 * but MUST NEVER overwrite
 * existing canonical definitions.
 *
 * IMPORTANT:
 * This stage intentionally mutates
 * canonical runtime state.
 */

/* ==================================
   DEBUG CONFIGURATION
================================== */

/**
 * Conditional debug logger.
 */
function debug(...args)
{
  if (window.EFORM_DEBUG)
  {
    console.log(...args);
  }
}

/* ==================================
   SCHEMA EXTRACTION
================================== */

/**
 * Extract schema metadata from
 * rendered preview SVG.
 */
export function extractSchemaStep(
  state,
  ctx
)
{
  /* ----------------------------------
     VALIDATE STATE
  ---------------------------------- */

  if (!state)
  {
    return null;
  }

  const svgText =
    state.previewSVG;

  /* ----------------------------------
     PREVIEW REQUIRED
  ---------------------------------- */

  if (!svgText)
  {
    ctx.warnings?.push({

      code:
        "MISSING_PREVIEW_SVG"
    });

    return state;
  }

  /* ----------------------------------
     PARSE SVG
  ---------------------------------- */

  const parser =
    new DOMParser();

  const doc =
    parser.parseFromString(

      svgText,

      "image/svg+xml"
    );

  /* ----------------------------------
     CANONICAL FIELD MAP

     IMPORTANT:
     schema.json remains authoritative.

     SVG extraction may:
     - augment
     - backfill

     but MUST NEVER replace
     existing canonical schema fields.
  ---------------------------------- */

  const fields =
    structuredClone(
      state.schema?.fields || {}
    );

  /* ----------------------------------
     EXTRACT FIELD METADATA
  ---------------------------------- */

  Array
    .from(
      doc.querySelectorAll(
        "[data-eform-field]"
      )
    )

    .forEach((el) =>
    {
      const id =
        el.dataset.eformField;

      if (!id)
      {
        return;
      }

    const existing =
      fields[id];

    /* ------------------------------
       ORPHAN SVG FIELD

       Schema is authoritative.

       SVG must not create new
       canonical fields.
    ------------------------------ */

    if (!existing)
    {
      ctx.formValidationReporter?.addIssue({

        category:
          "orphan-svg-field",

        severity:
          "critical",

        field: id,

        message:
          "Field rendered in layout but missing from schema"
      });

      return;
    }

    /* ------------------------------
       AUGMENT EXISTING FIELD
    ------------------------------ */

    fields[id] = {

      ...existing,

      id:
        existing.id || id,

      type:

        existing.type ||

        el.dataset.eformType ||

        "string"
    };
    });

  debug(
    "[extractSchema] fields",
    structuredClone(fields)
  );

  /* ----------------------------------
     MUTATE CANONICAL STATE
  ---------------------------------- */

  state.schema = {

    ...(state.schema || {}),

    fields
  };

  return state;
}
