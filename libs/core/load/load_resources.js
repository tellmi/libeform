// libs/core/load/load_resources.js

/**
 * Generic resource loaders.
 *
 * Responsibilities:
 * - load required JSON resources
 * - load optional JSON resources
 * - load text resource arrays
 *
 * IMPORTANT:
 * This module must remain:
 * - format-agnostic
 * - UI-agnostic
 * - orchestration-free
 *
 * IMPORTANT:
 * Resource loading utilities intentionally:
 * - do not mutate runtime state
 * - do not interpret eForm semantics
 * - do not perform validation beyond parsing
 *
 * IMPORTANT:
 * SVG sanitization is intentionally
 * deferred to the canonical
 * sanitization pipeline.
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
   REQUIRED JSON
================================== */

/**
 * Load required JSON resource.
 *
 * Returns:
 * - parsed object
 * - null on failure
 */
export async function loadJSON(
  zip,
  path,
  errors,
  errorCode
)
{
  /* ----------------------------------
     VALIDATE PATH
  ---------------------------------- */

  if (!path)
  {
    errors?.push({

      code:
        errorCode,

      message:
        "Missing path"
    });

    return null;
  }

  /* ----------------------------------
     RESOLVE FILE
  ---------------------------------- */

  const file =
    zip.file(path);

  if (!file)
  {
    errors?.push({

      code:
        errorCode,

      message:
        `${path} not found`
    });

    return null;
  }

  /* ----------------------------------
     LOAD + PARSE
  ---------------------------------- */

  try
  {
    const text =
      await file.async(
        "string"
      );

    const parsed =
      JSON.parse(text);

    debug(
      "[loadJSON] loaded",
      path
    );

    return parsed;
  }

  catch (e)
  {
    errors?.push({

      code:
        errorCode,

      message:
        `Invalid JSON in ${path}`
    });

    console.warn(
      "[loadJSON] invalid JSON",
      path,
      e
    );

    return null;
  }
}

/* ==================================
   OPTIONAL JSON
================================== */

/**
 * Load optional JSON resource.
 *
 * Returns:
 * - parsed object
 * - null if missing/invalid
 */
export async function loadOptionalJSON(
  zip,
  path
)
{
  /* ----------------------------------
     OPTIONAL RESOURCE
  ---------------------------------- */

  if (!path)
  {
    return null;
  }

  const file =
    zip.file(path);

  if (!file)
  {
    return null;
  }

  /* ----------------------------------
     LOAD + PARSE
  ---------------------------------- */

  try
  {
    const text =
      await file.async(
        "string"
      );

    const parsed =
      JSON.parse(text);

    debug(
      "[loadOptionalJSON] loaded",
      path
    );

    return parsed;
  }

  catch (e)
  {
    console.warn(

      "[load_resources] invalid optional JSON",

      path,

      e
    );

    return null;
  }
}

/* ==================================
   TEXT ARRAY
================================== */

/**
 * Load array of text resources.
 *
 * Examples:
 * - SVG layouts
 * - template fragments
 * - text assets
 *
 * IMPORTANT:
 * Missing files are skipped.
 *
 * IMPORTANT:
 * Text resources intentionally remain
 * unparsed during loading to preserve
 * deterministic canonical sanitization.
 */
export async function loadTextArray(
  zip,
  paths
)
{
  /* ----------------------------------
     VALIDATE INPUT
  ---------------------------------- */

  if (!Array.isArray(paths))
  {
    return [];
  }

  const result = [];

  /* ----------------------------------
     LOAD RESOURCES
  ---------------------------------- */

  for (const path of paths)
  {
    const file =
      zip.file(path);

    /* ------------------------------
       SKIP MISSING FILE
    ------------------------------ */

    if (!file)
    {
      continue;
    }

    try
    {
      const text =
        await file.async(
          "string"
        );

      /* ----------------------------
         SKIP EMPTY CONTENT
      ---------------------------- */

      if (

        typeof text === "string" &&

        text.trim().length > 0
      )
      {
        result.push(text);

        debug(
          "[loadTextArray] loaded",
          path
        );
      }
    }

    catch (e)
    {
      console.warn(

        "[load_resources] failed text load",

        path,

        e
      );
    }
  }

  return result;
}
