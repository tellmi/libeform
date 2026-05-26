// implementations/web_importer/utils/csv.js

/**
 * CSV escaping utilities.
 *
 * Responsibilities:
 * - normalize primitive values
 * - escape CSV-sensitive characters
 * - preserve valid CSV structure
 *
 * IMPORTANT:
 * CSV export uses semicolon separators:
 *
 *   ;
 *
 * IMPORTANT:
 * Values containing:
 * - separators
 * - quotes
 * - line breaks
 *
 * are wrapped and escaped according
 * to standard CSV rules.
 */

/**
 * Escape single CSV value.
 */
export function escapeCSV(value)
{
    /* ----------------------------------
       NORMALIZE EMPTY VALUES
    ---------------------------------- */

    if (
        value === null ||
        value === undefined
    )
    {
        return "";
    }

    const s =
        String(value);

    /* ----------------------------------
       ESCAPE SPECIAL CHARACTERS
    ---------------------------------- */

    if (
        s.includes(";") ||
        s.includes('"') ||
        s.includes("\n") ||
        s.includes("\r")
    )
    {
        return '"' +
            s.replace(/"/g, '""') +
            '"';
    }

    return s;
}
