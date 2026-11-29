#!/usr/bin/env bash
# Run from any directory. Requires npm dependencies and Go, not Python.
set -euo pipefail
cd "$(dirname "$0")/.."
# dist is generated; ensure stale assets cannot enter a release.
rm -rf dist
npm run build
node --test release_make/go-notices.test.mjs
node release_make/stage.mjs
cd release_make
export CGO_ENABLED=0
export GOTOOLCHAIN=local
mkdir -p out
rm -f out/Nyugdijkalkulator-{windows,linux}-{x64,arm64}{,.exe} out/SHA256SUMS.txt out/LICENSES.txt
# Tests run on the native build machine before cross-compilation.
go test ./...
for os in windows linux; do
  for arch in amd64 arm64; do
    label=$arch
    if [[ $arch == amd64 ]]; then label=x64; fi
    filename="Nyugdijkalkulator-$os-$label"
    if [[ $os == windows ]]; then filename+=.exe; fi
    GOOS=$os GOARCH=$arch go build -trimpath -ldflags='-s -w' -o "out/$filename" .
  done
done
{
  printf 'Nyugdijkalkulator\n\n'; cat dist/LICENSE-project
  printf '\nPDF.js\n\n'; cat dist/pdf/vendor/LICENSE
  printf '\nGo\n\n'; cat dist/LICENSE-go dist/PATENTS-go
} > out/LICENSES.txt
(cd out && sha256sum Nyugdijkalkulator-* LICENSES.txt > SHA256SUMS.txt)
