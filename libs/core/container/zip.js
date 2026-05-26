// libs/core/container/zip.js

/**
 * ZIP container utilities.
 *
 * Responsibilities:
 * - open ZIP containers
 * - read ZIP resources
 * - list ZIP contents
 * - extract embedded ZIP payloads
 *
 * IMPORTANT:
 * This module must remain:
 * - format-agnostic
 * - pipeline-agnostic
 * - UI-agnostic
 *
 * IMPORTANT:
 * This layer only handles:
 * - physical container access
 * - ZIP resource extraction
 *
 * It must NOT:
 * - interpret eForm semantics
 * - validate schema structure
 * - perform runtime normalization
 */

/* ==================================
   JSZIP
================================== */

import JSZip
from "https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm";

/* ==================================
   CONTAINER VALIDATION REPORTER
================================== */

import {
  ContainerValidationReporter
}
from "./container_validationReporter.js";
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

/**
 * Open ZIP container from ArrayBuffer.
 *
 * Returns:
 * - JSZip instance
 * - null
 */
export async function openZip(
  buffer
)
{
  if (!buffer)
  {
    return null;
  }

  try
  {
    /* ------------------------------
       RAW ZIP VALIDATION

       IMPORTANT:
       Must run BEFORE JSZip
       normalization.
    ------------------------------ */

    validateRawZipDirectory(
      buffer
    );

    /* ------------------------------
       OPEN ZIP
    ------------------------------ */

    const zip =
      await JSZip.loadAsync(
        buffer
      );

    debug(
      "[zip] opened"
    );

    return zip;
  }

  catch (e)
  {
    console.warn(
      "[zip] failed to open ZIP",
      e
    );

    throw e;
    }
}

/* ==================================
   READ JSON
================================== */

/**
 * Read JSON resource from ZIP.
 */
export async function readJSON(
  zip,
  path
)
{
  const text =
    await readText(
      zip,
      path
    );

  if (!text)
  {
    return null;
  }

  try
  {
    return JSON.parse(text);
  }

  catch (e)
  {
    console.warn(
      "[zip] invalid JSON",
      path,
      e
    );

    return null;
  }
}

/* ==================================
   READ TEXT
================================== */

/**
 * Read text resource from ZIP.
 */
export async function readText(
  zip,
  path
)
{
  if (!zip || !path)
  {
    return null;
  }

  const file =
    zip.file(path);

  if (!file)
  {
    return null;
  }

  return await file.async(
    "string"
  );
}

/* ==================================
   LIST FILES
================================== */

/**
 * List ZIP file resources.
 *
 * Optional:
 * - prefix filtering
 */
export function listFiles(
  zip,
  prefix = ""
)
{
  const files = [];

  if (!zip)
  {
    return files;
  }

  zip.forEach(
    (path, file) =>
  {
    /* ------------------------------
       SKIP DIRECTORIES
    ------------------------------ */

    if (file.dir)
    {
      return;
    }

    /* ------------------------------
       PREFIX FILTER
    ------------------------------ */

    if (

      prefix &&

      !path.startsWith(prefix)
    )
    {
      return;
    }

    files.push({

      path,

      file
    });
  });

  return files;
}

/* ==================================
   EMBEDDED ZIP EXTRACTION
================================== */

/**
 * Extract embedded ZIP buffer from text.
 *
 * CURRENT TRANSITIONAL SUPPORT:
 * - canonical hex encoding
 * - legacy base64 encoding
 *
 * IMPORTANT:
 * v1.0 canonical container format:
 *
 * <!-- eform-container:start -->
 * HEX_PAYLOAD
 * <!-- eform-container:end -->
 */
export function extractZipFromText(
  text
)
{
  if (!text)
  {
    return null;
  }

  let data = null;

  /* ----------------------------------
     CANONICAL MARKERS
  ---------------------------------- */

  const startTag =
    "<!-- eform-container:start -->";

  const endTag =
    "<!-- eform-container:end -->";

  let start =
    text.indexOf(startTag);

  let end =
    text.indexOf(endTag);

  if (

    start !== -1 &&

    end !== -1 &&

    end > start
  )
  {
    data =
      text.slice(

        start +
        startTag.length,

        end
      );
  }

  /* ----------------------------------
     LEGACY MARKER SUPPORT

     TEMPORARY:
     Migration compatibility only.
  ---------------------------------- */

  else
  {
    const marker =
      "<!-- eform-container";

    start =
      text.indexOf(marker);

    if (start === -1)
    {
      return null;
    }

    end =
      text.indexOf(
        "-->",
        start
      );

    if (end === -1)
    {
      return null;
    }

    data =
      text.slice(

        start +
        marker.length,

        end
      );
  }

  /* ----------------------------------
     NORMALIZE PAYLOAD
  ---------------------------------- */

  data =
    data.trim();

  if (!data)
  {
    return null;
  }

  /* ----------------------------------
     REMOVE WHITESPACE
  ---------------------------------- */

  const compact =
    data.replace(
      /\s+/g,
      ""
    );

  if (!compact)
  {
    return null;
  }

  /* ----------------------------------
     FORMAT DETECTION

     Canonical hex:
     - 0-9a-fA-F only
     - even length

     Otherwise:
     - legacy base64 fallback
  ---------------------------------- */

  const isHex =

    /^[0-9a-fA-F]+$/.test(
      compact
    ) &&

    compact.length % 2 === 0;

  try
  {
    let bytes;

    /* ------------------------------
       HEX DECODING
    ------------------------------ */

    if (isHex)
    {
      bytes =
        new Uint8Array(
          compact.length / 2
        );

      for (
        let i = 0;
        i < bytes.length;
        i++
      )
      {
        bytes[i] =
          parseInt(

            compact.substr(
              i * 2,
              2
            ),

            16
          );
      }
    }

    /* ------------------------------
       BASE64 DECODING (LEGACY)
    ------------------------------ */

    else
    {
      try
      {
        bytes =
          base64ToBytes(
            compact
          );
      }

      catch (err)
      {
        console.warn(
          "[zip] invalid container encoding",
          err
        );

        return null;
      }
    }

    /* ------------------------------
       ZIP SIGNATURE VALIDATION
    ------------------------------ */

    if (

      !bytes ||

      bytes.length < 4
    )
    {
      return null;
    }

    if (

      bytes[0] !== 0x50 ||

      bytes[1] !== 0x4B
    )
    {
      console.warn(
        "[zip] invalid zip signature"
      );

      return null;
    }

    debug(
      "[zip] embedded container extracted"
    );

    return bytes.buffer;
  }

  catch (err)
  {
    console.warn(
      "[zip] extraction failed",
      err
    );

    return null;
  }
}

/* ==================================
   BASE64 DECODING
================================== */

/**
 * Convert base64 string to bytes.
 *
 * TEMPORARY:
 * Legacy compatibility only.
 *
 * Remove after migration to:
 * canonical hex containers.
 */
function base64ToBytes(
  base64
)
{
  /* ----------------------------------
     NODE RUNTIME
  ---------------------------------- */

  if (
    typeof Buffer !==
    "undefined"
  )
  {
    return Uint8Array.from(

      Buffer.from(
        base64,
        "base64"
      )
    );
  }

  /* ----------------------------------
     BROWSER RUNTIME
  ---------------------------------- */

  const binary =
    atob(base64);

  const bytes =
    new Uint8Array(
      binary.length
    );

  for (
    let i = 0;
    i < binary.length;
    i++
  )
  {
    bytes[i] =
      binary.charCodeAt(i);
  }

  return bytes;
}

/* ==================================
   RAW ZIP VALIDATION
================================== */

/**
 * Validate ZIP central directory.
 *
 * IMPORTANT:
 * Reject malformed containers
 * before JSZip normalization.
 */
function validateRawZipDirectory(
  buffer
)
{
  const bytes =
    new Uint8Array(
      buffer
    );

  const decoder =
    new TextDecoder();

  const seen =
    new Set();

  const files =
    new Set();

  const reporter =
    new ContainerValidationReporter();

  /* ----------------------------------
     SCAN CENTRAL DIRECTORY
  ---------------------------------- */

  for (
    let i = 0;
    i < bytes.length - 46;
    i++
  )
  {
    /* ------------------------------
       CENTRAL DIRECTORY HEADER

       PK\x01\x02
    ------------------------------ */

    if (

      bytes[i]     === 0x50 &&
      bytes[i + 1] === 0x4B &&
      bytes[i + 2] === 0x01 &&
      bytes[i + 3] === 0x02
    )
    {
      const fileNameLength =

        bytes[i + 28] |

        (bytes[i + 29] << 8);

      const extraLength =

        bytes[i + 30] |

        (bytes[i + 31] << 8);

      const commentLength =

        bytes[i + 32] |

        (bytes[i + 33] << 8);

      const nameStart =
        i + 46;

      const nameEnd =
        nameStart +
        fileNameLength;

      const fileName =
        decoder.decode(

          bytes.slice(
            nameStart,
            nameEnd
          )
        );

      /* ----------------------------
         INVALID FILE NAME
      ---------------------------- */

      if (!fileName)
      {
        reporter.addIssue({

          category:
            "invalid-zip-entry",

          severity:
            "critical",

          file:
            "",

          message:
            "Invalid ZIP entry"
        });

        continue;
      }

      /* ----------------------------
         UNSAFE ZIP PATH
      ---------------------------- */

      if (

        fileName.includes("..") ||

        fileName.startsWith("/") ||

        fileName.includes("\\")
      )
      {
        reporter.addIssue({

          category:
            "unsafe-zip-path",

          severity:
            "critical",

          file:
            fileName,

          message:
            "Unsafe ZIP path"
        });
      }

      /* ----------------------------
         EXCESSIVE PATH LENGTH
      ---------------------------- */

      if (
        fileName.length > 1024
      )
      {
        reporter.addIssue({

          category:
            "zip-path-too-long",

          severity:
            "critical",

          file:
            fileName,

          message:
            "ZIP entry path too long"
        });
      }

      /* ----------------------------
         DUPLICATE ENTRY
      ---------------------------- */

      if (
        seen.has(
          fileName
        )
      )
      {
        reporter.addIssue({

          category:
            "duplicate-zip-entry",

          severity:
            "critical",

          file:
            fileName,

          message:
            "Duplicate ZIP entry"
        });
      }

      seen.add(
        fileName
      );

      files.add(
        fileName
      );

      i =
        nameEnd +
        extraLength +
        commentLength -
        1;
    }
  }

  /* ==================================
     REQUIRED FILES
  ================================== */

  const requiredFiles = [

    "manifest.json",

    "schema.json",

    "data.json",

    "mimetype"
  ];

  for (
    const file
    of requiredFiles
  )
  {
    if (
      !files.has(
        file
      )
    )
    {
      reporter.addIssue({

        category:
          "missing-required-file",

        severity:
          "critical",

        file,

        message:
          "Missing required file"
      });
    }
  }

  /* ==================================
     LAYOUT FILE VALIDATION
  ================================== */

  const pageNumbers =
    [];

  for (
    const file
    of files
  )
  {
    if (
      !file.startsWith(
        "layout/"
      )
    )
    {
      continue;
    }

    const match =
      file.match(
        /^layout\/page([1-9][0-9]*)\.svg$/
      );

    if (match)
    {
      pageNumbers.push(
        Number(
          match[1]
        )
      );

      continue;
    }

    reporter.addIssue({

      category:
        "invalid-layout-file",

      severity:
        "critical",

      file,

      message:
        "Invalid layout file name"
    });
  }

  /* ==================================
     PAGE SEQUENCE VALIDATION
  ================================== */

  if (
    pageNumbers.length === 0
  )
  {
    reporter.addIssue({

      category:
        "missing-layout-page",

      severity:
        "critical",

      file:
        "layout/page1.svg",

      message:
        "Missing required layout page"
    });
  }

  else
  {
    const highestPage =

      Math.max(
        ...pageNumbers
      );

    const existingPages =
      new Set(
        pageNumbers
      );

    for (
      let page = 1;
      page <= highestPage;
      page++
    )
    {
      if (
        !existingPages.has(
          page
        )
      )
      {
        reporter.addIssue({

          category:
            "missing-layout-page",

          severity:
            "critical",

          file:
            `layout/page${page}.svg`,

          message:
            "Missing required layout page"
        });
      }
    }
  }

  /* ==================================
     FINAL REPORT
  ================================== */

  if (
    reporter.hasIssues()
  )
  {
    const error =
      new Error(
        "Container validation failed"
      );

    error.reporter =
      reporter;

    throw error;
  }
}
