#!/usr/bin/env bash
# Monta a pasta public/ servida pelo Vercel.
# Se o código vier do GitHub conectado, usa os arquivos locais; senão baixa o repositório público.
set -euo pipefail
SRC=.
if [ ! -f index.html ]; then
  REF="${REPO_REF:-main}"
  mkdir -p repo
  curl -fsSL "https://codeload.github.com/DaianeBianco/checkinlist-eletrost-tica/tar.gz/${REF}" | tar xz -C repo --strip-components=1
  SRC=repo
fi
rm -rf public && mkdir -p public
cp "$SRC/index.html" "$SRC/logo.png" "$SRC/logo-branco.png" public/
npx esbuild "$SRC/src/vendor-entry.js" --bundle --minify --format=iife --platform=browser --target=es2019 --outfile=public/vendor.js
echo "public/ pronto"
