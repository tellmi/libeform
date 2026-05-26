// libs/core/container/extract.js

/**
 * Physical container extraction.
 *
 * Responsibilities:
 * - extract embedded ZIP containers
 * - support raw ZIP fallback loading
 * - normalize binary container access
 *
 * Supported container formats:
 * - embedded SVG hex ZIP
 * - embedded SVG base64 ZIP
 * - raw ZIP container
 *
 * IMPORTANT:
 * This layer is container-level only.
 *
 * This module must NOT:
 * - interpret eForm structure
 * - parse manifests
 * - parse schema/data
 * - perform runtime normalization
 */

/* ==================================
   ZIP EXTRACTION
================================== */

import {
  extractZipFromText
}
from "./zip.js";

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
   CONTAINER EXTRACTION
================================== */

/**
 * Extract physical container buffer.
 *
 * Returns:
 * - ArrayBuffer
 * - null
 */
export async function extractContainerBuffer(
  file
)
{
  if (!file)
  {
    return null;
  }

  debug(
    "[container] extract",
    file.name
  );

  /* ----------------------------------
     TEXT EXTRACTION

     IMPORTANT:
     Embedded container formats are
     text-based SVG wrappers.
  ---------------------------------- */

  const text =
    await file.text();

  /* ----------------------------------
     EMBEDDED CONTAINER EXTRACTION
  ---------------------------------- */

  const extracted =
    extractZipFromText(
      text
    );

  if (extracted)
  {
    debug(
      "[container] embedded ZIP extracted"
    );

    return extracted;
  }

  /* ----------------------------------
     RAW ZIP FALLBACK

     IMPORTANT:
     Supports direct binary container
     loading without SVG wrapper.
  ---------------------------------- */

  debug(
    "[container] using raw ZIP fallback"
  );

  return await file.arrayBuffer();
}
