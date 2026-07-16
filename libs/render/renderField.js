// libs/render/renderField.js

/**
 * Field-level rendering runtime.
 *
 * Responsibilities:
 * - resolve runtime render context
 * - render canonical field values
 * - update SVG field visuals
 * - support detached rendering targets
 *
 * IMPORTANT:
 * Rendering architecture is split into:
 *
 * 1. runtime resolution
 * 2. pure rendering
 *
 * IMPORTANT:
 * The renderer itself must NOT:
 * - lookup global viewer state
 * - recover runtime implicitly
 * - depend on DOM globals
 * - mutate canonical form state
 *
 * This architecture enables:
 * - deterministic export rendering
 * - preview caching
 * - detached SVG rendering
 * - incremental rendering
 */

/* ==================================
   SIGNATURE RENDERER
================================== */

import {
  renderSignature
}
from "./renderSignature.js";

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
   RUNTIME RESOLUTION
================================== */

/**
 * Resolve runtime rendering context
 * for a single field.
 */
export function resolveFieldRuntime(
  viewerState,
  fieldId,
  options = {}
)
{
  const {
    targetId = "live"
  } = options;

  debug(
    "[resolveFieldRuntime]",
    fieldId,
    targetId
  );

  /* ----------------------------------
     FORM STATE
  ---------------------------------- */

  const form =
    viewerState?.form;

  if (!form)
  {
    console.warn(
      "[resolveFieldRuntime] missing form"
    );

    return null;
  }

  /* ----------------------------------
     TARGET RUNTIME
  ---------------------------------- */

  const fieldTargets =
    viewerState.ui?.fieldMap;

  const targetFieldMap =
    fieldTargets?.[targetId];

  const runtime =
    targetFieldMap?.[fieldId];

  if (!runtime)
  {
    console.warn(
      "[resolveFieldRuntime] missing runtime",
      fieldId,
      targetId
    );

    return null;
  }

  const {
    group,
    field,
    textNode,
    geometryNode
  } = runtime;

  if (!group || !field)
  {
    console.warn(
      "[resolveFieldRuntime] invalid runtime",
      fieldId
    );

    return null;
  }

  /* ----------------------------------
     SVG CONTEXT
  ---------------------------------- */

  const rootSVG =
    group.ownerSVGElement;

  const svgDocument =
    group.ownerDocument;

  /* ----------------------------------
     VALUE RESOLUTION

     IMPORTANT:
     Computed values override
     canonical user data.
  ---------------------------------- */

  const computedValue =
    form.computed?.[fieldId];

  const dataValue =
    form.data?.[fieldId];

  const value =

    computedValue !== undefined

      ? computedValue

      : dataValue;

  return {

    targetId,

    fieldId,

    form,

    runtime,

    rootSVG,

    svgDocument,

    group,

    field,

    textNode,

    value
  };
}

/* ==================================
   FIELD RENDERING
================================== */

/**
 * Render resolved field runtime.
 */
export function renderField(
  resolved
)
{
  if (!resolved)
  {
    console.warn(
      "[renderField] missing resolved runtime"
    );

    return;
  }

  const {

    fieldId,

    rootSVG,

    svgDocument,

    group,

    field,

    textNode,

    value

  } = resolved;

  debug(
    "[renderField] start",
    fieldId
  );

  /* ----------------------------------
     FIELD TYPE RENDERING
  ---------------------------------- */

  switch (field.type)
  {
    case "string":

    case "number":

    case "date":

    case "selection":
    {
      renderTextField({

        group,
        textNode,
        value,
        field,
        svgDocument
      });

      break;
    }

    case "boolean":
    {
      renderBooleanField({

        svgDocument,
        group,
        value
      });

      break;
    }

    case "signature":
    {
      renderSignatureField({

        group,
        value
      });

      break;
    }

    default:
    {
      console.warn(
        "[renderField] unsupported type",
        field.type
      );
    }
  }

  /* ----------------------------------
     OPTIONAL WIDGET RENDERING
  ---------------------------------- */

  if (
    field.ui?.widget ===
    "slider"
  )
  {
    renderSliderField({

      group,
      field,
      value
    });
  }

  /* ----------------------------------
     RADIO GROUPS
  ---------------------------------- */

  if (
    group.hasAttribute(
      "data-eform-value"
    )
  )
  {
    renderRadioField({

      svgDocument,
      rootSVG,
      fieldId,
      value
    });
  }

  debug(
    "[renderField] done",
    fieldId
  );
}

/* ==================================
   TEXT FIELD
================================== */

/**
 * Render textual field values.
 */
function renderTextField({

  group,
  textNode,
  value,
  field,
  svgDocument
})
{
  const text =

    textNode ||

    group.querySelector(
      "text"
    );

  if (!text)
  {
    return;
  }

  let display =
    value;

  /* ----------------------------------
     EMPTY VALUES
  ---------------------------------- */

  if (

    display === undefined ||

    display === null
  )
  {
    display = "";
  }

  /* ----------------------------------
     DATE DISPLAY
  ---------------------------------- */

  if (

    field?.type === "date" &&

    typeof display === "string"
  )
  {
    display =
      formatDateForDisplay(
        display
      );
  }

  /* ----------------------------------
     OBJECT SAFETY
  ---------------------------------- */

  if (
    typeof display === "object"
  )
  {
    display = "";
  }

  display =
    String(display);

  /* ----------------------------------
     MULTILINE SVG TEXT
  ---------------------------------- */

  if (
    field.ui?.multiline ===
    true
  )
  {
    renderMultilineText({

      group,
      text,
      display,
      svgDocument
    });
  }

  else
  {
    text.textContent =
      display;
  }

  /* ----------------------------------
     MAX LENGTH HELPER
  ---------------------------------- */

  const helper =
    group.querySelector(
      ".maxlength-helper"
    );

  const maxLength =
    field?.maxLength;

  if (

    helper &&

    typeof maxLength ===
      "number"
  )
  {
    helper.textContent =
      `${display.length}/${maxLength}`;
  }

  else if (helper)
  {
    helper.textContent = "";
  }
}

/* ==================================
   MULTILINE SVG TEXT
================================== */

/**
 * Render wrapped multiline SVG text.
 *
 * IMPORTANT:
 * Rendering intentionally uses
 * deterministic approximation instead
 * of browser-dependent text metrics.
 */
function renderMultilineText({

  group,
  text,
  display,
  svgDocument
})
{
  /* ----------------------------------
     RESET EXISTING TSPANS
  ---------------------------------- */

  while (text.firstChild)
  {
    text.removeChild(
      text.firstChild
    );
  }

  const rect =
    group.querySelector(
      "rect"
    );

  if (!rect)
  {
    text.textContent =
      display;

    return;
  }

  /* ----------------------------------
     GEOMETRY
  ---------------------------------- */

  const x =
    Number(
      text.getAttribute("x")
    ) || 0;

  const y =
    Number(
      text.getAttribute("y")
    ) || 0;

  const width =
    Number(
      rect.getAttribute("width")
    ) || 100;

  const height =
    Number(
      rect.getAttribute("height")
    ) || 40;

  const fontSize =
    parseFloat(
      text.getAttribute(
        "font-size"
      ) || "7"
    );

  /* ----------------------------------
     COMPACT LINE HEIGHT
  ---------------------------------- */

  const lineHeight =
    fontSize * 0.8;

  const maxLines =
    Math.max(
      1,
      Math.floor(
        height / lineHeight
      )
    );

  /* ----------------------------------
     DETERMINISTIC WRAPPING
  ---------------------------------- */

  const approxCharsPerLine =
    Math.max(
      8,
      Math.floor(
        width /
        (fontSize * 0.62)
      )
    );

  const words =
    display.split(/\s+/);

  const lines = [];

  let current = "";

  for (const word of words)
  {
    const candidate =

      current

        ? `${current} ${word}`

        : word;

    if (
      candidate.length >
      approxCharsPerLine
    )
    {
      if (current)
      {
        lines.push(current);
      }

      current = word;
    }

    else
    {
      current = candidate;
    }
  }

  if (current)
  {
    lines.push(current);
  }

  /* ----------------------------------
     CLIP TO AVAILABLE HEIGHT
  ---------------------------------- */

  if (lines.length > maxLines)
  {
    lines.length =
      maxLines;

    let last =
      lines[maxLines - 1];

    if (last.length > 3)
    {
      last =
        last.slice(0, -3) +
        "...";
    }

    else
    {
      last += "...";
    }

    lines[maxLines - 1] =
      last;
  }

  /* ----------------------------------
     RENDER TSPANS
  ---------------------------------- */

  lines.forEach(
    (line, index) =>
    {
      const tspan =
        svgDocument.createElementNS(
          "http://www.w3.org/2000/svg",
          "tspan"
        );

      tspan.setAttribute(
        "x",
        x
      );

      tspan.setAttribute(
        "y",
        y + index * lineHeight
      );

      tspan.textContent =
        line;

      text.appendChild(
        tspan
      );
    }
  );
}

/* ==================================
   BOOLEAN FIELD
================================== */

/**
 * Render boolean checkmark field.
 */
function renderBooleanField({

  svgDocument,
  group,
  value
})
{
  let mark =
    group.querySelector(
      ".eform-checkmark"
    );

  if (!mark)
  {
    mark =
      createCheckmark(

        svgDocument,

        group
      );
  }

  mark.setAttribute(

    "visibility",

    value
      ? "visible"
      : "hidden"
  );
}

/**
 * Create SVG checkmark node.
 */
function createCheckmark(
  svgDocument,
  group
)
{
  const svgNS =
    "http://www.w3.org/2000/svg";

  const rect =
    group.querySelector(
      "rect"
    );

  const x =
    Number(
      rect?.getAttribute("x")
    ) || 0;

  const y =
    Number(
      rect?.getAttribute("y")
    ) || 0;

  const w =
    Number(
      rect?.getAttribute("width")
    ) || 20;

  const h =
    Number(
      rect?.getAttribute("height")
    ) || 20;

  const path =
    svgDocument.createElementNS(
      svgNS,
      "path"
    );

  path.setAttribute(
    "class",
    "eform-checkmark"
  );

  path.setAttribute(
    "d",
    `
      M ${x + w * 0.2}
        ${y + h * 0.55}

      L ${x + w * 0.42}
        ${y + h * 0.78}

      L ${x + w * 0.82}
        ${y + h * 0.22}
    `
  );

  path.setAttribute(
    "fill",
    "none"
  );

  path.setAttribute(
    "stroke",
    "black"
  );

  path.setAttribute(
    "stroke-width",
    "2"
  );

  path.setAttribute(
    "stroke-linecap",
    "round"
  );

  path.setAttribute(
    "stroke-linejoin",
    "round"
  );

  group.appendChild(path);

  return path;
}

/* ==================================
   RADIO FIELD
================================== */

/**
 * Render radio group selection.
 */
function renderRadioField({

  svgDocument,
  rootSVG,
  fieldId,
  value
})
{
  if (!rootSVG)
  {
    return;
  }

  const nodes =
    rootSVG.querySelectorAll(
      `[data-eform-field="${fieldId}"][data-eform-value]`
    );

  nodes.forEach((node) =>
  {
    let selected =
      node.querySelector(
        ".eform-radio-selected"
      );

    if (!selected)
    {
      selected =
        createRadioDot(

          svgDocument,

          node
        );
    }

    const optionValue =
      node.getAttribute(
        "data-eform-value"
      );

    selected.setAttribute(

      "visibility",

      optionValue == value
        ? "visible"
        : "hidden"
    );
  });
}

/**
 * Create radio selection indicator.
 */
function createRadioDot(
  svgDocument,
  group
)
{
  const svgNS =
    "http://www.w3.org/2000/svg";

  const circle =
    group.querySelector(
      "circle"
    );

  const cx =
    Number(
      circle?.getAttribute("cx")
    ) || 0;

  const cy =
    Number(
      circle?.getAttribute("cy")
    ) || 0;

  const r =
    Number(
      circle?.getAttribute("r")
    ) || 10;

  const dot =
    svgDocument.createElementNS(
      svgNS,
      "circle"
    );

  dot.setAttribute(
    "class",
    "eform-radio-selected"
  );

  dot.setAttribute(
    "cx",
    cx
  );

  dot.setAttribute(
    "cy",
    cy
  );

  dot.setAttribute(
    "r",
    r * 0.45
  );

  dot.setAttribute(
    "fill",
    "black"
  );

  group.appendChild(dot);

  return dot;
}

/* ==================================
   SLIDER FIELD
================================== */

/**
 * Render slider widget position.
 */
function renderSliderField({

  group,
  field,
  value
})
{
  const thumb =
    group.querySelector(
      ".slider-thumb"
    );

  if (!thumb)
  {
    return;
  }

  const min =
    field.min ?? 0;

  const max =
    field.max ?? 100;

  const rect =
    group.querySelector(
      "rect,line"
    );

  if (!rect)
  {
    return;
  }

  const x =
    Number(
      rect.getAttribute("x") ||
      rect.getAttribute("x1")
    );

  const width =
    Number(
      rect.getAttribute("width")
    ) ||

    (
      Number(
        rect.getAttribute("x2")
      ) - x
    );

  const numeric =
    Number(value);

  if (Number.isNaN(numeric))
  {
    return;
  }

  const ratio =
    (numeric - min) /
    (max - min);

  const cx =
    x + ratio * width;

  thumb.setAttribute(
    "cx",
    cx
  );

  const text =
    group.querySelector(
      "text"
    );

  if (text)
  {
    text.textContent =
      numeric;
  }
}

/* ==================================
   SIGNATURE FIELD
================================== */

/**
 * Render signature SVG field.
 */
function renderSignatureField({

  group,
  value
})
{
  if (

    !value ||

    !value.value
  )
  {
    clearSignature(group);

    return;
  }

  const current =
    group.dataset.signatureValue;

  const existingSignature =
    group.querySelector(
      ".signature"
    );

  /* ----------------------------------
     PREVENT REDUNDANT RE-RENDER
  ---------------------------------- */

  if (

    current === value.value &&

    existingSignature
  )
  {
    return;
  }

  clearSignature(group);

  group.dataset.signatureValue =
    value.value;

  renderSignature(
    group,
    value.value
  );
}

/* ==================================
   SIGNATURE CLEANUP
================================== */

/**
 * Remove rendered signature nodes.
 */
function clearSignature(
  group
)
{
  group
    .querySelectorAll(
      ".signature"
    )
    .forEach((node) =>
    {
      node.remove();
    });

  delete group.dataset.signatureValue;
}

/* ==================================
   DATE DISPLAY
================================== */

/**
 * Convert ISO date into display format.
 *
 * Example:
 *   2026-05-18
 *   → 18.05.2026
 */
function formatDateForDisplay(
  value
)
{
  const match =
    value.match(
      /^(\d{4})-(\d{2})-(\d{2})$/
    );

  if (!match)
  {
    return value;
  }

  return `${match[3]}.${match[2]}.${match[1]}`;
}
