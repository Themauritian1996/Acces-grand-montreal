#!/usr/bin/env python3
"""Vérification automatique des contrats de données et de l'interface AccèsGrandMTL."""

import csv
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent

VALID_CATEGORIES = {
    "soins", "pharmacie", "avd", "services", "resto", "loisirs",
    "parcs", "sports", "transport", "hebergement", "education", "toilettes",
}
VALID_REGIONS = {"montreal", "rive-sud", "rive-nord", "vaudreuil"}
VALID_FEATURES = {
    "step_free", "ramp", "auto_door", "toilet", "parking",
    "elevator", "wide_aisles", "hoist_lift", "sensory_tactile",
}
VALID_ACCESS = {"full", "partial"}
LANGS = ("fr", "en", "zh", "vi", "ar", "es", "ht")


def fail(msg: str) -> None:
    print(f"[ÉCHEC] {msg}", file=sys.stderr)
    sys.exit(1)


def check_place(p: dict, origin: str, seen_ids: set) -> None:
    pid = p.get("id")
    if not isinstance(pid, str) or not pid.strip():
        fail(f"{origin}: lieu sans 'id' valide: {p}")
    if pid in seen_ids:
        fail(f"{origin}: identifiant en doublon '{pid}'")
    seen_ids.add(pid)

    name = p.get("name")
    if not isinstance(name, str) or len(name.strip()) < 2:
        fail(f"{origin} ({pid}): 'name' invalide")

    cat = p.get("category")
    if cat not in VALID_CATEGORIES:
        fail(f"{origin} ({pid}): catégorie invalide '{cat}'")

    reg = p.get("region")
    if reg not in VALID_REGIONS:
        fail(f"{origin} ({pid}): région invalide '{reg}'")

    city = p.get("city")
    if not isinstance(city, str) or not city.strip():
        fail(f"{origin} ({pid}): 'city' manquant")

    lat, lng = p.get("lat"), p.get("lng")
    if not isinstance(lat, (int, float)) or not (45.10 <= float(lat) <= 46.15):
        fail(f"{origin} ({pid}): latitude hors Grand Montréal ({lat})")
    if not isinstance(lng, (int, float)) or not (-74.45 <= float(lng) <= -73.00):
        fail(f"{origin} ({pid}): longitude hors Grand Montréal ({lng})")

    acc = p.get("access_level", "full")
    if acc not in VALID_ACCESS:
        fail(f"{origin} ({pid}): access_level invalide '{acc}'")

    feats = p.get("features")
    if not isinstance(feats, list):
        fail(f"{origin} ({pid}): 'features' doit être une liste")
    bad_f = set(feats) - VALID_FEATURES
    if bad_f:
        fail(f"{origin} ({pid}): features inconnus {bad_f}")

    for k in ("desc_fr", "desc_en"):
        if not isinstance(p.get(k), str) or not p.get(k).strip():
            fail(f"{origin} ({pid}): '{k}' manquant ou vide")


def main() -> None:
    required_files = [
        "index.html",
        "css/styles.css",
        "js/fallback.js",
        "js/i18n.js",
        "js/app.js",
        "data/curated_places.json",
        "data/custom_places.csv",
        "data/places.json",
        "scripts/update_places.py",
    ]
    for rel in required_files:
        if not (ROOT / rel).exists():
            fail(f"Fichier requis introuvable : {rel}")

    curated = json.loads((ROOT / "data/curated_places.json").read_text(encoding="utf-8"))
    if not isinstance(curated, list) or len(curated) < 148:
        fail(f"data/curated_places.json doit contenir au moins 148 lieux (trouvé: {len(curated) if isinstance(curated, list) else 'non-liste'})")
    seen_cur = set()
    for p in curated:
        check_place(p, "curated_places.json", seen_cur)

    places_doc = json.loads((ROOT / "data/places.json").read_text(encoding="utf-8"))
    if not isinstance(places_doc, dict) or "places" not in places_doc:
        fail("data/places.json doit être un objet JSON avec la clé 'places'")
    places = places_doc["places"]
    if not isinstance(places, list) or len(places) < 148:
        fail(f"data/places.json contient trop peu de lieux ({len(places)})")
    seen_all = set()
    for p in places:
        check_place(p, "places.json", seen_all)

    with (ROOT / "data/custom_places.csv").open("r", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        expected_cols = {"name", "category", "region", "city", "address", "lat", "lng", "phone", "website", "features", "desc_fr", "desc_en"}
        if not reader.fieldnames or not expected_cols.issubset(set(reader.fieldnames)):
            fail(f"Colonnes invalides dans data/custom_places.csv: {reader.fieldnames}")

    html = (ROOT / "index.html").read_text(encoding="utf-8")
    for asset in ("./css/styles.css", "./js/fallback.js", "./js/i18n.js", "./js/app.js"):
        if asset not in html:
            fail(f"index.html ne charge pas {asset}")

    i18n_src = (ROOT / "js/i18n.js").read_text(encoding="utf-8")
    for lang in LANGS:
        if not re.search(rf"\b{lang}\s*:\s*\{{", i18n_src):
            fail(f"Langue '{lang}' absente de js/i18n.js")
    for cat in VALID_CATEGORIES:
        if f'id: "{cat}"' not in i18n_src and f"id:'{cat}'" not in i18n_src:
            fail(f"Catégorie '{cat}' absente de CATEGORIES dans js/i18n.js")

    print(
        f"[OK] Intégrité validée : {len(curated)} lieux vérifiés, "
        f"{len(places)} lieux dans data/places.json, structure web conforme."
    )


if __name__ == "__main__":
    main()
