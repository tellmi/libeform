#!/bin/bash

# ==================================================
# eForm RAW Test Packer
#
# Responsibilities:
# - pack arbitrary extracted content
# - create malformed test containers
# - support security test generation
#
# IMPORTANT:
# This packer intentionally performs
# NO validation.
#
# Use only for:
# - container validation tests
# - sanitization tests
# - malformed form generation
#
# DO NOT use for production examples.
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
# PROJECT ROOT
# ==================================================

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"

cd "$ROOT_DIR"

EXAMPLES_DIR="$ROOT_DIR/examples"

echo "eForm RAW test packer"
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
# EXTRACTED DIRECTORY
# ==================================================

if [ ! -d "extracted" ]; then
  echo "Error: extracted/ directory missing."
  exit 1
fi

# ==================================================
# MINIMAL PREVIEW
#
# IMPORTANT:
# No validation.
# No page checks.
# No SVG checks.
# ==================================================

echo "Building minimal preview..."

cat > preview_tmp.svg <<'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg"/>
EOF

# ==================================================
# CREATE ZIP
#
# IMPORTANT:
# Pack everything exactly as-is.
# ==================================================

TMP_ZIP="container.zip"
OUTPUT="$FORM.eform"

rm -f "$TMP_ZIP"

echo "Creating ZIP..."

cd extracted

find . -type f | sort | zip -q "../$TMP_ZIP" -@

cd ..

debug "ZIP created"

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
# EMBED CONTAINER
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

rm -f preview_tmp.svg
rm -f "$TMP_ZIP"

# ==================================================
# DONE
# ==================================================

echo
echo "Created:"
echo "$FORM_DIR/$OUTPUT"
echo
echo "⚠ RAW TEST CONTAINER CREATED"
echo "⚠ No validation performed"