# AccèsGrandMTL — Carte des lieux accessibles du Grand Montréal

**AccèsGrandMTL** est une carte interactive gratuite et multilingue qui recense les lieux accessibles aux personnes à mobilité réduite dans tout le **Grand Montréal** :
- **Montréal** (Île de Montréal et Ouest-de-l'Île)
- **Rive-Sud** (Longueuil, Brossard, Boucherville, Châteauguay, Saint-Jean-sur-Richelieu, Valleyfield, etc.)
- **Laval & Rive-Nord** (Laval, Terrebonne, Repentigny, Blainville, Saint-Eustache, Saint-Jérôme, etc.)
- **Vaudreuil-Soulanges** (Vaudreuil-Dorion, L'Île-Perrot, Pincourt, Saint-Lazare, Hudson, Rigaud, etc.)

L'interface est disponible en **7 langues** : français, anglais, chinois, vietnamien, arabe (avec affichage de droite à gauche), espagnol et créole haïtien. Elle inclut également des thèmes clair, sombre et contraste élevé, la recherche par ville et par niveau d'accessibilité, ainsi que l'impression de fiches pour les patients.

---

## Nombre de lieux inclus

La base actuelle (`data/places.json`) compte **2 744 lieux accessibles** répartis sur les **4 régions** et **12 catégories** :

- **283 lieux vérifiés** (base clinique et communautaire `data/curated_places.json`, également embarquée hors-ligne dans `js/fallback.js`)
- **2 461 lieux issus d'OpenStreetMap** (`2 226` en accès complet et `518` en accès partiel)

| Région | Nombre de lieux |
| --- | ---: |
| Montréal | 2 168 |
| Rive-Sud | 306 |
| Laval & Rive-Nord | 217 |
| Vaudreuil-Soulanges | 53 |
| **Total** | **2 744** |

### Mise à jour automatique chaque dimanche

La carte se met à jour **toute seule chaque dimanche** grâce à **GitHub Actions** (`.github/workflows/update-places.yml`) :
1. Le script `scripts/update_places.py` interroge OpenStreetMap sur les 10 secteurs du Grand Montréal.
2. Il fusionne les nouveaux lieux trouvés avec la base vérifiée (`data/curated_places.json`) et vos ajouts manuels (`data/custom_places.csv`).
3. Il enregistre automatiquement la nouvelle version de `data/places.json` sur le dépôt.

Vous pouvez aussi déclencher une mise à jour à tout moment depuis l'onglet **Actions** de GitHub (bouton **Run workflow**).

---

## Comment ajouter un lieu soi-même

Deux façons simples, sans savoir programmer :

1. **Depuis la carte (bouton « Suggérer »)** :
   - Cliquez sur le bouton **Suggérer un lieu** en haut de la carte.
   - Remplissez le formulaire (vous pouvez cliquer directement sur la carte pour choisir la position exacte).
   - Le lieu apparaît immédiatement dans votre navigateur et vous pouvez exporter la fiche pour l'équipe.

2. **Dans le fichier `data/custom_places.csv`** :
   - Ouvrez `data/custom_places.csv` sur GitHub et cliquez sur l'icône crayon (**Edit**).
   - Ajoutez une ligne en suivant l'exemple déjà présent (nom, catégorie, région, ville, adresse, coordonnées, téléphone, site web, caractéristiques).
   - Enregistrez (**Commit changes**) : le lieu sera automatiquement intégré lors de la prochaine mise à jour (ou immédiatement en relançant le workflow).

---

## Activer l'hébergement gratuit sur GitHub Pages (en 2 clics)

Votre site fonctionne sans serveur payant grâce à **GitHub Pages** :

1. Ouvrez votre dépôt sur GitHub, puis cliquez sur **Settings** (Paramètres) → **Pages** dans le menu de gauche.
2. Sous **Build and deployment → Branch**, sélectionnez **`main`** et le dossier **`/ (root)`**, puis cliquez sur **Save**.

En moins de deux minutes, la carte sera en ligne à l'adresse `https://<votre-identifiant>.github.io/<nom-du-depot>/`.
