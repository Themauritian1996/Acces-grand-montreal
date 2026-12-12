# Contrat des extensions de la carte

Les nouvelles fonctions sont des modules indépendants (`js/ext-<nom>.js` + `css/ext-<nom>.css`).
Ils ne modifient **jamais** `js/app.js`, `js/i18n.js`, `index.html` ni `css/styles.css`
(fichiers gérés par le coordinateur). Chaque module embarque ses propres textes
(au minimum `fr` et `en` ; repli sur `fr` pour les autres langues).

## Ce que `app.js` fournit — `window.AGM`
| Fonction | Rôle |
|---|---|
| `getLang()` | langue active (`fr`, `en`, `zh`, `vi`, `ar`, `es`, `ht`) |
| `getPlaces()` / `getFilteredPlaces()` | tous les lieux / lieux après filtres |
| `getPlaceById(id)` | un lieu (`{id,name,category,lat,lng,address,city,access_level,features,verified,…}`) |
| `openDetail(id)` | ouvre la fiche complète d'un lieu |
| `getMapView()` / `setMapView(lat,lng,zoom)` | vue de la carte 2D |
| `escapeHtml(s)`, `safeUrl(s)`, `showToast(msg)`, `categoryLabel(id)` | utilitaires |

Événements sur `document` : `agm:langchange` (`detail.lang`) et `agm:filtered` (`detail.count`).

## Ce qu'un module fournit — `window.AGM_EXT.push({...})`
```js
window.AGM_EXT = window.AGM_EXT || [];
window.AGM_EXT.push({
  id: "links",                                   // unique, sans « : »
  placeActionsHtml(place, lang, where) { ... },  // where = "popup" | "drawer" ; renvoie du HTML (échappé !)
  onAction(action, placeId, buttonEl) { ... }    // appelé au clic sur un bouton data-ext-action
});
```
Boutons d'action : `<button type="button" class="card-action-btn" data-ext-action="<id>:<action>" data-place-id="…">`.
Les liens externes (`<a target="_blank" rel="noopener noreferrer">`) n'ont pas besoin de `onAction`.

## Emplacements dans la page
- `#extHeaderSlot` : boutons de l'en-tête (classe `btn`).
- `#extMapSlot` : boutons flottants sur la carte (classe `btn`).
Le module y insère ses boutons lui-même au chargement et met à jour leurs textes sur `agm:langchange`.

## Règles communes
- Accessibilité : cibles ≥ 44 px, `aria-label` si le bouton n'a qu'une icône, fenêtres en `role="dialog"`
  avec `aria-modal`, fermeture par Échap, retour du focus.
- Aucune clé API, aucune donnée personnelle envoyée sans action explicite de la personne.
- Bibliothèques externes : chargées à la demande, version exacte (ex. `maplibre-gl@4.7.1`).
- Tests : `tests/test_ext_<nom>.py` (unittest), qui exécutent le module dans Node (`node -e` / `vm`)
  avec un faux `window`/`document`. Ils sont lancés par `scripts/verify.sh`.
