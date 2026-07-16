// libs/core/save/save.eform.js

/**
 * Canonical eForm save stage.
 *
 * Responsibilities:
 * - write canonical state into ZIP
 * - persist data resources
 * - persist formula resources
 * - persist standalone SVG container
 *
 * IMPORTANT:
 * Final .eform output is:
 *
 *   valid standalone SVG
 *   + embedded ZIP payload
 *
 * IMPORTANT:
 * Embedded ZIP payload MUST remain
 * INSIDE the OUTERMOST root <svg>.
 *
 * IMPORTANT:
 * Canonical container encoding is:
 * - lowercase hexadecimal
 *
 * NEVER:
 * - base64 encoding
 * - mixed encodings
 * - alternate container formats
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
   SVG NAMESPACE
================================== */

const SVG_NS =
  "http://www.w3.org/2000/svg";

/* ==================================
   PAGE SPACING
================================== */

/**
 * Canonical page spacing.
 *
 * IMPORTANT:
 * Applied between vertically stacked
 * preview pages.
 */
const PAGE_SPACING = 40;

/* ==================================
   SAVE EFORM
================================== */

/**
 * Save canonical runtime state
 * into standalone .eform container.
 */
export async function saveEForm(
  state,
  options = {}
)
{
  /* ----------------------------------
     VALIDATE STATE
  ---------------------------------- */

  if (!state)
  {
    throw new Error(
      "No state provided"
    );
  }

  const {

    exportArtifacts = null

  } = options;

  /* ----------------------------------
     ROOT STRUCTURES
  ---------------------------------- */

  const {
    zip,
    manifest
  } = state;

  if (!zip)
  {
    throw new Error(
      "Missing ZIP in state"
    );
  }

  if (!manifest)
  {
    throw new Error(
      "Missing manifest in state"
    );
  }

  /* ----------------------------------
     CANONICAL DATA
  ---------------------------------- */

  const data =
    state.data || {};

  const formulas =
    state.formulas || {};

  /* ----------------------------------
     WRITE DATA RESOURCE
  ---------------------------------- */

  if (!manifest.data)
  {
    throw new Error(
      "Manifest missing data path"
    );
  }

  zip.file(

    manifest.data,

    JSON.stringify(
      data,
      null,
      2
    )
  );

  debug(
    "[saveEForm] data written",
    manifest.data
  );

  /* ----------------------------------
     WRITE FORMULAS RESOURCE
  ---------------------------------- */

  if (manifest.formulas)
  {
    zip.file(

      manifest.formulas,

      JSON.stringify(
        {
          formulas
        },
        null,
        2
      )
    );

    debug(
      "[saveEForm] formulas written",
      manifest.formulas
    );
  }

  /* ----------------------------------
     WRITE SIGNATURE RESOURCES
  ---------------------------------- */

  await writeSignatureResources(
    zip,
    data
  );

  /* ----------------------------------
     BUILD PREVIEW SVG
  ---------------------------------- */

  const previewSVG =
    await buildPreviewSVG(
      exportArtifacts
    );

  if (!previewSVG)
  {
    throw new Error(
      "Failed to build preview SVG"
    );
  }

  debug(
    "[saveEForm] preview SVG built"
  );

  /* ----------------------------------
     WRITE EXPORT ARTIFACTS
  ---------------------------------- */

  if (exportArtifacts)
  {
    exportArtifacts.previewSVG =
      previewSVG;

    await writeExportArtifacts(
      zip,
      exportArtifacts
    );
  }

  else
  {
    zip.file(
      "preview.svg",
      previewSVG
    );
  }

  /* ----------------------------------
     GENERATE FINAL ZIP
  ---------------------------------- */

  const zipBytes =
    await zip.generateAsync({

      type:
        "uint8array"
    });

  debug(
    "[saveEForm] zip generated",
    zipBytes.length
  );

  /* ----------------------------------
     CANONICAL HEX ENCODING
  ---------------------------------- */

  const payload =
    bytesToHex(
      zipBytes
    );

  debug(
    "[saveEForm] payload encoded"
  );

  /* ----------------------------------
     EMBED ZIP PAYLOAD

     IMPORTANT:
     Inject ONLY into the OUTERMOST
     closing </svg>.

     IMPORTANT:
     Canonical container format:

     <!-- eform-container
     HEX_PAYLOAD
     -->

     Loader compatibility depends
     on this exact structure.
  ---------------------------------- */

const embeddedPayload =
`
<!-- eform-container:start -->
${payload}
<!-- eform-container:end -->
`;

  const closingTag =
    "</svg>";

  const lastIndex =
    previewSVG.lastIndexOf(
      closingTag
    );

  if (lastIndex === -1)
  {
    throw new Error(
      "Preview SVG missing closing tag"
    );
  }

  const finalDocument =

    previewSVG.slice(
      0,
      lastIndex
    ) +

    embeddedPayload +

    "\n</svg>";

  debug(
    "[saveEForm] payload embedded"
  );

  /* ----------------------------------
     FINAL BLOB
  ---------------------------------- */

  return new Blob(
    [
      finalDocument
    ],
    {
      type:
        "application/vnd.eform+zip"
    }
  );
}

/* ==================================
   SIGNATURE RESOURCES
================================== */

/**
 * Persist signature SVG resources.
 *
 * IMPORTANT:
 * Signature SVGs remain standalone
 * resources inside the ZIP container.
 */
async function writeSignatureResources(
  zip,
  data
)
{
  if (!zip || !data)
  {
    return;
  }

  for (
    const [
      fieldId,
      value
    ] of Object.entries(data)
  )
  {
    /* ------------------------------
       SIGNATURE OBJECT ONLY
    ------------------------------ */

    if (

      !value ||

      typeof value !==
        "object"
    )
    {
      continue;
    }

    if (
      value.type !== "svg"
    )
    {
      continue;
    }

    if (

      typeof value.value !==
      "string"
    )
    {
      continue;
    }

    zip.file(

      `signatures/${fieldId}.svg`,

      value.value
    );

    debug(
      "[saveEForm] signature written",
      fieldId
    );
  }
}

/* ==================================
   EXPORT ARTIFACTS
================================== */

/**
 * Persist generated export artifacts.
 *
 * Examples:
 * - preview.svg
 * - thumbnails
 * - (export.json) -> currently deactivated
 */
async function writeExportArtifacts(
  zip,
  artifacts
)
{
  if (!zip || !artifacts)
  {
    return;
  }

  debug(
    "[saveEForm] export artifacts",
    artifacts
  );

  /* ----------------------------------
     PREVIEW SVG
  ---------------------------------- */

  if (artifacts.previewSVG)
  {
    zip.file(

      "preview.svg",

      artifacts.previewSVG
    );
  }

  /* ----------------------------------
     THUMBNAILS
  ---------------------------------- */

  if (artifacts.thumbnails)
  {
    for (
      const [
        path,
        content
      ] of Object.entries(
        artifacts.thumbnails
      )
    )
    {
      zip.file(
        path,
        content
      );
    }
  }

  /* ----------------------------------
     EXPORT METADATA
     currently deactivated


  if (artifacts.metadata)
  {
    zip.file(

      "export.json",

      JSON.stringify(
        artifacts.metadata,
        null,
        2
      )
    );
  }
  ---------------------------------- */
}

/* ==================================
   PREVIEW SVG
================================== */

/**
 * Build standalone preview SVG.
 *
 * IMPORTANT:
 * Preview generation uses detached
 * export render artifacts.
 *
 * IMPORTANT:
 * Multiple pages are vertically stacked
 * into a single canonical SVG document.
 */
async function buildPreviewSVG(
  exportArtifacts
)
{
  /* ----------------------------------
     VALIDATE EXPORT ARTIFACTS
  ---------------------------------- */

  const pages =
    exportArtifacts?.pages;

  if (
    !Array.isArray(pages) ||
    pages.length === 0
  )
  {
    console.warn(
      "[saveEForm] missing export pages"
    );

    return "";
  }

  debug(
    "[saveEForm] building preview",
    pages.length
  );

  /* ----------------------------------
     CREATE ROOT SVG
  ---------------------------------- */

  const root =
    document.createElementNS(
      SVG_NS,
      "svg"
    );

  root.setAttribute(
    "xmlns",
    SVG_NS
  );

  /* ----------------------------------
     PAGE ASSEMBLY
  ---------------------------------- */

  let totalHeight = 0;

  let maxWidth = 0;

  const assembledPages = [];

  for (
    let i = 0;
    i < pages.length;
    i++
  )
  {
    const page =
      pages[i];

    if (!page?.svg)
    {
      debug(
        "[saveEForm] skipping invalid page",
        i
      );

      continue;
    }

    /* ------------------------------
       SOURCE SVG
    ------------------------------ */

    const sourceSVG =
      page.svg;

    /* ------------------------------
       PAGE DIMENSIONS
    ------------------------------ */

    const width =
      resolveSVGDimension(
        sourceSVG,
        "width"
      );

    const height =
      resolveSVGDimension(
        sourceSVG,
        "height"
      );

    maxWidth =
      Math.max(
        maxWidth,
        width
      );

    /* ------------------------------
       PAGE GROUP
    ------------------------------ */

    const group =
      document.createElementNS(
        SVG_NS,
        "g"
      );

    group.setAttribute(
      "id",
      `page-${i + 1}`
    );

    group.setAttribute(

      "transform",

      `translate(0 ${totalHeight})`
    );

    /* ------------------------------
       IMPORT CHILDREN

       IMPORTANT:
       Import ONLY child nodes.

       NEVER:
       - nested standalone SVG roots
    ------------------------------ */

    for (
      const child of
      Array.from(
        sourceSVG.childNodes
      )
    )
    {
      const imported =
        document.importNode(
          child,
          true
        );

      group.appendChild(
        imported
      );
    }

    assembledPages.push(
      group
    );

    debug(
      "[saveEForm] page assembled",
      i + 1
    );

    totalHeight +=
      height +
      PAGE_SPACING;
  }

  /* ----------------------------------
     ROOT DIMENSIONS
  ---------------------------------- */

  root.setAttribute(
    "width",
    String(maxWidth)
  );

  root.setAttribute(
    "height",
    String(totalHeight)
  );

  root.setAttribute(

    "viewBox",

    `0 0 ${maxWidth} ${totalHeight}`
  );

  debug(
    "[saveEForm] preview dimensions",
    maxWidth,
    totalHeight
  );

  /* ----------------------------------
     WHITE BACKGROUND

     IMPORTANT:
     Standalone SVG previews must NOT
     rely on viewer background color.

     Native image viewers often render
     transparent SVG backgrounds using:
     - dark themes
     - checkerboards
     - compositor backgrounds

     Therefore the preview explicitly
     paints a white document background.
  ---------------------------------- */

  const background =
    document.createElementNS(
      SVG_NS,
      "rect"
    );

  background.setAttribute(
    "x",
    "0"
  );

  background.setAttribute(
    "y",
    "0"
  );

  background.setAttribute(
    "width",
    "100%"
  );

  background.setAttribute(
    "height",
    "100%"
  );

  background.setAttribute(
    "fill",
    "white"
  );

  root.appendChild(
    background
  );

  debug(
    "[saveEForm] background inserted"
  );

  /* ----------------------------------
     APPEND PAGE GROUPS
  ---------------------------------- */

  for (const group of assembledPages)
  {
    root.appendChild(
      group
    );
  }

  /* ----------------------------------
     SERIALIZE SVG
  ---------------------------------- */

  const serializer =
    new XMLSerializer();

  const svgText =
    serializer.serializeToString(
      root
    );

  if (!svgText)
  {
    return "";
  }

  debug(
    "[saveEForm] preview serialized"
  );

  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    svgText
  );
}

/* ==================================
   SVG DIMENSIONS
================================== */

/**
 * Resolve SVG dimension.
 *
 * IMPORTANT:
 * Supports:
 * - explicit width/height
 * - fallback dimensions
 */
function resolveSVGDimension(
  svg,
  attr
)
{
  const raw =
    svg.getAttribute(attr);

  const parsed =
    parseFloat(raw);

  if (
    Number.isFinite(parsed)
  )
  {
    return parsed;
  }

  /* ----------------------------------
     VIEWBOX FALLBACK
  ---------------------------------- */

  const viewBox =
    svg
      .getAttribute(
        "viewBox"
      )
      ?.split(/\s+/)
      .map(Number);

  if (

    Array.isArray(viewBox) &&

    viewBox.length === 4
  )
  {
    return attr === "width"

      ? viewBox[2]

      : viewBox[3];
  }

  /* ----------------------------------
     SAFE FALLBACK
  ---------------------------------- */

  return attr === "width"

    ? 1000

    : 1400;
}

/* ==================================
   HEX ENCODING
================================== */

/**
 * Convert bytes into canonical
 * lowercase hexadecimal encoding.
 *
 * IMPORTANT:
 * Canonical container encoding:
 * - lowercase hexadecimal only
 */
function bytesToHex(
  bytes
)
{
  let hex = "";

  for (
    let i = 0;
    i < bytes.length;
    i++
  )
  {
    hex +=

      bytes[i]

        .toString(16)

        .padStart(2, "0");
  }

  return hex;
}
