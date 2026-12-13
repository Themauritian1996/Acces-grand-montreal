#!/usr/bin/env bash
# Publie UNIQUEMENT les fichiers du site (index.html, css, js, data) dans le dépôt
# public « vitrine » qui sert la carte via GitHub Pages.
# Le code source, les scripts et les notes restent dans le dépôt privé.
#
# Utilisation (GitHub Actions) :
#   VITRINE_DEPLOY_KEY=<clé privée SSH> bash scripts/publish-vitrine.sh
# Sans clé (essai local) : construit seulement le dossier _site.
set -euo pipefail
cd "$(dirname "$0")/.."

VITRINE_REPO="${VITRINE_REPO:-Themauritian1996/acces-grand-montreal-carte}"
SITE_DIR="_site"

rm -rf "$SITE_DIR"
mkdir -p "$SITE_DIR"
cp index.html "$SITE_DIR/"
cp -r css js "$SITE_DIR/"
mkdir -p "$SITE_DIR/data"
cp data/places.json "$SITE_DIR/data/"
# Pas de cache Python ni de fichiers de travail dans la vitrine.
find "$SITE_DIR" -name "__pycache__" -prune -exec rm -rf {} +
touch "$SITE_DIR/.nojekyll"
cat > "$SITE_DIR/README.md" <<'EOF'
# Accès Grand Montréal — carte des lieux accessibles

Site publié automatiquement : https://themauritian1996.github.io/acces-grand-montreal-carte/

Ce dépôt contient uniquement la version publiée de la carte (mise à jour chaque dimanche).
Pour proposer un lieu ou signaler une erreur, utilisez le bouton prévu dans la carte
ou ouvrez une « Issue » ici.

Données : © contributeurs OpenStreetMap (licence ODbL, https://www.openstreetmap.org/copyright)
et lieux vérifiés par l'équipe du projet.
EOF

if [ -z "${VITRINE_DEPLOY_KEY:-}" ]; then
  echo "Aucune clé VITRINE_DEPLOY_KEY : dossier $SITE_DIR construit, rien n'est publié."
  exit 0
fi

KEY_FILE="$(mktemp)"
trap 'rm -f "$KEY_FILE"' EXIT
printf '%s\n' "$VITRINE_DEPLOY_KEY" > "$KEY_FILE"
chmod 600 "$KEY_FILE"
export GIT_SSH_COMMAND="ssh -i $KEY_FILE -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new"

SRC_SHA="$(git rev-parse --short HEAD 2>/dev/null || echo inconnu)"
WORK_DIR="$(mktemp -d)"
REMOTE="git@github.com:${VITRINE_REPO}.git"

# On part de l'historique existant de la vitrine (aucun envoi forcé).
if git clone -q --depth 1 "$REMOTE" "$WORK_DIR" 2>/dev/null && git -C "$WORK_DIR" rev-parse -q --verify HEAD >/dev/null; then
  :
else
  rm -rf "$WORK_DIR" && mkdir -p "$WORK_DIR"
  git -C "$WORK_DIR" init -q -b main
  git -C "$WORK_DIR" remote add origin "$REMOTE"
fi

# Remplace le contenu publié par le nouveau site (on garde seulement .git).
find "$WORK_DIR" -mindepth 1 -maxdepth 1 ! -name ".git" -exec rm -rf {} +
cp -a "$SITE_DIR"/. "$WORK_DIR"/

cd "$WORK_DIR"
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git add -A
if git diff --cached --quiet; then
  echo "Vitrine déjà à jour, rien à publier."
  exit 0
fi
git commit -q -m "Publication automatique de la carte (source ${SRC_SHA})"
git push -q origin HEAD:main
echo "Carte publiée : https://themauritian1996.github.io/acces-grand-montreal-carte/"
