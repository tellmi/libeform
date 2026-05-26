// libs/core/sanitize/sanitize_zip.js

/**
 * ZIP/container sanitization.
 *
 * Responsibilities:
 * - validate ZIP file paths
 * - block traversal attacks
 * - verify required resources
 * - normalize manifest layout references
 *
 * IMPORTANT:
 * This module operates ONLY on:
 * - physical container structure
 * - ZIP-level references
 *
 * IMPORTANT:
 * This module does NOT:
 * - parse schema semantics
 * - validate runtime state
 * - interpret eForm content
 */

/* ==================================
   REQUIRED FILES
================================== */

/**
 * Minimal required container resources.
 */
const REQUIRED_FILES = new Set([

  "manifest.json",

  "schema.json",

  "data.json"
]);

/* ==================================
   ALLOWED PREFIXES
================================== */

/**
 * Allowed ZIP path prefixes.
 *
 * IMPORTANT:
 * Prevents arbitrary filesystem-like
 * container structures.
 */
const ALLOWED_PREFIXES = [

  "layout/",

  "formulas/",

  "registries/",

  ""
];

/* ==================================
   DEBUG CONFIGURATION
================================== */

/**
 * Conditional debug logger.
 */
function debug(...args)
{
  if (
    typeof window !== "undefined" &&
    window.EFORM_DEBUG
  )
  {
    console.log(...args);
  }
}

/* ==================================
   ZIP SANITIZATION
================================== */

/**
 * Sanitize ZIP/container structure.
 */
export function sanitizeZipStructure(
  form,
  ctx = {}
)
{
  /* ----------------------------------
     VALIDATE FORM
  ---------------------------------- */

  if (

    !form ||

    typeof form !== "object"
  )
  {
    ctx.reporter?.report({

      type:
        "container",

      file:
        "container",

      category:
        "invalid-form-object",

      securityImpact:
        "suspicious",

      severity:
        "critical",

      action:
        "rejected",

      message:
        "Invalid form object rejected"
    });

    throw new Error(
      "Invalid form object"
    );
  }

  const zip =
    form.zip;

  /* ----------------------------------
     VALIDATE ZIP
  ---------------------------------- */

  if (

    !zip ||

    typeof zip.file !==
      "function"
  )
  {
    ctx.reporter?.report({

      type:
        "container",

      file:
        "container",

      category:
        "invalid-zip-container",

      securityImpact:
        "suspicious",

      severity:
        "critical",

      action:
        "rejected",

      message:
        "Invalid ZIP container rejected"
    });

    throw new Error(
      "Invalid ZIP container"
    );
  }

  const files =
    Object.keys(
      zip.files || {}
    );

  debug(
    "[sanitizeZipStructure] files",
    files
  );

  /* ----------------------------------
     VALIDATE FILE PATHS
  ---------------------------------- */

  for (const path of files)
  {
    if (!isSafePath(path))
    {
      ctx.reporter?.report({

        type:
          "container",

        file:
          path,

        category:
          "unsafe-zip-path",

        securityImpact:
          "dangerous",

        severity:
          "critical",

        action:
          "rejected",

        fragment:
          path,

        preserveFullFragment:
          true,

        message:
          "Unsafe ZIP path rejected"
      });

      throw new Error(
        "Unsafe ZIP path: " + path
      );
    }
  }

  /* ----------------------------------
     VERIFY REQUIRED FILES
  ---------------------------------- */

  for (const req of REQUIRED_FILES)
  {
    if (!zip.file(req))
    {
      ctx.reporter?.report({

        type:
          "container",

        file:
          req,

        category:
          "missing-required-file",

        securityImpact:
          "suspicious",

        severity:
          "critical",

        action:
          "rejected",

        fragment:
          req,

        preserveFullFragment:
          true,

        message:
          "Required ZIP resource missing"
      });

      throw new Error(
        "Missing required file: " + req
      );
    }
  }

  /* ----------------------------------
     NORMALIZE LAYOUT REFERENCES
  ---------------------------------- */

  if (form.manifest?.layout)
  {
    form.manifest.layout =
      sanitizeLayout(

        form.manifest.layout,

        zip,

        ctx
      );

    debug(
      "[sanitizeZipStructure] layout normalized"
    );
  }

  return form;
}

/* ==================================
   PATH SAFETY
================================== */

/**
 * Validate ZIP-internal path safety.
 */
function isSafePath(
  path
)
{
  /* ----------------------------------
     INVALID PATH
  ---------------------------------- */

  if (

    !path ||

    typeof path !== "string"
  )
  {
    return false;
  }

  /* ----------------------------------
     BLOCK TRAVERSAL
  ---------------------------------- */

  if (path.includes(".."))
  {
    return false;
  }

  /* ----------------------------------
     BLOCK ABSOLUTE PATHS
  ---------------------------------- */

  if (path.startsWith("/"))
  {
    return false;
  }

  /* ----------------------------------
     BLOCK BACKSLASHES
  ---------------------------------- */

  if (path.includes("\\"))
  {
    return false;
  }

  /* ----------------------------------
     PREFIX VALIDATION
  ---------------------------------- */

  return ALLOWED_PREFIXES.some(
    (prefix) =>

      path === prefix ||

      path.startsWith(prefix)
  );
}

/* ==================================
   LAYOUT SANITIZATION
================================== */

/**
 * Sanitize manifest layout references.
 *
 * Supports:
 * - legacy arrays
 * - named layout registries
 */
function sanitizeLayout(
  layout,
  zip,
  ctx
)
{
  /* ----------------------------------
     EMPTY LAYOUT
  ---------------------------------- */

  if (!layout)
  {
    return {};
  }

  /* ----------------------------------
     LEGACY ARRAY FORMAT
  ---------------------------------- */

  if (Array.isArray(layout))
  {
    return layout

      .map((path) =>
        sanitizePathRef(

          path,

          zip,

          ctx
        )
      )

      .filter(Boolean);
  }

  /* ----------------------------------
     NAMED LAYOUT REGISTRY
  ---------------------------------- */

  if (
    typeof layout === "object"
  )
  {
    const clean = {};

    for (const key of Object.keys(layout))
    {
      const pages =
        layout[key];

      if (!Array.isArray(pages))
      {
        ctx.reporter?.report({

          type:
            "container",

          file:
            "manifest.json",

          category:
            "invalid-layout-pages",

          securityImpact:
            "suspicious",
            
          severity:
            "warning",

          action:
            "removed",

          fragment:
            key,

          message:
            "Invalid layout page registry removed"
        });

        continue;
      }

      const safePages =
        pages

          .map((path) =>
            sanitizePathRef(

              path,

              zip,

              ctx
            )
          )

          .filter(Boolean);

      if (safePages.length > 0)
      {
        clean[key] =
          safePages;
      }
    }

    return clean;
  }

  ctx.reporter?.report({

    type:
      "container",

    file:
      "manifest.json",

    category:
      "invalid-layout-structure",

    securityImpact:
      "suspicious",
    
    severity:
      "warning",

    action:
      "rewritten",

    message:
      "Invalid layout structure replaced"
  });

  return {};
}

/* ==================================
   PATH REFERENCE SANITIZATION
================================== */

/**
 * Sanitize ZIP resource reference.
 */
function sanitizePathRef(
  path,
  zip,
  ctx
)
{
  /* ----------------------------------
     STRING ONLY
  ---------------------------------- */

  if (
    typeof path !== "string"
  )
  {
    ctx.reporter?.report({

      type:
        "container",

      file:
       "manifest.json",

      category:
        "invalid-layout-reference",

      securityImpact:
        "suspicious",

      severity:
        "warning",

      action:
        "removed",

      fragment:
        typeof path,

      message:
        "Non-string layout reference removed"
    });

    return null;
  }

  /* ----------------------------------
     NORMALIZE PATH
  ---------------------------------- */

  const clean =
    path
      .trim()
      .replace(/^\/+/, "");

  /* ----------------------------------
     SAFE PATH VALIDATION
  ---------------------------------- */

  if (!isSafePath(clean))
  {
    ctx.reporter?.report({

      type:
        "container",

      file:
        clean,

      category:
        "unsafe-layout-reference",

      securityImpact:
        "dangerous",

      severity:
        "critical",

      action:
        "removed",

      fragment:
        clean,

      preserveFullFragment:
        true,

      message:
        "Unsafe layout reference removed"
    });

    return null;
  }

  /* ----------------------------------
     VERIFY FILE EXISTS
  ---------------------------------- */

  if (!zip.file(clean))
  {
    ctx.reporter?.report({

      type:
        "container",

      file:
        clean,

      category:
        "missing-layout-resource",

      securityImpact:
        "clean",

      severity:
        "warning",

      action:
        "removed",

      fragment:
        clean,

      preserveFullFragment:
        true,

      message:
        "Missing layout resource removed"
    });

    return null;
  }

  return clean;
}
