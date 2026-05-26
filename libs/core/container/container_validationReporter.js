// libs/core/container/container_validationReporter.js

/**
 * Container validation reporter.
 *
 * Responsibilities:
 * - collect container validation issues
 * - assign stable issue ids
 * - provide deterministic reporting
 *
 * IMPORTANT:
 * This reporter is used for:
 * - ZIP integrity validation
 * - container structure validation
 * - required resource validation
 *
 * This reporter must NOT be used for:
 * - sanitization findings
 * - form integrity findings
 */

/* ==================================
   CONTAINER VALIDATION REPORTER
================================== */

export class ContainerValidationReporter
{
  constructor()
  {
    this.clear();
  }

  /* ----------------------------------
     RESET
  ---------------------------------- */

  clear()
  {
    this._issues = [];

    this._counter = 0;
  }

  /* ----------------------------------
     ISSUE COUNT
  ---------------------------------- */

  get issueCount()
  {
    return this._issues.length;
  }

  /* ----------------------------------
     HAS ISSUES
  ---------------------------------- */

  hasIssues()
  {
    return this.issueCount > 0;
  }

  /* ----------------------------------
     ADD ISSUE
  ---------------------------------- */

  addIssue(
    {
      category = "unknown",

      severity = "critical",

      file = "",

      fragment = "",

      message = ""
    } = {}
  )
  {
    this._counter++;

    const id =

      "ISSUE-" +

      String(
        this._counter
      ).padStart(
        4,
        "0"
      );

    this._issues.push({

      id,

      category,

      severity,

      file,

      fragment,

      message
    });
  }

  /* ----------------------------------
     EXPORT JSON
  ---------------------------------- */

  toJSON()
  {
    return {

      reportVersion: 1,

      status:

        this.issueCount > 0

          ? "rejected"

          : "clean",

      issueCount:
        this.issueCount,

      issues:
        structuredClone(
          this._issues
        )
    };
  }
}
