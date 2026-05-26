// libs/core/normalize/normalize_signature.js

/**
 * Signature SVG normalization.
 *
 * Responsibilities:
 * - normalize sanitized signature SVG
 * - remove editor metadata
 * - remove comments
 * - remove editor namespaces
 * - preserve standalone SVG validity
 *
 * IMPORTANT:
 * This stage is NOT responsible for
 * security sanitization.
 *
 * Security must already be handled by:
 *
 *   sanitizeSVG()
 *
 * IMPORTANT:
 * Returned value remains a valid
 * standalone SVG document.
 *
 * IMPORTANT:
 * This module intentionally preserves:
 * - graphical SVG structure
 * - drawing content
 * - valid rendering attributes
 *
 * while removing:
 * - editor metadata
 * - comments
 * - processing instructions
 * - editor-specific namespaces
 */

/* ==================================
   SVG NAMESPACE
================================== */

const SVG_NS =
  "http://www.w3.org/2000/svg";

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
   SIGNATURE NORMALIZATION
================================== */

/**
 * Normalize sanitized signature SVG.
 *
 * Returns:
 * - normalized SVG string
 * - empty string on failure
 */
export function normalizeSignature(
  svgString
)
{
  /* ----------------------------------
     VALIDATE INPUT
  ---------------------------------- */

  if (

    typeof svgString !==
      "string" ||

    !svgString.trim()
  )
  {
    return "";
  }

  /* ----------------------------------
     PARSE SVG
  ---------------------------------- */

  let doc;

  try
  {
    const parser =
      new DOMParser();

    doc =
      parser.parseFromString(

        svgString,

        "image/svg+xml"
      );
  }

  catch
  {
    return "";
  }

  /* ----------------------------------
     ROOT VALIDATION
  ---------------------------------- */

  const root =
    doc.documentElement;

  if (

    !root ||

    root.nodeName.toLowerCase() !==
      "svg"
  )
  {
    return "";
  }

  debug(
    "[normalizeSignature] parsed SVG"
  );

  /* ----------------------------------
     CREATE CLEAN ROOT SVG
  ---------------------------------- */

  const cleanRoot =
    doc.createElementNS(

      SVG_NS,

      "svg"
    );

  cleanRoot.setAttribute(
    "xmlns",
    SVG_NS
  );

  /* ----------------------------------
     VIEWBOX
  ---------------------------------- */

  const viewBox =
    root.getAttribute(
      "viewBox"
    );

  if (viewBox)
  {
    cleanRoot.setAttribute(
      "viewBox",
      viewBox
    );
  }

  /* ----------------------------------
     SIZE ATTRIBUTES
  ---------------------------------- */

  const width =
    root.getAttribute(
      "width"
    );

  const height =
    root.getAttribute(
      "height"
    );

  if (width)
  {
    cleanRoot.setAttribute(
      "width",
      width
    );
  }

  if (height)
  {
    cleanRoot.setAttribute(
      "height",
      height
    );
  }

  /* ----------------------------------
     COPY CLEAN CHILDREN

     IMPORTANT:
     We intentionally:
     - remove comments
     - remove processing instructions
     - remove editor metadata
     - preserve graphical content
  ---------------------------------- */

  for (const child of root.childNodes)
  {
    const cleanChild =
      normalizeNode(
        child,
        doc
      );

    if (cleanChild)
    {
      cleanRoot.appendChild(
        cleanChild
      );
    }
  }

  /* ----------------------------------
     SERIALIZE SVG
  ---------------------------------- */

  const serializer =
    new XMLSerializer();

  const normalized =
    serializer
      .serializeToString(
        cleanRoot
      )
      .trim();

  debug(
    "[normalizeSignature] completed"
  );

  return normalized;
}

/* ==================================
   NODE NORMALIZATION
================================== */

/**
 * Normalize SVG node recursively.
 *
 * Removes:
 * - comments
 * - processing instructions
 * - editor metadata
 */
function normalizeNode(
  node,
  doc
)
{
  /* ----------------------------------
     REMOVE COMMENTS
  ---------------------------------- */

  if (
    node.nodeType ===
    Node.COMMENT_NODE
  )
  {
    return null;
  }

  /* ----------------------------------
     REMOVE PROCESSING INSTRUCTIONS
  ---------------------------------- */

  if (
    node.nodeType ===
    Node.PROCESSING_INSTRUCTION_NODE
  )
  {
    return null;
  }

  /* ----------------------------------
     TEXT NODE
  ---------------------------------- */

  if (
    node.nodeType ===
    Node.TEXT_NODE
  )
  {
    return doc.createTextNode(
      node.nodeValue || ""
    );
  }

  /* ----------------------------------
     ELEMENTS ONLY
  ---------------------------------- */

  if (
    node.nodeType !==
    Node.ELEMENT_NODE
  )
  {
    return null;
  }

  const tag =
    node.nodeName.toLowerCase();

  const cleanEl =
    doc.createElementNS(

      SVG_NS,

      tag
    );

  /* ----------------------------------
     COPY ATTRIBUTES

     IMPORTANT:
     Remove:
     - inkscape attrs
     - sodipodi attrs
     - editor namespaces
  ---------------------------------- */

  for (const attr of node.attributes)
  {
    const name =
      attr.name;

    const value =
      attr.value;

    const lower =
      name.toLowerCase();

    /* ------------------------------
       REMOVE EDITOR ATTRIBUTES
    ------------------------------ */

    if (
      lower.startsWith(
        "inkscape:"
      )
    )
    {
      continue;
    }

    if (
      lower.startsWith(
        "sodipodi:"
      )
    )
    {
      continue;
    }

    if (
      lower.startsWith(
        "xmlns:"
      )
    )
    {
      continue;
    }

    cleanEl.setAttribute(
      name,
      value
    );
  }

  /* ----------------------------------
     NORMALIZE CHILDREN
  ---------------------------------- */

  for (const child of node.childNodes)
  {
    const cleanChild =
      normalizeNode(
        child,
        doc
      );

    if (cleanChild)
    {
      cleanEl.appendChild(
        cleanChild
      );
    }
  }

  return cleanEl;
}
