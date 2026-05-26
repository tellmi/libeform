// implementations/web_viewer/export/saveViewer.js

/**
 * Viewer export/save orchestration.
 *
 * Responsibilities:
 * - prepare detached export render
 * - generate export artifacts
 * - invoke canonical save pipeline
 * - trigger browser download/save
 * - optionally export roundtrip JSON
 *
 * IMPORTANT:
 * Saving operates on canonical runtime state.
 *
 * IMPORTANT:
 * Export rendering is detached from the
 * live viewer DOM to guarantee:
 * - deterministic export rendering
 * - stable preview generation
 * - side-effect isolation
 *
 * IMPORTANT:
 * Computed values are intentionally NOT
 * persisted into canonical form.data.
 */

import {
  saveEForm
}
from "../../../libs/core/save/save.eform.js";

import {
  renderDocument
}
from "../../../libs/render/renderDocument.js";

import {
  downloadBlob
}
from "./download.js";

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
 * Conditional debug group start.
 */
function debugGroup(...args)
{
  if (window.EFORM_DEBUG)
  {
    console.group(...args);
  }
}

/**
 * Conditional debug group end.
 */
function debugGroupEnd()
{
  if (window.EFORM_DEBUG)
  {
    console.groupEnd();
  }
}

/* ==================================
   SAVE VIEWER
================================== */

/**
 * Save canonical eForm document.
 *
 * Options:
 * - exportRoundtrip:
 *     additionally export JSON persistence
 *     snapshot for validation/debugging
 */
export async function saveViewer(
  viewerState,
  options = {}
)
{
  debugGroup(
    "[saveViewer]"
  );

  /* ----------------------------------
     VALIDATE VIEWER STATE
  ---------------------------------- */

  if (!viewerState?.form)
  {
    throw new Error(
      "Missing form state"
    );
  }

  const {
    exportRoundtrip = false
  } = options;

  const form =
    viewerState.form;

  /* ----------------------------------
     PREPARE EXPORT TARGET

     Detached rendering target used for:
     - export rendering
     - preview generation
     - export artifacts
  ---------------------------------- */

  prepareExportTarget(
    viewerState
  );

  /* ----------------------------------
     DETACHED EXPORT RENDER
  ---------------------------------- */

  const exportContainer =
    document.createElement(
      "div"
    );

  const rendered =
    await renderDocument(
      viewerState,
      {

        targetId:
          "export",

        allPages: true,

        targetContainer:
          exportContainer
      }
    );

  /* ----------------------------------
     EXPORT ARTIFACTS
  ---------------------------------- */

  const exportArtifacts =
    form.exportArtifacts || {

      previewSVG: "",

      pages: [],

      thumbnails: {},

      metadata: {}
    };

  exportArtifacts.pages =
    rendered?.pages || [];

  exportArtifacts.metadata = {

    generatedAt:
      new Date().toISOString(),

    pageCount:
      rendered?.pages?.length || 0
  };

  form.exportArtifacts =
    exportArtifacts;

  /* ----------------------------------
     DEBUG CANONICAL DATA
  ---------------------------------- */

  debug(
    "[saveViewer] canonical form.data",
    structuredClone(
      form.data || {}
    )
  );

  /* ----------------------------------
     GENERATE CANONICAL CONTAINER
  ---------------------------------- */

  const blob =
    await saveEForm(
      form,
      {
        exportArtifacts
      }
    );

  /* ----------------------------------
     DEFAULT FILE NAME
  ---------------------------------- */

  const defaultName =
    form.fileName ||
    (
      form.manifest?.title ||
      "document"
    ) + ".eform";

  let filename =
    defaultName;

  /* ----------------------------------
     NATIVE SAVE PICKER

     Supported:
     - Chrome
     - Edge
     - Brave

     Firefox currently lacks support.
  ---------------------------------- */

  if (
    "showSaveFilePicker" in
    window
  )
  {
    try
    {
      const handle =
        await window.showSaveFilePicker({

          suggestedName:
            defaultName,

          types: [
            {

              description:
                "eForm Document",

              accept: {
                "application/octet-stream": [
                  ".eform"
                ]
              }
            }
          ]
        });

      filename =
        handle.name ||
        defaultName;

      const writable =
        await handle.createWritable();

      await writable.write(
        blob
      );

      await writable.close();

      debug(
        "[saveViewer] saved via native picker"
      );

      /* ------------------------------
         OPTIONAL ROUNDTRIP EXPORT
      ------------------------------ */

      if (exportRoundtrip)
      {
        const jsonName =
          filename.replace(
            /\.eform$/i,
            ".json"
          );

        const debugBlob =
          new Blob(
            [
              JSON.stringify(
                form.data || {},
                null,
                2
              )
            ],
            {
              type:
                "application/json"
            }
          );

        downloadBlob(
          debugBlob,
          jsonName
        );
      }

      debugGroupEnd();

      return;
    }

    catch (err)
    {
      /* ------------------------------
         USER CANCELLED
      ------------------------------ */

      if (
        err?.name ===
        "AbortError"
      )
      {
        debug(
          "[saveViewer] user cancelled"
        );

        debugGroupEnd();

        return;
      }

      /* ------------------------------
         FALLBACK TO DOWNLOAD
      ------------------------------ */

      console.warn(
        "[saveViewer] native picker failed",
        err
      );
    }
  }

  /* ----------------------------------
     FALLBACK DOWNLOAD

     Used by browsers lacking:
     File System Access API
  ---------------------------------- */

  filename =
    prompt(
      "Save eForm as:",
      defaultName
    );

  if (!filename)
  {
    debug(
      "[saveViewer] save cancelled"
    );

    debugGroupEnd();

    return;
  }

  /* ----------------------------------
     ENSURE FILE EXTENSION
  ---------------------------------- */

  if (
    !filename.endsWith(
      ".eform"
    )
  )
  {
    filename += ".eform";
  }

  /* ----------------------------------
     TRIGGER DOWNLOAD
  ---------------------------------- */

  downloadBlob(
    blob,
    filename
  );

  debug(
    "[saveViewer] saved via fallback download"
  );

  /* ----------------------------------
     OPTIONAL ROUNDTRIP EXPORT
  ---------------------------------- */

  if (exportRoundtrip)
  {
    const jsonName =
      filename.replace(
        /\.eform$/i,
        ".json"
      );

    const debugBlob =
      new Blob(
        [
          JSON.stringify(
            form.data || {},
            null,
            2
          )
        ],
        {
          type:
            "application/json"
        }
      );

    downloadBlob(
      debugBlob,
      jsonName
    );
  }

  debugGroupEnd();
}

/* ==================================
   EXPORT TARGET PREPARATION
================================== */

/**
 * Prepare detached export render target.
 *
 * IMPORTANT:
 * Detached rendering prevents export
 * operations from mutating the live viewer.
 */
function prepareExportTarget(
  viewerState
)
{
  if (!viewerState.ui)
  {
    viewerState.ui = {};
  }

  if (!viewerState.ui.renderTargets)
  {
    viewerState.ui.renderTargets = {};
  }

  viewerState.ui.renderTargets.export = {

    id: "export",

    interactive: false,

    detached: true
  };
}
