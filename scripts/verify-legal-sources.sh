#!/usr/bin/env bash
# Optional local research check. The archive is intentionally absent from CI.
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../docs/legal-sources"
if [[ ! -d local ]]; then
    printf '%s\n' 'Local legal archive missing. See docs/legal-sources/README.md.' >&2
    exit 1
fi
sha256sum --strict --check SHA256SUMS
