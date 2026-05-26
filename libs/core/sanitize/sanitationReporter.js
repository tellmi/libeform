// libs/core/sanitize/sanitationReporter.js

/**
 * Canonical sanitization reporting system.
 *
 * Responsibilities:
 * - collect sanitization findings
 * - preserve deterministic ordering
 * - normalize issue structures
 * - provide importer/UI diagnostics
 *
 * IMPORTANT:
 * This module is intentionally:
 * - UI-agnostic
 * - sanitizer-agnostic
 * - runtime-agnostic
 *
 * IMPORTANT:
 * This module does NOT:
 * - sanitize content itself
 * - validate semantic correctness
 * - mutate runtime structures
 *
 * IMPORTANT:
 * Sanitization reports are:
 * - transient runtime diagnostics
 * - NOT persisted into exported forms
 * - NOT part of canonical eForm state
 *
 * IMPORTANT:
 * Sanitization reports MAY still be:
 * - exported manually by users
 * - inspected by external tooling
 * - attached to bug reports
 * - used in regression testing
 *
 * IMPORTANT:
 * This module is NOT an antivirus engine.
 *
 * The goal is deterministic structural
 * security reporting, NOT heuristic
 * malware detection.
 *
 * Findings intentionally describe:
 * - dangerous structures
 * - sanitizer actions
 * - security impact
 * - deterministic processing state
 *
 * This design allows:
 * - stable regression testing
 * - deterministic importer diagnostics
 * - future external tooling integration
 * - potential AV/security tooling inspection
 *
 * WITHOUT introducing:
 * - heuristic scoring
 * - behavioral analysis
 * - malware signatures
 * - probabilistic detection
 */

/* ==================================
   FRAGMENT LIMITS
================================== */

/**
 * Maximum stored fragment length.
 *
 * Prevents:
 * - oversized payload reporting
 * - UI memory abuse
 * - malicious report amplification
 */

 import {
  MAX_FRAGMENT_LENGTH
 }
 from "./sanitizeLimits.js";

/* ==================================
   VALID ENUMS
================================== */

/**
 * Allowed issue severities.
 *
 * IMPORTANT:
 * Severity describes:
 * - operational importance
 * - runtime impact
 * - importer seriousness
 *
 * Severity is intentionally:
 * - deterministic
 * - structural
 * - non-heuristic
 */
const VALID_SEVERITIES = new Set([

  "info",

  "warning",

  "high",

  "critical"
]);

/**
 * Allowed sanitization actions.
 */
const VALID_ACTIONS = new Set([

  "removed",

  "rewritten",

  "blocked",

  "rejected"
]);

/**
 * Allowed security impact classifications.
 *
 * IMPORTANT:
 * These classifications are intentionally:
 * - structural
 * - deterministic
 * - sanitizer-oriented
 *
 * They are NOT antivirus verdicts.
 *
 * clean:
 * - no dangerous construct detected
 *
 * suspicious:
 * - structurally unusual
 * - potentially hostile
 * - ambiguous intent
 *
 * dangerous:
 * - active or clearly dangerous construct
 * - executable or externally connected content
 */
const VALID_SECURITY_IMPACTS = new Set([

  "clean",

  "suspicious",

  "dangerous"
]);

/**
 * Allowed top-level report statuses.
 *
 * clean:
 * - no findings
 * - nothing sanitized
 *
 * sanitized:
 * - findings detected
 * - sanitizer completed successfully
 *
 * rejected:
 * - sanitizer could not safely recover
 * - import was rejected
 */
const VALID_REPORT_STATUSES = new Set([

  "clean",

  "sanitized",

  "rejected"
]);

/* ==================================
   REPORT FORMAT
================================== */

/**
 * Canonical report format version.
 *
 * IMPORTANT:
 * Allows future:
 * - importer compatibility
 * - report evolution
 * - tooling integration
 * - external inspection tooling
 */
const REPORT_VERSION = 1;

/* ==================================
   SANITIZATION REPORTER
================================== */

/**
 * Canonical sanitization reporter.
 *
 * IMPORTANT:
 * Findings preserve insertion order
 * intentionally to guarantee:
 * - deterministic diagnostics
 * - stable testing behavior
 * - reproducible sanitation reports
 */
export class SanitizationReporter
{
  constructor()
  {
    /**
     * Ordered sanitization findings.
     */
    this.issues = [];
  }

  /* ==================================
     ISSUE REPORTING
  ================================= */

  /**
   * Report sanitization finding.
   */
  report(
    issue
  )
  {
    if (
      !issue ||

      typeof issue !== "object"
    )
    {
      return;
    }

    this.issues.push(
      normalizeIssue(

        {

          id:

            `ISSUE-${String(
              this.issues.length + 1
            ).padStart(4, "0")}`,

          ...issue
        }
      )
    );
  }

  getCategorySummary()
  {
    const summary = {};

    for (const issue of this.issues)
    {
      const category =
        issue.category ||
        "unknown";

      summary[category] =
        (summary[category] || 0) + 1;
    }

    return summary;
  }

  getSeveritySummary()
  {
    const summary = {};

    for (const issue of this.issues)
    {
      const severity =
        issue.severity ||
        "warning";

      summary[severity] =
        (summary[severity] || 0) + 1;
    }

    return summary;
  }

  getFileSummary()
  {
    const summary = {};

    for (const issue of this.issues)
    {
      const file =
        issue.file ||
        "unknown";

      summary[file] =
        (summary[file] || 0) + 1;
    }

    return summary;
  }

  getTypeSummary()
  {
    const summary = {};

    for (const issue of this.issues)
    {
      const type =
        issue.type ||
        "unknown";

      summary[type] =
        (summary[type] || 0) + 1;
    }

    return summary;
  }

  getSecurityImpactSummary()
  {
    const summary = {};

    for (const issue of this.issues)
    {
      const impact =
        issue.securityImpact ||
        "suspicious";

      summary[impact] =
        (summary[impact] || 0) + 1;
    }

    return summary;
  }

  /* ==================================
     ISSUE ACCESS
  ================================= */

  /**
   * Get all findings.
   */
  getIssues()
  {
    return [...this.issues];
  }

  /**
   * Get findings for a single file.
   */
  getIssuesForFile(
    file
  )
  {
    return this.issues.filter(
      (issue) =>
        issue.file === file
    );
  }

  /**
   * Check whether file has findings.
   */
  hasIssues(
    file
  )
  {
    return this.getIssuesForFile(
      file
    ).length > 0;
  }

  /**
   * Check whether report contains
   * rejected findings.
   *
   * IMPORTANT:
   * Rejected findings indicate the
   * sanitizer could not safely
   * recover and import was aborted.
   */
hasRejectedIssues()
{
  return this.issues.some(
    (issue) =>
      issue.action ===
      "rejected"
  );
}

  /**
   * Get total finding count.
   */
  getIssueCount()
  {
    return this.issues.length;
  }

  /**
   * Get finding count for file.
   */
  getIssueCountForFile(
    file
  )
  {
    return this.getIssuesForFile(
      file
    ).length;
  }

  /* ==================================
     REPORT MANAGEMENT
  ================================= */

  /**
   * Remove all findings.
   */
  clear()
  {
    this.issues = [];
  }

  /**
   * Get canonical report status.
   *
   * IMPORTANT:
   * Reports always produce an explicit
   * deterministic status.
   *
   * This intentionally avoids:
   * - ambiguous missing reports
   * - implicit success states
   * - conditional report existence
   */
  getStatus()
  {
    if (
      this.issues.length === 0
    )
    {
      return "clean";
    }

    if (
      this.hasRejectedIssues()
    )
    {
      return "rejected";
    }

    return "sanitized";
  }

  /**
   * Get canonical report message.
   *
   * IMPORTANT:
   * Reports intentionally include
   * explicit human-readable summaries,
   * even for clean imports.
   *
   * Status determination is based on:
   * - detected findings
   * - sanitizer actions
   *
   * NOT on remediation flags.
   */
  getMessage()
  {
    const status =
      this.getStatus();

    switch (status)
    {
      case "clean":

        return (
          "No invalid elements found. " +
          "Nothing to sanitize!"
        );

      case "sanitized":

        return (
          "Dangerous or invalid structures " +
          "were removed or rewritten during import."
        );

      case "rejected":

        return (
          "Import rejected because the " +
          "sanitizer could not safely recover."
        );

      default:

        return "";
    }
  }

  /**
   * Export canonical report snapshot.
   *
   * IMPORTANT:
   * Returns immutable copy.
   *
   * IMPORTANT:
   * The report structure is intentionally:
   * - deterministic
   * - machine-readable
   * - stable
   * - future tooling friendly
   *
   * IMPORTANT:
   * Reports are runtime diagnostics only.
   *
   * Exporting a report does NOT:
   * - modify canonical eForm state
   * - persist diagnostics into forms
   * - affect roundtrip determinism
   */
  toJSON()
  {
    return {

      reportVersion:
        REPORT_VERSION,

      generatedAt:
        new Date()
          .toISOString(),

      status:
        normalizeReportStatus(
          this.getStatus()
        ),

      message:
        this.getMessage(),

      issueCount:
        this.issues.length,
        
      summary:
        {

          byCategory:
            this.getCategorySummary(),

          bySeverity:
            this.getSeveritySummary(),

          byFile:
            this.getFileSummary(),

          byType:
            this.getTypeSummary(),

          bySecurityImpact:
            this.getSecurityImpactSummary()
        },

      issues:
        this.getIssues()
    };
  }
}

/* ==================================
   ISSUE NORMALIZATION
================================== */

/**
 * Normalize sanitization issue.
 *
 * IMPORTANT:
 * Normalization guarantees:
 * - deterministic structure
 * - stable report format
 * - predictable UI rendering
 *
 * IMPORTANT:
 * Findings intentionally separate:
 * - structural validity
 * - sanitizer action
 * - security impact
 *
 * This allows:
 * - deterministic diagnostics
 * - future external inspection tooling
 * - stable conformance testing
 */
function normalizeIssue(
  issue
)
{
  return {

    /**
     * Stable report-local identifier.
     *
     * Example:
     * ISSUE-0001
     */
    id:
      normalizeId(
        issue.id
      ),

    /**
     * Optional deterministic finding code.
     */
    code:
      normalizeCode(
        issue.code
      ),

    /**
     * Sanitizer domain.
     *
     * Examples:
     * svg
     * json
     * zip
     * schema
     */
    type:
      normalizeType(
        issue.type
      ),

    /**
     * Origin file.
     */
    file:
      normalizeFile(
        issue.file
      ),

    /**
     * Finding category.
     */
    category:
      normalizeCategory(
        issue.category
      ),

    /**
     * Operational severity.
     */
    severity:
      normalizeSeverity(
        issue.severity
      ),

    /**
     * Structural security impact.
     *
     * IMPORTANT:
     * This is NOT an antivirus verdict.
     */
    securityImpact:
      normalizeSecurityImpact(
        issue.securityImpact
      ),

    /**
     * Sanitizer action performed.
     */
    action:
      normalizeAction(
        issue.action
      ),

    /**
     * Original detected fragment.
     */
    fragment:
      normalizeFragment(
        issue.fragment
      ),

    /**
     * Optional decoded representation.
     *
     * Examples:
     * - decoded data URL
     * - decoded embedded SVG
     * - decoded encoded payload
     */
    decodedFragment:
      normalizeDecodedFragment(
        issue.decodedFragment
      ),

    /**
     * Human-readable explanation.
     */
    message:
      normalizeMessage(
        issue.message
      )
  };
}

/* ==================================
   NORMALIZATION HELPERS
================================== */

/**
 * Normalize deterministic finding code.
 */
function normalizeCode(
  value
)
{
  if (
    typeof value !== "string"
  )
  {
    return "";
  }

  return value.trim();
}

/**
 * Normalize stable issue identifier.
 *
 * Examples:
 * - ISSUE-0001
 * - ISSUE-0002
 */
function normalizeId(
  value
)
{
  if (
    typeof value !== "string"
  )
  {
    return "";
  }

  return value.trim();
}

/**
 * Normalize sanitizer domain.
 *
 * Examples:
 * - svg
 * - json
 * - zip
 * - schema
 */
function normalizeType(
  value
)
{
  if (
    typeof value !== "string"
  )
  {
    return "unknown";
  }

  return value.trim() || "unknown";
}

/**
 * Normalize decoded fragment.
 *
 * IMPORTANT:
 * Decoded fragments are:
 * - optional
 * - always text
 * - always bounded
 * - never rendered as HTML
 */
function normalizeDecodedFragment(
  value
)
{
  if (
    typeof value !== "string"
  )
  {
    return "";
  }

  return value
    .slice(0, MAX_FRAGMENT_LENGTH)
    .trim();
}

/**
 * Normalize file path.
 */
function normalizeFile(
  value
)
{
  if (
    typeof value !== "string"
  )
  {
    return "unknown";
  }

  return value.trim() || "unknown";
}

/**
 * Normalize category.
 */
function normalizeCategory(
  value
)
{
  if (
    typeof value !== "string"
  )
  {
    return "unknown";
  }

  return value.trim() || "unknown";
}

/**
 * Normalize severity.
 */
function normalizeSeverity(
  value
)
{
  if (
    typeof value !== "string"
  )
  {
    return "warning";
  }

  const normalized =
    value.trim().toLowerCase();

  return VALID_SEVERITIES.has(
    normalized
  )

    ? normalized

    : "warning";
}

/**
 * Normalize security impact classification.
 */
function normalizeSecurityImpact(
  value
)
{
  if (
    typeof value !== "string"
  )
  {
    return "suspicious";
  }

  const normalized =
    value.trim().toLowerCase();

  return VALID_SECURITY_IMPACTS.has(
    normalized
  )

    ? normalized

    : "suspicious";
}

/**
 * Normalize report status.
 */
function normalizeReportStatus(
  value
)
{
  if (
    typeof value !== "string"
  )
  {
    return "clean";
  }

  const normalized =
    value.trim().toLowerCase();

  return VALID_REPORT_STATUSES.has(
    normalized
  )

    ? normalized

    : "clean";
}

/**
 * Normalize sanitization action.
 */
function normalizeAction(
  value
)
{
  if (
    typeof value !== "string"
  )
  {
    return "removed";
  }

  const normalized =
    value.trim().toLowerCase();

  return VALID_ACTIONS.has(
    normalized
  )

    ? normalized

    : "removed";
}

/**
 * Normalize reported fragment.
 *
 * IMPORTANT:
 * Fragments are:
 * - always text
 * - always bounded
 * - never rendered as HTML
 */
function normalizeFragment(
  value
)
{
  if (
    typeof value !== "string"
  )
  {
    return "";
  }

  return value
    .slice(0, MAX_FRAGMENT_LENGTH)
    .trim();
}

/**
 * Normalize issue message.
 */
function normalizeMessage(
  value
)
{
  if (
    typeof value !== "string"
  )
  {
    return "";
  }

  return value.trim();
}
