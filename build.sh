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
  (cd repo && npm install --no-audit --no-fund)
  NM=repo/node_modules
else
  NM=node_modules
fi
rm -rf public && mkdir -p public/lib
cp "$SRC/index.html" "$SRC/logo.png" "$SRC/logo-branco.png" "$SRC/manifest.json" \
   "$SRC/icon-192.png" "$SRC/icon-512.png" "$SRC/icon-maskable-512.png" public/

# Bibliotecas de PDF dentro do próprio app (não dependem do cdnjs, funcionam offline)
cp "$NM/jspdf/dist/jspdf.umd.min.js" public/lib/
cp "$NM/jspdf-autotable/dist/jspdf.plugin.autotable.min.js" public/lib/
cp "$NM/jszip/dist/jszip.min.js" public/lib/

npx esbuild "$SRC/src/vendor-entry.js" --bundle --minify --format=iife --platform=browser --target=es2019 --outfile=public/vendor.js

# Versão do Service Worker = impressão digital dos arquivos do app (muda sozinha a cada alteração)
VERSAO=$(cat public/index.html public/vendor.js public/manifest.json | sha1sum | cut -c1-12)
sed "s/__VERSAO__/${VERSAO}/" "$SRC/sw.js" > public/sw.js
echo "public/ pronto (versão ${VERSAO})"
