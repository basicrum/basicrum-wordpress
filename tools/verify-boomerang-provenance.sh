#!/bin/sh
# Verify that the source commit stamped inside the bundled Boomerang build
# matches the commit documented for reviewers in THIRD-PARTY-NOTICES.txt and
# readme.txt. Check the complete version, including the Basicrum revision,
# and the documented SHA-256 against the packaged file.
set -eu

PLUGIN_DIR="plugins/basicrum"
set -- "$PLUGIN_DIR"/assets/js/boomr/boomerang-*.min.js

if [ "$#" -ne 1 ] || [ ! -f "$1" ]; then
	printf '%s\n' 'Expected exactly one bundled Boomerang build.' >&2
	exit 1
fi
BUNDLE=$1

HEADER_LINE=$(grep -m 1 'Boomerang Version:' "$BUNDLE" || true)
HEADER_VERSION=$(printf '%s\n' "$HEADER_LINE" | sed -n 's/.*Boomerang Version: \([^ ]*\) .*/\1/p')
HEADER_COMMIT=$(printf '%s\n' "$HEADER_LINE" | grep -oE '[0-9a-f]{40}' | head -n 1)

if [ -z "$HEADER_VERSION" ] || [ -z "$HEADER_COMMIT" ]; then
	printf '%s\n' 'Bundled Boomerang header does not carry a version and source commit.' >&2
	exit 1
fi

FILE_VERSION=$(basename "$BUNDLE" | sed -n 's/^boomerang-\([0-9.]*\)\.cutting-edge\.\(basicrum\.[0-9]*\)\.min\.js$/\1+\2/p')

if [ "$HEADER_VERSION" != "$FILE_VERSION" ]; then
	printf 'Bundled Boomerang version mismatch: header %s, file name %s.\n' "$HEADER_VERSION" "$FILE_VERSION" >&2
	exit 1
fi

for DOC in "$PLUGIN_DIR/THIRD-PARTY-NOTICES.txt" "$PLUGIN_DIR/readme.txt"; do
	if ! grep -Fq "Boomerang $HEADER_VERSION" "$DOC"; then
		printf 'Documented Boomerang version is stale in %s.\n' "$DOC" >&2
		exit 1
	fi
	if ! grep -q "$HEADER_COMMIT" "$DOC"; then
		printf 'Documented Boomerang source commit is stale: %s does not mention %s.\n' "$DOC" "$HEADER_COMMIT" >&2
		exit 1
	fi
done

if command -v sha256sum >/dev/null 2>&1; then
	DIGEST=$(sha256sum "$BUNDLE")
else
	DIGEST=$(shasum -a 256 "$BUNDLE")
fi

if ! grep -Fq "${DIGEST%% *}" "$PLUGIN_DIR/THIRD-PARTY-NOTICES.txt"; then
	printf '%s\n' 'Bundled Boomerang does not match the documented SHA-256.' >&2
	exit 1
fi

if [ ! -f "$PLUGIN_DIR/assets/js/boomr/LICENSE.txt" ]; then
	printf '%s\n' 'Boomerang LICENSE.txt is missing next to the bundled build.' >&2
	exit 1
fi

printf 'Boomerang provenance check passed: %s %s.\n' "$HEADER_VERSION" "$HEADER_COMMIT"
