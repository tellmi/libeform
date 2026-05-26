// libs/core/load/load_file.js

/**
 * Physical/container-level loader.
 *
 * Responsibilities:
 * - extract physical container buffer
 * - open ZIP container
 * - normalize container access
 *
 * IMPORTANT:
 * This layer must remain:
 * - format-agnostic
 * - schema-agnostic
 * - pipeline-agnostic
 *
 * IMPORTANT:
 * This module must NOT:
 * - interpret eForm structure
 * - load schema/data
 * - perform runtime normalization
 *
 * Higher-level resource loading belongs to:
 * - load.eform.js
 */

/* ==================================
   CONTAINER EXTRACTION
================================== */

import {
  extractContainerBuffer
}
from "../container/extract.js";

/* ==================================
   ZIP ACCESS
================================== */

import {
  openZip
}
from "../container/zip.js";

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
   LOAD FILE
================================== */

/**
 * Load physical eForm container.
 *
 * Returns:
 *
 * {
 *   file,
 *   fileName,
 *   zip
 * }
 */
export async function loadFile(
  file
)
{
  /* ----------------------------------
     EXTRACT CONTAINER BUFFER
  ---------------------------------- */

  const buffer =
    await extractContainerBuffer(
      file
    );

  debug(
    "[loadFile] buffer extracted"
  );

  /* ----------------------------------
     OPEN ZIP CONTAINER
  ---------------------------------- */

  const zip =
    await openZip(
      buffer
    );

  debug(
    "[loadFile] ZIP opened",
    file?.name
  );

  /* ----------------------------------
     RESULT
  ---------------------------------- */

  return {

    file,

    fileName:
      file.name || null,

    zip
  };
}
