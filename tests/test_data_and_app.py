#!/usr/bin/env python3
"""
Suite de tests automatisés pour AccèsGrandMTL (bibliothèque standard unittest).
Vérifie le moteur scripts/update_places.py, la qualité des données (curated_places.json,
places.json, fallback.js), les traductions (i18n.js) et la structure de index.html.
"""

import json
import os
import re
import sys
import unittest

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPTS_DIR = os.path.join(ROOT_DIR, "scripts")
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

import update_places as up  # noqa: E402


class TestUpdatePlacesEngine(unittest.TestCase):
    """Tests unitaires du moteur de classification et de normalisation."""

    def test_classify_all_12_categories(self):
        cases = [
            ({"amenity": "hospital"}, "soins"),
            ({"amenity": "pharmacy"}, "pharmacie"),
            ({"shop": "supermarket"}, "avd"),
            ({"amenity": "community_centre"}, "services"),
            ({"amenity": "restaurant"}, "resto"),
            ({"tourism": "museum"}, "loisirs"),
            ({"leisure": "park"}, "parcs"),
            ({"leisure": "swimming_pool"}, "sports"),
            ({"railway": "station"}, "transport"),
            ({"tourism": "hotel"}, "hebergement"),
            ({"amenity": "library"}, "hebergement"),
            ({"amenity": "university"}, "education"),
            ({"amenity": "toilets"}, "toilettes"),
        ]
        for tags, expected in cases:
            with self.subTest(tags=tags):
                self.assertEqual(up.classify_category(tags), expected)

    def test_classify_fallbacks(self):
        self.assertEqual(up.classify_category({"shop": "unusual_shop"}), "avd")
        self.assertEqual(up.classify_category({"tourism": "unusual_spot"}), "loisirs")
        self.assertEqual(up.classify_category({"building": "school"}), "education")
        self.assertEqual(up.classify_category({"building": "civic"}), "services")
        self.assertEqual(up.classify_category({"amenity": "bench"}), "")

    def test_exclude_urban_furniture_and_inaccessible(self):
        self.assertTrue(up.is_excluded_non_place({"amenity": "bench", "wheelchair": "yes"}))
        self.assertTrue(up.is_excluded_non_place({"amenity": "waste_basket", "wheelchair": "yes"}))
        self.assertTrue(up.is_excluded_non_place({"highway": "crossing", "wheelchair": "yes"}))
        self.assertTrue(up.is_excluded_non_place({"amenity": "restaurant", "wheelchair": "no"}))
        # Les vraies stations et toilettes accessibles ne sont pas exclues
        self.assertFalse(up.is_excluded_non_place({"railway": "station", "wheelchair": "yes"}))
        self.assertFalse(up.is_excluded_non_place({"amenity": "toilets", "wheelchair": "no", "toilets:wheelchair": "yes"}))

    def test_infer_region_major_cities(self):
        self.assertEqual(up.infer_region("Montréal", 45.50, -73.56, "rive-sud"), "montreal")
        self.assertEqual(up.infer_region("Laval", 45.56, -73.71, "montreal"), "rive-nord")
        self.assertEqual(up.infer_region("Longueuil", 45.53, -73.51, "montreal"), "rive-sud")
        self.assertEqual(up.infer_region("Vaudreuil-Dorion", 45.40, -74.03, "montreal"), "vaudreuil")
        self.assertEqual(up.infer_region("Châteauguay", 45.36, -73.75, "montreal"), "rive-sud")
        self.assertEqual(up.infer_region("Saint-Jérôme", 45.78, -74.00, "montreal"), "rive-nord")

    def test_normalize_city(self):
        self.assertEqual(up.normalize_city("Montreal, QC", "montreal"), "Montréal")
        self.assertEqual(up.normalize_city("Chomedey", "rive-nord"), "Laval")
        self.assertEqual(up.normalize_city("Longueuil (QC)", "rive-sud"), "Longueuil")
        self.assertEqual(up.normalize_city("Vaudreuil", "vaudreuil"), "Vaudreuil-Dorion")
        self.assertEqual(up.normalize_city("Chateauguay", "rive-sud"), "Châteauguay")
        self.assertEqual(up.normalize_city("Saint-Jerome", "rive-nord"), "Saint-Jérôme")
        self.assertEqual(up.normalize_city("", "rive-nord"), "Rive-Nord")

    def test_access_level_full_vs_partial(self):
        self.assertEqual(up.determine_access_level({"wheelchair": "yes"}), "full")
        self.assertEqual(up.determine_access_level({"wheelchair": "designated"}), "full")
        self.assertEqual(up.determine_access_level({"wheelchair": "limited"}), "partial")
        self.assertEqual(up.determine_access_level({"amenity": "toilets", "toilets:wheelchair": "yes"}), "full")

    def test_extract_features(self):
        tags_full = {
            "wheelchair": "yes",
            "ramp": "yes",
            "automatic_door": "yes",
            "toilets:wheelchair": "yes",
            "parking:disabled": "yes",
            "elevator": "yes",
            "tactile_paving": "yes",
            "changing_table:adult": "yes",
        }
        feats = up.extract_features(tags_full, "soins", "full")
        for expected in ("step_free", "ramp", "auto_door", "toilet", "parking", "elevator", "sensory_tactile", "hoist_lift"):
            self.assertIn(expected, feats)

        tags_partial = {"wheelchair": "limited", "ramp": "yes"}
        feats_partial = up.extract_features(tags_partial, "resto", "partial")
        self.assertNotIn("step_free", feats_partial)
        self.assertIn("ramp", feats_partial)


class TestDataFiles(unittest.TestCase):
    """Validation des fichiers de données et du fallback hors-ligne."""

    def test_curated_places_integrity(self):
        path = os.path.join(ROOT_DIR, "data", "curated_places.json")
        with open(path, encoding="utf-8") as f:
            curated = json.load(f)

        self.assertIsInstance(curated, list)
        self.assertGreaterEqual(len(curated), 265)

        ids = [p["id"] for p in curated]
        self.assertEqual(len(ids), len(set(ids)), "Doublons d'identifiants détectés dans curated_places.json")

        regions = {p["region"] for p in curated}
        self.assertEqual(regions, up.VALID_REGIONS)

        categories = {p["category"] for p in curated}
        self.assertEqual(categories, up.VALID_CATEGORIES)

    def test_places_json_completeness_and_schema(self):
        path = os.path.join(ROOT_DIR, "data", "places.json")
        with open(path, encoding="utf-8") as f:
            payload = json.load(f)

        places = payload["places"]
        self.assertEqual(payload["total_count"], len(places))
        self.assertGreaterEqual(len(places), 1500)
        self.assertGreater(payload["sources"]["openstreetmap"], 1000)

        # Cohérence des compteurs by_region et by_access_level
        self.assertEqual(sum(payload["by_region"].values()), len(places))
        self.assertEqual(sum(payload["by_access_level"].values()), len(places))
        self.assertEqual(set(payload["by_region"].keys()), up.VALID_REGIONS)
        self.assertGreater(payload["by_access_level"].get("full", 0), 0)
        self.assertGreater(payload["by_access_level"].get("partial", 0), 0)

        # Toutes les 12 catégories représentées et coordonnées dans les bornes
        categories = set()
        for p in places:
            categories.add(p["category"])
            self.assertIn(p["region"], up.VALID_REGIONS)
            self.assertIn(p["category"], up.VALID_CATEGORIES)
            self.assertIn(p["access_level"], up.VALID_ACCESS)
            self.assertTrue(
                up.in_bounds(p["lat"], p["lng"]),
                f"Coordonnées hors bornes pour {p['id']}: ({p['lat']}, {p['lng']})",
            )
        self.assertEqual(categories, up.VALID_CATEGORIES)

    def test_fallback_js_has_283_places(self):
        path = os.path.join(ROOT_DIR, "js", "fallback.js")
        with open(path, encoding="utf-8") as f:
            content = f.read()

        match = re.search(r"const\s+FALLBACK_PLACES\s*=\s*(\[.*\]);", content, re.DOTALL)
        self.assertIsNotNone(match, "Déclaration FALLBACK_PLACES introuvable dans js/fallback.js")
        places = json.loads(match.group(1))
        self.assertEqual(len(places), 283)


class TestAppFrontEnd(unittest.TestCase):
    """Validation de l'interface HTML et des 7 langues dans js/i18n.js."""

    def test_i18n_seven_languages_present(self):
        path = os.path.join(ROOT_DIR, "js", "i18n.js")
        with open(path, encoding="utf-8") as f:
            content = f.read()

        expected_langs = ("fr", "en", "zh", "vi", "ar", "es", "ht")
        for lang in expected_langs:
            with self.subTest(lang=lang):
                self.assertRegex(content, rf"\b{lang}:\s*\{{")

        # Vérifier la présence de clés essentielles dans chaque bloc
        for key in ("subtitle", "search_ph", "access_full", "access_partial", "legend_title"):
            occurrences = len(re.findall(rf"\b{key}\s*:", content))
            self.assertGreaterEqual(occurrences, 7, f"Clé i18n '{key}' manquante dans au moins une langue")

    def test_index_html_required_elements(self):
        path = os.path.join(ROOT_DIR, "index.html")
        with open(path, encoding="utf-8") as f:
            html = f.read()

        required_ids = (
            "map",
            "searchInput",
            "citySelect",
            "accessSelect",
            "sortSelect",
            "detailDrawer",
            "mapLegend",
            "suggestModal",
        )
        for elem_id in required_ids:
            with self.subTest(id=elem_id):
                self.assertIn(f'id="{elem_id}"', html)

    def test_a11y_and_security_guards(self):
        css_path = os.path.join(ROOT_DIR, "css", "styles.css")
        with open(css_path, encoding="utf-8") as f:
            css = f.read()

        self.assertIn("--on-primary", css)
        self.assertIn('[data-theme="contrast"] .leaflet-popup-content-wrapper', css)
        self.assertIn("min-width: 44px", css)

        app_path = os.path.join(ROOT_DIR, "js", "app.js")
        with open(app_path, encoding="utf-8") as f:
            app_js = f.read()

        safe_url_match = re.search(r"function\s+safeUrl\s*\([^)]*\)\s*\{[^}]*\}", app_js, re.DOTALL)
        self.assertIsNotNone(safe_url_match, "Fonction safeUrl introuvable dans js/app.js")
        self.assertNotIn("window.location.origin", safe_url_match.group(0))

    def test_map_initialization_and_free_tiles(self):
        app_path = os.path.join(ROOT_DIR, "js", "app.js")
        with open(app_path, encoding="utf-8") as f:
            app_js = f.read()

        # Garantit que L.map définit maxZoom et charge les tuiles avant markerClusterGroup (évite le crash Leaflet)
        self.assertIn("maxZoom: 19", app_js)
        tile_pos = app_js.find("applyTileLayer();")
        cluster_pos = app_js.find("map.addLayer(clusterGroup);")
        self.assertGreater(tile_pos, 0)
        self.assertGreater(cluster_pos, tile_pos, "applyTileLayer() doit précéder map.addLayer(clusterGroup)")

        # Garantit l'utilisation des tuiles OpenStreetMap gratuites sans clé API (et non CARTO payant)
        self.assertIn("tile.openstreetmap.org", app_js)
        self.assertNotIn("basemaps.cartocdn.com", app_js)


if __name__ == "__main__":
    unittest.main()
