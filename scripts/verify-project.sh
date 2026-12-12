#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

PY=""
if command -v python3 >/dev/null 2>&1 && python3 -c "import sys" >/dev/null 2>&1; then
  PY="python3"
elif command -v python >/dev/null 2>&1 && python -c "import sys" >/dev/null 2>&1; then
  PY="python"
else
  echo "VÉRIFICATION : Python introuvable."
  exit 1
fi

echo "VÉRIFICATION 1/4 : Syntaxe Python..."
"$PY" -m py_compile scripts/update_places.py scripts/check_integrity.py

echo "VÉRIFICATION 2/4 : Syntaxe JavaScript..."
if command -v node >/dev/null 2>&1; then
  node --check js/fallback.js
  node --check js/i18n.js
  node --check js/app.js
  for f in js/ext-*.js; do [ -f "$f" ] && node --check "$f"; done
  node -e '
    const fs = require("fs");
    const vm = require("vm");
    const ctx = { window: {}, localStorage: { getItem: () => null, setItem: () => {} } };
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync("js/fallback.js", "utf8") + "\n;this.FB=FALLBACK_PLACES;", ctx);
    vm.runInContext(fs.readFileSync("js/i18n.js", "utf8") + "\n;this.CATS=CATEGORIES;this.I18N=I18N;", ctx);
    if (!Array.isArray(ctx.FB) || ctx.FB.length < 10) { throw new Error("FALLBACK_PLACES invalide"); }
    if (!Array.isArray(ctx.CATS) || ctx.CATS.length !== 12) { throw new Error("CATEGORIES doit avoir 12 catégories"); }
    for (const lang of ["fr","en","zh","vi","ar","es","ht"]) {
      if (!ctx.I18N[lang] || !ctx.I18N[lang].cats) { throw new Error("Langue incomplète: " + lang); }
      for (const c of ctx.CATS) {
        if (!ctx.I18N[lang].cats[c.id]) { throw new Error("Traduction catégorie manquante: " + lang + "." + c.id); }
      }
    }
  '
fi

echo "VÉRIFICATION 3/4 : Contrats de données & structure..."
"$PY" scripts/check_integrity.py

if [ -d tests ] && ls tests/test_*.py >/dev/null 2>&1; then
  echo "VÉRIFICATION 4/4 : Suite de tests unitaires..."
  "$PY" -m unittest discover -s tests -p "test_*.py" -v
else
  echo "VÉRIFICATION 4/4 : Aucun test unitaire additionnel (sera ajouté à la vague 2)."
fi

echo "TOUTES LES VÉRIFICATIONS SONT VERTES."
