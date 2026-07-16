```bash
#!/bin/bash

# ==================================================
# eForm Packer
#
# Responsibilities:
# - validate extracted eForm structure
# - generate canonical preview.svg
# - create deterministic ZIP container
# - HEX embed ZIP into SVG
# - validate final container integrity
#
# Result:
#   <form>.eform
#
# IMPORTANT:
# - preview.svg is generated automatically
# - packaging is deterministic
# - container remains self-contained
# - generated output follows v1.0 architecture
# ==================================================

set -e

# ==================================================
# DEBUG CONFIGURATION
# ==================================================

EFORM_DEBUG=true

debug()
{
  if [ "$EFORM_DEBUG" = true ]; then
    echo "[DEBUG] $@"
  fi
}

# ==================================================
# ZIP CONFIGURATION
# ==================================================

ALLOW_COMPRESSION=false

if [ "$ALLOW_COMPRESSION" = true ]; then
  ZIP_ARGS="-X -q"
else
  ZIP_ARGS="-X -q -0"
fi

# ==================================================
# PROJECT ROOT
# ==================================================

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"

cd "$ROOT_DIR"

EXAMPLES_DIR="$ROOT_DIR/examples"

echo "eForm packer"
echo

echo "Available forms:"
ls -1 "$EXAMPLES_DIR"
echo

read -p "Enter form name: " FORM

FORM_DIR="$EXAMPLES_DIR/$FORM"

if [ ! -d "$FORM_DIR" ]; then
  echo "Error: form not found."
  exit 1
fi

cd "$FORM_DIR"

debug "Using form directory: $FORM_DIR"

# ==================================================
# VALIDATE EXTRACTED STRUCTURE
# ==================================================

if [ ! -d "extracted" ]; then
  echo "Error: extracted/ directory missing."
  exit 1
fi

cd extracted

EXPECTED_MIMETYPE="application/eform+zip"

if [ ! -f "mimetype" ]; then

  echo -n "$EXPECTED_MIMETYPE" > mimetype

  debug "Created missing mimetype file"

fi

ACTUAL_MIMETYPE=$(cat mimetype)

if [ "$ACTUAL_MIMETYPE" != "$EXPECTED_MIMETYPE" ]; then

  echo "Error: invalid mimetype."

  exit 1

fi

REQUIRED_FILES=(
  "manifest.json"
  "schema.json"
  "data.json"
)

for f in "${REQUIRED_FILES[@]}"; do

  if [ ! -f "$f" ]; then
    echo "Error: missing required file: $f"
    exit 1
  fi

done

if [ ! -d "layout" ]; then
  echo "Error: layout/ directory missing."
  exit 1
fi

if [ ! -f "layout/page1.svg" ]; then

  echo "Error: missing layout/page1.svg"

  exit 1

fi

find layout -type f | while read -r PAGE; do

  BASENAME=$(basename "$PAGE")

  if ! echo "$BASENAME" \
      | grep -Eq '^page[1-9][0-9]*\.svg$'
  then

    echo "Error: invalid page filename: $BASENAME"

    exit 1

  fi

done

if [ -d "formulas" ]; then

  if [ ! -f "formulas/formulas.json" ]; then

    echo "Error: formulas/ exists but formulas.json is missing."

    exit 1

  fi

fi

debug "Required container structure validated"

# ==================================================
# BUILD PREVIEW SVG
#
# Result:
# - combines all layout pages vertically
# - preserves canonical SVG content
# - extracts first style block
# ==================================================

echo "Building preview SVG..."

PREVIEW_TMP="../preview_tmp.svg"
CONTENT_TMP="../preview_content.tmp"
STYLE_TMP="../preview_style.tmp"

> "$PREVIEW_TMP"
> "$CONTENT_TMP"
> "$STYLE_TMP"

PAGE_Y=0
PAGE_WIDTH=0
STYLE_CAPTURED=false

for PAGE in $(find layout -name "*.svg" | sort); do

  echo "Processing $PAGE"

  # ----------------------------------------------
  # Extract canonical viewBox
  # ----------------------------------------------

  VB_LINE=$(grep -i 'viewBox=' "$PAGE" | head -n1)

  if [ -z "$VB_LINE" ]; then
    echo "Error: missing viewBox in $PAGE"
    exit 1
  fi

  NUMS=($(echo "$VB_LINE" | grep -o '[0-9]\+'))

  if [ "${#NUMS[@]}" -ne 4 ]; then
    echo "Error: invalid viewBox in $PAGE"
    echo "Line: $VB_LINE"
    exit 1
  fi

  VB_W=${NUMS[2]}
  VB_H=${NUMS[3]}

  debug "viewBox: width=$VB_W height=$VB_H"

  # ----------------------------------------------
  # Track maximum document width
  # ----------------------------------------------

  if [ "$VB_W" -gt "$PAGE_WIDTH" ]; then
    PAGE_WIDTH=$VB_W
  fi

  # ----------------------------------------------
  # Extract first style block only
  #
  # IMPORTANT:
  # preview.svg uses a single canonical style
  # block shared across all pages.
  # ----------------------------------------------

  if [ "$STYLE_CAPTURED" = false ]; then

    STYLE=$(awk '
      /<style>/,/<\/style>/ {
        print
      }
    ' "$PAGE")

    if [ -n "$STYLE" ]; then

      echo "$STYLE" >> "$STYLE_TMP"

      STYLE_CAPTURED=true

      debug "Captured canonical style block"
    fi
  fi

  # ----------------------------------------------
  # Extract inner SVG content
  #
  # Removes:
  # - XML declaration
  # - outer <svg> wrapper
  # - style blocks
  # ----------------------------------------------

  CONTENT=$(awk '
    BEGIN {
      inside=0
      skip_svg=0
      skip_style=0
    }

    /<svg/ {
      inside=1
      skip_svg=1
    }

    skip_svg {
      if (/>/) {
        skip_svg=0
      }
      next
    }

    /<style>/ {
      skip_style=1
      next
    }

    /<\/style>/ {
      skip_style=0
      next
    }

    skip_style {
      next
    }

    /<\/svg>/ {
      inside=0
      next
    }

    inside {
      print
    }
  ' "$PAGE")

  # ----------------------------------------------
  # Append translated page content
  # ----------------------------------------------

  echo "<g transform=\"translate(0,$PAGE_Y)\">" >> "$CONTENT_TMP"
  echo "$CONTENT" >> "$CONTENT_TMP"
  echo "</g>" >> "$CONTENT_TMP"

  PAGE_Y=$((PAGE_Y + VB_H))

done

# ==================================================
# FINALIZE PREVIEW SVG
# ==================================================

TOTAL_HEIGHT=$PAGE_Y

debug "Final preview size: ${PAGE_WIDTH}x${TOTAL_HEIGHT}"

echo '<?xml version="1.0" encoding="UTF-8"?>' >> "$PREVIEW_TMP"

echo "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 $PAGE_WIDTH $TOTAL_HEIGHT\" width=\"$PAGE_WIDTH\" height=\"$TOTAL_HEIGHT\">" >> "$PREVIEW_TMP"

# ----------------------------------------------
# Inject canonical style block
# ----------------------------------------------

if [ -s "$STYLE_TMP" ]; then
  cat "$STYLE_TMP" >> "$PREVIEW_TMP"
fi

# ----------------------------------------------
# Inject combined page content
# ----------------------------------------------

cat "$CONTENT_TMP" >> "$PREVIEW_TMP"

echo "</svg>" >> "$PREVIEW_TMP"

rm "$CONTENT_TMP"
rm "$STYLE_TMP"

cd ..

# ==================================================
# CREATE DETERMINISTIC ZIP
#
# IMPORTANT:
# - stable file ordering
# - metadata stripping (-X)
# - no compression (-0)
# ==================================================

TMP_ZIP="container.zip"
OUTPUT="$FORM.eform"

rm -f "$TMP_ZIP"

echo "Creating ZIP..."

cd extracted

zip $ZIP_ARGS "../$TMP_ZIP" mimetype

find . -type f ! -name "mimetype" \
| sort \
| zip $ZIP_ARGS "../$TMP_ZIP" -@

cd ..

debug "Deterministic ZIP created"

# ==================================================
# HEX ENCODE ZIP
# ==================================================

echo "Encoding ZIP..."

HEX_ZIP=$(xxd -p "$TMP_ZIP" | tr -d '\n')

if [ -z "$HEX_ZIP" ]; then
  echo "Error: HEX encoding failed."
  exit 1
fi

debug "HEX payload size: ${#HEX_ZIP}"

# ==================================================
# EMBED CONTAINER INTO SVG
#
# IMPORTANT:
# - preview remains valid SVG
# - ZIP payload becomes embedded metadata
# ==================================================

echo "Embedding container..."

START="<!-- eform-container:start -->"
END="<!-- eform-container:end -->"

(
  sed '$d' preview_tmp.svg

  echo ""
  echo "$START"
  echo "$HEX_ZIP"
  echo "$END"

  echo "</svg>"
) > "$OUTPUT"

rm preview_tmp.svg

# ==================================================
# VALIDATE EMBEDDED CONTAINER
#
# Ensures:
# - HEX decoding succeeds
# - ZIP structure remains valid
# ==================================================

echo "Validating container..."

TMP_TEST="test.zip"

echo "$HEX_ZIP" | xxd -r -p > "$TMP_TEST" 2>/dev/null || {
  echo "Error: HEX decode failed."
  exit 1
}

if ! unzip -t "$TMP_TEST" >/dev/null 2>&1; then

  echo "Error: ZIP integrity check failed."

  rm -f "$TMP_TEST"

  exit 1
fi

rm -f "$TMP_TEST"
rm -f "$TMP_ZIP"

debug "Integrity validation successful"

# ==================================================
# DONE
# ==================================================

echo
echo "Created:"
echo "$FORM_DIR/$OUTPUT"
echo
echo "✅ eForm created (preview auto-generated, deterministic, spec-aligned)"
```
