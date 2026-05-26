// libs/core/container/path.js

/**
 * ZIP container path resolution.
 *
 * Responsibilities:
 * - normalize resource paths
 * - resolve layout path variants
 * - validate ZIP resource existence
 *
 * IMPORTANT:
 * This module is infrastructure-only.
 *
 * It must NOT:
 * - interpret document structure
 * - parse manifests
 * - mutate ZIP contents
 *
 * IMPORTANT:
 * Resource resolution intentionally supports:
 * - normalized paths
 * - lowercase fallback paths
 * - optional layout/ prefixes
 */

/* ==================================
   LAYOUT PATH RESOLUTION
================================== */

/**
 * Resolve ZIP-internal layout/resource path.
 *
 * Returns:
 * - resolved ZIP path
 * - null
 */
export function resolveLayoutPath(
  path,
  zip
)
{
  /* ----------------------------------
     VALIDATE INPUT
  ---------------------------------- */

  if (!path || !zip)
  {
    return null;
  }

  /* ----------------------------------
     NORMALIZE PATH

     IMPORTANT:
     Remove:
     - leading whitespace
     - leading slashes
  ---------------------------------- */

  const normalized =

    path
      .trim()
      .replace(/^\/+/, "");

  /* ----------------------------------
     SECURITY VALIDATION

     IMPORTANT:
     Layout references must never
     escape the logical container.

     Reject:
     - ../
     - ..\
     - backslash paths
  ---------------------------------- */

  if (

    normalized.includes("..") ||

    normalized.includes("\\")
  )
  {
    return null;
  }

  /* ----------------------------------
     PATH CANDIDATES

     Supports:
     - exact path
     - lowercase path
     - layout/ prefixed path
     - layout/ stripped path
  ---------------------------------- */

  const candidates = [

    normalized,

    normalized.toLowerCase(),

    "layout/" +

      normalized.replace(
        /^layout\//,
        ""
      ),

    normalized.replace(
      /^layout\//,
      ""
    )
  ];

  /* ----------------------------------
     RESOLVE EXISTING FILE
  ---------------------------------- */

  for (const candidate of candidates)
  {
    if (
      zip.file(candidate)
    )
    {
      return candidate;
    }
  }

  /* ----------------------------------
     NOT FOUND
  ---------------------------------- */

  return null;
}
