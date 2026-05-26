// libs/core/sanitize/sanitize_svg.js

/**
 * SVG sanitization.
 *
 * Responsibilities:
 * - remove dangerous SVG elements
 * - remove unsafe SVG attributes
 * - block external references
 * - preserve safe SVG rendering
 *
 * IMPORTANT:
 * This module sanitizes standalone SVG documents.
 *
 * IMPORTANT:
 * This module intentionally preserves:
 * - safe graphical SVG content
 * - internal references
 * - rendering structure
 *
 * while removing:
 * - scripts
 * - foreignObject
 * - inline event handlers
 * - external references
 * - inline CSS
 */

/* ==================================
   SVG NAMESPACE
================================== */

const SVG_NS =
  "http://www.w3.org/2000/svg";

/* ==================================
   SECURITY LIMITS
================================== */

/**
 * Maximum recursive SVG depth.
 *
 * Prevents:
 * - pathological SVG nesting
 * - recursive payload abuse
 */
const MAX_DEPTH = 100;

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
   MAIN ENTRY
================================== */

/**
 * Sanitize SVG markup.
 *
 * Returns:
 * - sanitized SVG string
 * - empty string on failure
 */
export function sanitizeSVG(
  svgString,
  ctx = {}
)
{
  debug(
    "[sanitizeSVG] called",
    ctx.file
  );
  /* ----------------------------------
     VALIDATE INPUT
  ---------------------------------- */

  if (

    typeof svgString !==
      "string" ||

    !svgString.trim()
  )
  {
    ctx.reporter?.report({

      type:
        "svg",
  
      file:
        ctx.file ||
        "svg",

      category:
        "invalid-svg-input",

      securityImpact:
        "clean",

      severity:
        "warning",

      action:
        "removed",

      message:
        "Invalid SVG input rejected"
    });

    return "";
  }

  let doc;

  /* ----------------------------------
     PARSE SVG
  ---------------------------------- */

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
    ctx.reporter?.report({

      type:
        "svg",
  
      file:
        ctx.file ||
        "svg",

      category:
        "svg-parse-failure",

      securityImpact:
        "suspicious",

      severity:
        "warning",

      action:
        "removed",

      message:
        "SVG parsing failed"
    });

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
    ctx.reporter?.report({

      type:
        "svg",
  
      file:
        ctx.file ||
        "svg",

      category:
        "invalid-svg-root",

      securityImpact:
        "suspicious",

      severity:
        "warning",

      action:
        "removed",

      message:
        "Invalid SVG root rejected"
    });

    return "";
  }

  debug(
    "[sanitizeSVG] parsed SVG"
  );

  /* ----------------------------------
     SANITIZE TREE
  ---------------------------------- */

  const clean =
    sanitizeNode(

      root,

      doc,

      ctx,

      true,

      0
    );

  if (!clean)
  {
    ctx.reporter?.report({

      type:
        "svg",
  
      file:
        ctx.file ||
        "svg",

      category:
        "svg-sanitization-failure",

      securityImpact:
        "suspicious",

      severity:
        "warning",

      action:
        "removed",

      message:
        "SVG sanitization failed"
    });

    return "";
  }

  debug(
    "[sanitizeSVG] sanitized SVG"
  );

  /* ----------------------------------
     SERIALIZE SVG
  ---------------------------------- */

  return serializeSVG(clean);
}

/* ==================================
   NODE SANITIZER
================================== */

/**
 * Recursively sanitize SVG nodes.
 */
function sanitizeNode(
  node,
  doc,
  ctx,
  isRoot = false,
  depth = 0
)
{
  /* ----------------------------------
     DEPTH PROTECTION
  ---------------------------------- */

  if (depth > MAX_DEPTH)
  {
    ctx.reporter?.report({

      type:
        "svg",
  
      file:
        ctx.file ||
        "svg",

      category:
        "svg-depth-limit",

      securityImpact:
        "suspicious",

      severity:
        "warning",

      action:
        "removed",

      message:
        "Maximum SVG recursion depth exceeded"
    });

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
    let text =
      sanitizeText(
        node.nodeValue
      );

    const parentTag =
      node.parentNode?.localName
        ?.toLowerCase();

    if (
      parentTag === "style"
    )
    {
      text =
        sanitizeCSS(
          text,
          ctx
        );
    }

    return doc.createTextNode(
      text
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
    (
      node.localName ||

      node.nodeName
    )
    .toLowerCase();

  /* ----------------------------------
     BLOCK DANGEROUS ELEMENTS
  ---------------------------------- */

  if (tag === "script")
  {
    ctx.reporter?.report({

      type:
        "svg",
  
      file:
        ctx.file ||
        "svg",

      category:
        "script-element",

      severity:
        "critical",

      securityImpact:
        "dangerous",

      action:
        "removed",

      fragment:
        node.outerHTML,

      message:
        "Script element removed"
    });

    return null;
  }

  if (tag === "foreignobject")
  {
    ctx.reporter?.report({

      type:
        "svg",
  
      file:
        ctx.file ||
        "svg",

      category:
        "foreign-object",

      severity:
        "critical",

      securityImpact:
        "dangerous",

      action:
        "removed",

      fragment:
        node.outerHTML,

      message:
        "foreignObject element removed"
    });

    return null;
  }

  /* ----------------------------------
     CREATE CLEAN ELEMENT
  ---------------------------------- */

  const cleanEl =
    doc.createElementNS(

      SVG_NS,

      tag
    );

  /* ----------------------------------
     ROOT SVG HANDLING
  ---------------------------------- */

  if (

    isRoot &&

    tag === "svg"
  )
  {
    cleanEl.setAttribute(
      "xmlns",
      SVG_NS
    );

    const viewBox =
      node.getAttribute(
        "viewBox"
      );

    if (viewBox)
    {
      cleanEl.setAttribute(
        "viewBox",
        viewBox
      );
    }
  }

  /* ----------------------------------
     SANITIZE ATTRIBUTES
  ---------------------------------- */

  for (const attr of node.attributes)
  {
    const name =
      attr.name;

    const value =
      attr.value;

    /* ------------------------------
       ROOT XMLNS HANDLED MANUALLY
    ------------------------------ */

    if (

      isRoot &&

      name === "xmlns"
    )
    {
      continue;
    }

    /* ------------------------------
       SAFE ATTRIBUTE CHECK
    ------------------------------ */

    if (
      !isSafeAttribute(
        name,
        value
      )
    )
    {
      const category =
        getUnsafeAttributeCategory(
          name,
          value
        );

      ctx.reporter?.report({

        type:
          "svg",

        file:
          ctx.file ||
          "svg",

        category,

        severity:
          "critical",

        securityImpact:
          "dangerous",

        action:
          "removed",

        fragment:
          `${name}="${value}"`,

        message:
          "Unsafe SVG attribute removed"
      });

      continue;
    }

    /* ------------------------------
       SANITIZE VALUE
    ------------------------------ */

    const safeValue =
      sanitizeAttributeValue(

        name,

        value,

        ctx
      );

    if (safeValue != null)
    {
      cleanEl.setAttribute(

        name,

        safeValue
      );
    }
  }

  /* ----------------------------------
     SANITIZE CHILDREN
  ---------------------------------- */

  for (const child of node.childNodes)
  {
    const cleanChild =
      sanitizeNode(

        child,

        doc,

        ctx,

        false,

        depth + 1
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

/* ==================================
   ATTRIBUTE CLASSIFICATION
================================== */

function getUnsafeAttributeCategory(
  name,
  value
)
{
  const attr =
    String(name)
      .toLowerCase();

  const lowerValue =
    String(value)
      .toLowerCase();

  if (
    attr.startsWith("on")
  )
  {
    return "event-handler";
  }

  if (
    attr === "style"
  )
  {
    return "inline-style";
  }

  if (

    attr === "href" ||

    attr === "xlink:href"
  )
  {
    if (
      lowerValue.startsWith(
        "javascript:"
      )
    )
    {
      return "javascript-url";
    }

    if (
      lowerValue.startsWith(
        "data:"
      )
    )
    {
      return "data-url";
    }

    if (
      !String(value)
        .trim()
        .startsWith("#")
    )
    {
      return "external-resource";
    }
  }
  

  return null;
}

/* ==================================
   ATTRIBUTE SAFETY
================================== */

/**
 * Validate SVG attribute safety.
 */
function isSafeAttribute(
  name,
  value
)
{
  return (
    getUnsafeAttributeCategory(
      name,
      value
    ) === null
  );
}

/**
 * Sanitize SVG attribute values.
 */
function sanitizeAttributeValue(
  name,
  value,
  ctx
)
{
  if (
    typeof value !== "string"
  )
  {
    return null;
  }

  /* ----------------------------------
     BLOCK EXTERNAL url(...)
  ---------------------------------- */

  const normalized =
    value.replace(
      /\s+/g,
      ""
    );

  if (
    normalized.includes(
      "url("
    )
  )
  {
    if (
      !normalized.includes(
        "url(#"
      )
    )
    {
      ctx.reporter?.report({

        type:
          "svg",

        file:
          ctx.file ||
          "svg",

        category:
          "external-url-reference",

        severity:
          "critical",

        securityImpact:
          "dangerous",

        action:
          "removed",

        fragment:
          value,

        message:
          "External SVG url() reference removed"
      });

      return null;
    }
  }

  return value;
}

/* ==================================
   TEXT SANITIZATION
================================== */

/**
 * Sanitize text node content.
 */
function sanitizeText(
  text
)
{
  if (!text)
  {
    return "";
  }

  /* ----------------------------------
     LENGTH LIMIT
  ---------------------------------- */

  return text.slice(0, 1000);
}

/* ==================================
   CSS SANITIZATION
================================== */

/**
 * Sanitize CSS elements.
 */
function sanitizeCSS(
  css,
  ctx
)
{
  if (typeof css !== "string")
  {
    return "";
  }

  return css.replace(

    /url\s*\(\s*(['"]?)(.*?)\1\s*\)/gi,

    (match, quote, url) =>
    {
      const trimmed =
        String(url).trim();

      if (
        trimmed.startsWith("#")
      )
      {
        return match;
      }

      ctx.reporter?.report({

        type:
          "svg",
  
        file:
          ctx.file ||
          "svg",

        category:
          "external-css-resource",

        severity:
          "critical",

        securityImpact:
          "dangerous",

        action:
          "removed",

        fragment:
          match,

        message:
          "External CSS url() reference removed"
      });

      return "none";
    }
  );
}

/* ==================================
   SERIALIZATION
================================== */

/**
 * Serialize sanitized SVG node.
 */
function serializeSVG(
  node
)
{
  const serializer =
    new XMLSerializer();

  return serializer
    .serializeToString(node);
}


