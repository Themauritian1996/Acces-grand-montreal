# Contrats Partagés — AccèsGrandMTL (`Map Adaptée`)

Ce document définit les contrats stricts entre tous les agents travaillant en parallèle. Aucun agent ne doit casser ces interfaces ni modifier un fichier hors de son périmètre.

## 1. Répartition des fichiers par tâche (zéro chevauchement)

- **Tâche 1 (`collecte-osm`)** : `scripts/update_places.py`, `.github/workflows/update-places.yml`
- **Tâche 2 (`lieux-verifies`)** : `data/curated_places.json`, `data/custom_places.csv`
- **Tâche 3 (`design-et-langues`)** : `css/styles.css`, `js/i18n.js`
- **Tâche 4 (`logique-carte-ux`)** : `index.html`, `js/app.js`
- **Tâche 5 (`generation-base`)** : `data/places.json`, `js/fallback.js`, `tests/test_data_and_app.py`, `README.md`

---

## 2. Schéma de données d'un lieu (`Place`)

Applicable à chaque entrée de `data/curated_places.json` (tableau JSON de `Place`) et à `data/places.json` (`{ updated_at, total_count, sources, by_region, by_access_level, places: Place[] }`).

```json
{
  "id": "cur-chum",
  "name": "CHUM – Centre hospitalier de l'Université de Montréal",
  "category": "soins",
  "region": "montreal",
  "city": "Montréal",
  "borough": "Ville-Marie",
  "address": "1000, rue Saint-Denis, Montréal, QC H2X 0C1",
  "lat": 45.5112,
  "lng": -73.5576,
  "phone": "514-890-8000",
  "website": "https://www.chumontreal.qc.ca",
  "hours": "24/7",
  "access_level": "full",
  "features": ["step_free", "ramp", "auto_door", "toilet", "parking", "elevator", "wide_aisles", "hoist_lift", "sensory_tactile"],
  "desc_fr": "Description claire en français...",
  "desc_en": "Clear description in English...",
  "source": "curated",
  "verified": true
}
```

### Valeurs autorisées

- **`category`** (12 identifiants canoniques) :
  - `soins` : Soins, hôpitaux, CLSC, réadaptation, cliniques, dentistes, optométristes, laboratoires
  - `pharmacie` : Pharmacies, orthèses/prothèses, aides à la mobilité, audioprothésistes
  - `avd` : Épiceries, supermarchés, marchés publics, boulangeries, centres commerciaux, commerces du quotidien
  - `services` : Organismes communautaires, services publics/municipaux, banques, bureaux de poste, coiffure/services
  - `resto` : Restaurants, cafés, bistros, halles gourmandes, pâtisseries, restauration rapide accessible
  - `loisirs` : Musées, théâtres, cinémas, salles de spectacle, maisons de la culture, attractions
  - `parcs` : Parcs, parcs-nature, plages accessibles, pistes multifonctionnelles, jardins, haltes plein air
  - `sports` : Piscines, complexes aquatiques, centres sportifs, arénas, gymnases adaptés
  - `transport` : Stations de métro STM avec ascenseurs, stations du REM, gares exo accessibles, terminus d'autobus, aéroport, traversiers
  - `hebergement` : Bibliothèques municipales/universitaires et hôtels/hébergements accessibles
  - `education` : Écoles, cégeps, universités, centres de formation accessibles
  - `toilettes` : Toilettes publiques adaptées autonomes et chalets sanitaires accessibles
- **`region`** (4 secteurs du Grand Montréal) :
  - `montreal` : Île de Montréal (Montréal et villes liées de l'île)
  - `rive-sud` : Longueuil, Brossard, Saint-Lambert, Boucherville, Saint-Bruno, La Prairie, Candiac, Châteauguay, Chambly, Beloeil, Mont-Saint-Hilaire, Sainte-Julie, Varennes, Saint-Jean-sur-Richelieu, Sorel-Tracy, Salaberry-de-Valleyfield, Beauharnois, Kahnawake, etc.
  - `rive-nord` : Laval, Terrebonne, Mascouche, Repentigny, L'Assomption, Joliette, Boisbriand, Rosemère, Sainte-Thérèse, Blainville, Mirabel, Saint-Eustache, Deux-Montagnes, Oka, Saint-Jérôme, etc.
  - `vaudreuil` : Vaudreuil-Dorion, L'Île-Perrot, Notre-Dame-de-l'Île-Perrot, Pincourt, Saint-Lazare, Hudson, Rigaud, Les Cèdres, Coteau-du-Lac, Saint-Zotique.
- **`access_level`** :
  - `"full"` (défaut si absent) : Accessible sans marche (`wheelchair=yes` ou `designated`, ou lieu vérifié totalement accessible).
  - `"partial"` : Accès partiel / avec aide ou aménagement partiel (`wheelchair=limited`, ex. petite marche à l'entrée ou salle accessible mais toilette non adaptée).
- **`features`** (sous-ensemble parmi 9 identifiants) :
  `step_free`, `ramp`, `auto_door`, `toilet`, `parking`, `elevator`, `wide_aisles`, `hoist_lift`, `sensory_tactile`
- **`lat` / `lng`** : bornes Grand Montréal élargi : `45.10 <= lat <= 46.15` et `-74.45 <= lng <= -73.00`.
- **`hours`** et **`borough`** : chaînes optionnelles (`""` si inconnu). Le frontend tolère leur absence (`p.hours || ""`, `p.access_level || "full"`).

---

## 3. Contrat JavaScript & Traductions (`js/i18n.js` <-> `js/app.js`)

`js/i18n.js` expose en variables globales :
- `CATEGORIES` : tableau des 12 objets `{ id, color, icon }`
- `FEATURES` : tableau des 9 objets `{ id, icon }`
- `REGIONS` : tableau des 4 objets `{ id }` (`montreal`, `rive-sud`, `rive-nord`, `vaudreuil`)
- `POSTAL_FSA` : dictionnaire code postal 3 lettres -> `[lat, lng]` (incluant `H*` et `J*` Grand Montréal + Vaudreuil)
- `I18N` : dictionnaire pour les 7 langues (`fr`, `en`, `zh`, `vi`, `ar`, `es`, `ht`).

Chaque langue dans `I18N[lang]` DOIT contenir toutes les clés existantes ainsi que :
- `cats` : les 12 catégories (`soins`, `pharmacie`, `avd`, `services`, `resto`, `loisirs`, `parcs`, `sports`, `transport`, `hebergement`, `education`, `toilettes`)
- `feats` : les 9 équipements
- `regions` : `{ montreal, "rive-sud", "rive-nord", vaudreuil }`
- Nouvelles clés d'interface :
  - `all_cities` (ex. `"Toutes les villes"`)
  - `access_all` (`"Tous niveaux"`), `access_full` (`"100 % sans marche"`), `access_partial` (`"Accès partiel"`)
  - `badge_full` (`"Accessible"`), `badge_partial` (`"Accès partiel"`)
  - `sort_verified` (`"Tri : Vérifiés"`), `sort_distance` (`"Tri : Proximité"`), `sort_az` (`"Tri : A → Z"`)
  - `clear_search` (`"Effacer"`)
  - `street_view` (`"Street View"`)
  - `copy_address` (`"Copier l'adresse"`), `copied_toast` (`"Adresse copiée !"`)
  - `share_place` (`"Partager ce lieu"`), `link_copied_toast` (`"Lien copié !"`)
  - `hours_label` (`"Horaires"`)
  - `detail_close` (`"Fermer"`)
  - `locate_address_btn` (`"Localiser l'adresse"`), `pick_on_map_btn` (`"Placer sur la carte"`), `pick_on_map_hint` (`"Cliquez sur la carte pour placer l'épingle du lieu..."`)
  - `print_note_placeholder` (`"Note ou titre pour la fiche patient (optionnel)..."`)
  - `legend_title` (`"Légende"`)

---

## 4. Contrat CSS & Accessibilité WCAG (`css/styles.css` <-> `index.html` / `js/app.js`)

- **Règle d'accessibilité obligatoire (`qa-guard`)** : toutes les cibles interactives (`.btn`, `.chip`, `.lang-select`, `.search-input`, `.fav-btn`, `.search-clear-btn`, `.card-action-btn`) doivent respecter une zone tactile d'au moins **`44px` de hauteur** (`min-height: 44px`, et `min-width: 44px` pour les boutons icônes) et un anneau de focus clavier net (`:focus-visible`).
- **Classes partagées fournies par `css/styles.css` et utilisées par `index.html` / `js/app.js`** :
  - `.skip-link` : lien d'évitement clavier en haut de page (« Aller aux résultats »)
  - `.search-clear-btn` : bouton `✕` positionné à droite dans `.search-input-wrap` pour vider la recherche
  - `.subfilters-row` : barre de sous-filtres flexibles (sélecteur ville `#citySelect`, sélecteur niveau d'accessibilité `#accessSelect`, sélecteur tri `#sortSelect`)
  - `.badge-full` (vert/sarcelle accessible), `.badge-partial` (ambre/jaune à contraste >= 4.5:1), `.badge-verified`, `.badge-osm`, `.badge-dist`
  - `.card-action-btn` : liens/boutons d'action dans le pied des cartes et de la fiche détail (itinéraire, Street View, téléphone, site web, partage) avec hauteur tactile confortable
  - `.detail-drawer` et `.detail-drawer.open` : panneau / tiroir de fiche détaillée d'un lieu (affiché par-dessus ou en bas sur mobile et dans le panneau latéral / flottant sur bureau), contenant `.detail-header`, `.detail-body`, `.detail-hours`, `.detail-actions`
  - `.map-legend` et `.map-legend.collapsed` : boîte de légende repliable en bas à gauche de la carte (`.map-legend-toggle`, `.map-legend-body`, `.legend-item`, `.legend-dot`)
  - `.map-pick-banner` : bandeau d'aide affiché en haut de la carte quand l'utilisateur choisit « Placer sur la carte » depuis le formulaire de suggestion
  - `.print-note-bar` / `.print-custom-note` : zone de note personnalisée affichée sur la fiche patient imprimée (`@media print`)
