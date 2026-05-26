// libs/core/state/createFormState.js

/**
 * Create canonical eForm runtime state.
 *
 * IMPORTANT:
 * This state represents ONLY canonical
 * form/document data.
 *
 * UI/runtime-specific state MUST remain
 * outside this structure.
 *
 * Used by:
 * - viewer
 * - importer
 * - tests
 * - future editor/runtime layers
 *
 * IMPORTANT:
 * This file is the SINGLE SOURCE OF TRUTH
 * for canonical form state structure.
 *
 * IMPORTANT:
 * Canonical state intentionally preserves:
 * - stable object identity
 * - deterministic runtime structure
 * - predictable processing stages
 */

/* ==================================
   STATE FACTORY
================================== */

/**
 * Create empty canonical form state.
 */
export function createFormState()
{
  return {

    /* ----------------------------------
       INGESTION

       Original source object:
       - File
       - Blob
       - external provider
    ---------------------------------- */

    source: null,

    /* ----------------------------------
       CONTAINER

       Physical ZIP/container resources.
    ---------------------------------- */

    zip: null,

    files: [],

    /* ----------------------------------
       METADATA
    ---------------------------------- */

    fileName: null,

    manifest: null,

    /* ----------------------------------
       RAW RESOURCES
    ---------------------------------- */

    previewSVG: "",

    /* ----------------------------------
       CANONICAL STRUCTURES

       IMPORTANT:
       Canonical schema format:

         schema.fields[fieldId]
    ---------------------------------- */

    schema: null,

    /**
     * Canonical user-entered values.
     *
     * IMPORTANT:
     * Computed values MUST NEVER
     * be merged into state.data.
     */
    data: {},

    /**
     * Formula registry.
     */
    formulas: {},

    /**
     * Derived formula values.
     *
     * IMPORTANT:
     * Computed values are separated from:
     * - canonical user data
     */
    computed: {},

    /**
     * Compute/runtime warnings.
     */
    computeErrors: [],

    /**
     * Dependency graph/runtime metadata.
     */
    graph: null,

    /* ----------------------------------
       RENDERING
    ---------------------------------- */

    layout: [],

    resources: null,

    /* ----------------------------------
       EXPORT ARTIFACTS

       IMPORTANT:
       Canonical export ownership.

       This layer remains:
       - UI-agnostic
       - runtime-agnostic

       Future artifacts may include:
       - preview.svg
       - detached SVG pages
       - thumbnails
       - deterministic export metadata
       - embedded payload manifests
    ---------------------------------- */

    exportArtifacts: {

      previewSVG: "",

      pages: [],

      thumbnails: {},

      metadata: {}
    }
  };
}
