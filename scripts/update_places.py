#!/usr/bin/env python3
"""
AccèsGrandMTL — Script de collecte maximale & mise à jour hebdomadaire (GitHub Actions)
Interroge automatiquement OpenStreetMap (via plusieurs miroirs Overpass avec découpage
en 10 sous-zones et subdivision automatique anti-timeout), fusionne avec :
  1) data/curated_places.json (base clinique vérifiée prioritaire)
  2) data/custom_places.csv   (ajouts manuels de l'équipe médicale / collègues)
et génère data/places.json conforme au schéma Place (12 catégories, 4 régions).

Aucune dépendance externe requise (bibliothèque standard Python 3 uniquement).
"""

import argparse
import csv
import json
import math
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CURATED_PATH = os.path.join(ROOT_DIR, "data", "curated_places.json")
CUSTOM_CSV_PATH = os.path.join(ROOT_DIR, "data", "custom_places.csv")
OUTPUT_PATH = os.path.join(ROOT_DIR, "data", "places.json")

OVERPASS_ENDPOINTS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://lz4.overpass-api.de/api/interpreter",
    "https://z.overpass-api.de/api/interpreter",
]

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

# Bornes strictes du Grand Montréal élargi (docs/CONTRACTS.md)
LAT_MIN, LAT_MAX = 45.10, 46.15
LNG_MIN, LNG_MAX = -74.45, -73.00

# Découpage en 10 sous-zones anti-timeout couvrant tout le Grand Montréal élargi
REGIONS_BBOX = [
    # (region_code, label, south, west, north, east)
    ("montreal", "Montréal Centre, Plateau & Sud-Ouest", 45.41, -73.65, 45.54, -73.53),
    ("montreal", "Montréal Est (Rosemont, Mercier, Anjou, Pointe-aux-Trembles)", 45.51, -73.60, 45.70, -73.47),
    ("montreal", "Montréal Nord & Centre-Nord (Ahuntsic, Saint-Laurent, Saint-Léonard)", 45.50, -73.76, 45.65, -73.58),
    ("montreal", "Ouest-de-l'Île (Dorval, Pointe-Claire, Pierrefonds, Île-Bizard)", 45.39, -73.98, 45.54, -73.65),
    ("rive-nord", "Laval", 45.51, -73.90, 45.71, -73.52),
    ("rive-nord", "Couronne Nord-Ouest (Blainville, Sainte-Thérèse, Saint-Eustache, Mirabel, Saint-Jérôme, Oka)", 45.48, -74.20, 45.84, -73.70),
    ("rive-nord", "Couronne Nord-Est (Terrebonne, Mascouche, Repentigny, L'Assomption, Joliette)", 45.65, -73.72, 46.08, -73.30),
    ("rive-sud", "Rive-Sud Proche & Est (Longueuil, Brossard, Boucherville, Chambly, Beloeil, Saint-Jean, Sorel-Tracy)", 45.25, -73.56, 46.08, -73.02),
    ("rive-sud", "Rive-Sud Ouest & Suroît (La Prairie, Candiac, Châteauguay, Beauharnois, Valleyfield, Kahnawake)", 45.18, -74.20, 45.44, -73.48),
    ("vaudreuil", "Vaudreuil-Soulanges (Vaudreuil-Dorion, Île-Perrot, Pincourt, Saint-Lazare, Hudson, Rigaud)", 45.22, -74.42, 45.50, -73.92),
]

MONTREAL_ISLAND_CITIES = {
    "montreal", "montréal", "westmount", "outremont", "mont-royal", "mount royal",
    "cote-saint-luc", "côte-saint-luc", "hampstead", "montreal-ouest", "montréal-ouest",
    "montreal-est", "montréal-est", "dorval", "pointe-claire", "kirkland", "beaconsfield",
    "baie-d'urfe", "baie-d'urfé", "sainte-anne-de-bellevue", "senneville", "dollard-des-ormeaux",
    "lasalle", "lachine", "verdun", "saint-laurent", "anjou", "saint-leonard", "saint-léonard",
    "pierrefonds", "roxboro", "pierrefonds-roxboro", "ile-bizard", "île-bizard", "l'ile-bizard",
    "l'île-bizard", "montreal-nord", "montréal-nord", "pointe-aux-trembles", "riviere-des-prairies",
    "rivière-des-prairies", "ahuntsic", "rosemont", "ville-marie", "villeray", "hochelaga",
    "mercier", "ndg", "notre-dame-de-grace", "notre-dame-de-grâce", "cote-des-neiges",
    "côte-des-neiges", "le plateau-mont-royal", "plateau-mont-royal", "le sud-ouest",
    "ile-des-soeurs", "île-des-soeurs", "l'ile-des-soeurs", "l'île-des-soeurs",
}

RIVE_SUD_CITIES = {
    "longueuil", "brossard", "saint-lambert", "greenfield park", "saint-hubert",
    "le moyne", "lemoyne", "boucherville", "saint-bruno-de-montarville", "saint-bruno",
    "la prairie", "candiac", "delson", "sainte-catherine", "saint-constant",
    "chateauguay", "châteauguay", "chambly", "carignan", "beloeil", "mcmasterville",
    "mont-saint-hilaire", "otterburn park", "saint-basile-le-grand", "sainte-julie",
    "varennes", "vercheres", "verchères", "contrecoeur", "contrecœur", "calixa-lavallee",
    "calixa-lavallée", "saint-amable", "saint-mathieu-de-beloeil", "saint-marc-sur-richelieu",
    "saint-jean-sur-richelieu", "saint-luc", "iberville", "l'acadie", "saint-mathieu",
    "saint-philippe", "sorel-tracy", "sorel", "tracy", "saint-joseph-de-sorel",
    "salaberry-de-valleyfield", "valleyfield", "beauharnois", "mercier", "lery", "léry",
    "kahnawake", "saint-isidore", "saint-remi", "saint-rémi", "saint-etienne-de-beauharnois",
    "sainte-martine", "melocheville", "richelieu", "marieville", "saint-mathias-sur-richelieu",
    "saint-hyacinthe", "sainte-madeleine", "napierville",
}

RIVE_NORD_CITIES = {
    "laval", "chomedey", "sainte-dorothee", "sainte-dorothée", "fabreville", "vimont",
    "pont-viau", "duvernay", "auteuil", "sainte-rose", "saint-vincent-de-paul",
    "laval-des-rapides", "laval-ouest", "saint-francois", "saint-françois",
    "terrebonne", "lachenaie", "la plaine", "mascouche", "repentigny", "le gardeur",
    "charlemagne", "l'assomption", "l'epiphanie", "l'épiphanie", "saint-sulpice",
    "lavaltrie", "joliette", "notre-dame-des-prairies", "saint-charles-borromee",
    "saint-charles-borromée", "saint-paul", "crabtree", "boisbriand", "rosemere", "rosemère",
    "lorraine", "bois-des-filion", "sainte-therese", "sainte-thérèse", "blainville",
    "mirabel", "saint-eustache", "deux-montagnes", "sainte-marthe-sur-le-lac",
    "pointe-calumet", "oka", "kanesatake", "saint-joseph-du-lac", "saint-placide",
    "saint-jerome", "saint-jérôme", "lafontaine", "bellefeuille", "saint-antoine",
    "sainte-anne-des-plaines", "saint-lin-laurentides", "saint-colomban", "prevost", "prévost",
    "sainte-sophie", "saint-hippolyte", "piedmont", "saint-sauveur", "sainte-anne-des-lacs",
}

VAUDREUIL_CITIES = {
    "vaudreuil-dorion", "vaudreuil", "dorion", "vaudreuil-sur-le-lac",
    "l'ile-perrot", "l'île-perrot", "ile-perrot", "île-perrot",
    "notre-dame-de-l'ile-perrot", "notre-dame-de-l'île-perrot",
    "pincourt", "terrasse-vaudreuil", "saint-lazare", "hudson", "rigaud",
    "les cedres", "les cèdres", "pointe-des-cascades", "coteau-du-lac",
    "les coteaux", "saint-zotique", "saint-polycarpe", "saint-clet",
    "sainte-marthe", "tres-saint-redempteur", "très-saint-rédempteur",
    "pointe-fortune", "riviere-beaudette", "rivière-beaudette", "saint-telesphore",
    "saint-télesphore", "sainte-justine-de-newton",
}

CITY_CANONICAL_MAP = {
    "montreal": "Montréal",
    "ville de montreal": "Montréal",
    "city of montreal": "Montréal",
    "montreal-est": "Montréal-Est",
    "montreal-ouest": "Montréal-Ouest",
    "montreal-nord": "Montréal-Nord",
    "cote-saint-luc": "Côte-Saint-Luc",
    "saint-leonard": "Saint-Léonard",
    "baie-d'urfe": "Baie-D'Urfé",
    "ile-bizard": "L'Île-Bizard",
    "l'ile-bizard": "L'Île-Bizard",
    "mount royal": "Mont-Royal",
    "longueuil": "Longueuil",
    "brossard": "Brossard",
    "chateauguay": "Châteauguay",
    "lery": "Léry",
    "saint-bruno": "Saint-Bruno-de-Montarville",
    "valleyfield": "Salaberry-de-Valleyfield",
    "salaberry-de-valleyfield": "Salaberry-de-Valleyfield",
    "sorel": "Sorel-Tracy",
    "tracy": "Sorel-Tracy",
    "sorel-tracy": "Sorel-Tracy",
    "vercheres": "Verchères",
    "contrecoeur": "Contrecœur",
    "saint-remi": "Saint-Rémi",
    "laval": "Laval",
    "rosemere": "Rosemère",
    "sainte-therese": "Sainte-Thérèse",
    "saint-jerome": "Saint-Jérôme",
    "l'assomption": "L'Assomption",
    "l'epiphanie": "L'Épiphanie",
    "saint-charles-borromee": "Saint-Charles-Borromée",
    "prevost": "Prévost",
    "sainte-dorothee": "Laval",
    "chomedey": "Laval",
    "vimont": "Laval",
    "fabreville": "Laval",
    "duvernay": "Laval",
    "pont-viau": "Laval",
    "auteuil": "Laval",
    "sainte-rose": "Laval",
    "laval-des-rapides": "Laval",
    "laval-ouest": "Laval",
    "saint-vincent-de-paul": "Laval",
    "saint-francois": "Laval",
    "vaudreuil": "Vaudreuil-Dorion",
    "dorion": "Vaudreuil-Dorion",
    "vaudreuil-dorion": "Vaudreuil-Dorion",
    "ile-perrot": "L'Île-Perrot",
    "l'ile-perrot": "L'Île-Perrot",
    "notre-dame-de-l'ile-perrot": "Notre-Dame-de-l'Île-Perrot",
    "pincourt": "Pincourt",
    "saint-lazare": "Saint-Lazare",
    "hudson": "Hudson",
    "rigaud": "Rigaud",
    "les cedres": "Les Cèdres",
    "coteau-du-lac": "Coteau-du-Lac",
    "saint-zotique": "Saint-Zotique",
}

REGION_DEFAULT_CITY = {
    "montreal": "Montréal",
    "rive-sud": "Rive-Sud",
    "rive-nord": "Rive-Nord",
    "vaudreuil": "Vaudreuil-Dorion",
}

# Mobilier urbain / éléments non-lieux à exclure
EXCLUDED_AMENITIES = {
    "bench", "waste_basket", "recycling", "vending_machine", "post_box",
    "parking_space", "bicycle_parking", "drinking_water", "waste_disposal",
    "grit_bin", "smoking_area", "telephone", "clock", "bbq", "lounger",
    "trolley_bay", "parcel_locker", "letter_box", "watering_place",
    "compressed_air", "vacuum_cleaner", "photo_booth", "atm",
}

EXCLUDED_HIGHWAYS = {
    "crossing", "traffic_signals", "street_lamp", "bus_stop", "steps",
    "footway", "path", "cycleway", "pedestrian", "service", "residential",
    "tertiary", "secondary", "primary", "motorway", "trunk", "unclassified",
    "track", "elevator", "give_way", "stop", "turning_circle", "platform",
}


def normalize_text(s: str) -> str:
    if not s:
        return ""
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode("ascii")
    s = re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()
    return s


def normalize_city_key(s: str) -> str:
    if not s:
        return ""
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode("ascii")
    s = s.lower().strip()
    s = re.sub(r"\s+", " ", s)
    return s


def normalize_city(raw_city: str, region: str) -> str:
    c = (raw_city or "").strip()
    if not c:
        return REGION_DEFAULT_CITY.get(region, "Montréal")
    # Retirer ", QC" ou "(QC)" éventuel
    c = re.sub(r",?\s*\(?(?:QC|Québec|Quebec|Canada)\)?$", "", c, flags=re.IGNORECASE).strip()
    key = normalize_city_key(c)
    if key in CITY_CANONICAL_MAP:
        return CITY_CANONICAL_MAP[key]
    if not c:
        return REGION_DEFAULT_CITY.get(region, "Montréal")
    return c


def haversine_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371000.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def in_bounds(lat: float, lng: float) -> bool:
    return LAT_MIN <= lat <= LAT_MAX and LNG_MIN <= lng <= LNG_MAX


def infer_region(city: str, lat: float, lng: float, fallback_region: str) -> str:
    c = (city or "").strip().lower()
    c_ascii = normalize_city_key(city)

    if c in VAUDREUIL_CITIES or c_ascii in VAUDREUIL_CITIES:
        return "vaudreuil"
    if c in MONTREAL_ISLAND_CITIES or c_ascii in MONTREAL_ISLAND_CITIES:
        return "montreal"
    if c in RIVE_SUD_CITIES or c_ascii in RIVE_SUD_CITIES:
        return "rive-sud"
    if c in RIVE_NORD_CITIES or c_ascii in RIVE_NORD_CITIES:
        return "rive-nord"

    # Heuristiques géographiques (fleuve Saint-Laurent, rivière des Prairies, lac des Deux Montagnes)
    if lng < -73.95 and 45.28 <= lat <= 45.50:
        return "vaudreuil"
    if lat < 45.49 and lng > -73.53:
        return "rive-sud"
    if lat < 45.42 and lng > -73.76:
        return "rive-sud"
    if lat < 45.32 and lng <= -73.76:
        return "rive-sud"
    if lat > 45.555 and lng < -73.68:
        return "rive-nord"
    if lat > 45.67 and lng < -73.48:
        return "rive-nord"
    if lat > 45.70 and lng >= -73.48:
        return "rive-nord"

    return fallback_region if fallback_region in VALID_REGIONS else "montreal"


def is_excluded_non_place(tags: dict) -> bool:
    """Exclut le mobilier urbain et éléments routiers non-lieux, tout en gardant les vraies stations/gares."""
    amenity = tags.get("amenity", "")
    highway = tags.get("highway", "")
    railway = tags.get("railway", "")
    public_transport = tags.get("public_transport", "")
    aeroway = tags.get("aeroway", "")

    # Vraies stations / gares / terminus : toujours garder
    is_real_station = (
        railway in ("station", "subway_entrance", "light_rail", "halt")
        or public_transport == "station"
        or amenity in ("bus_station", "ferry_terminal")
        or aeroway in ("terminal", "aerodrome")
        or tags.get("station") in ("subway", "light_rail", "train")
    )
    if is_real_station:
        return False

    # Mobilier urbain pur
    if amenity in EXCLUDED_AMENITIES:
        return True

    # Éléments de voirie / passages / arrêts d'autobus simples sans fonction de lieu
    has_place_tag = any(
        tags.get(k) for k in ("amenity", "shop", "leisure", "tourism", "healthcare", "office", "craft", "government", "historic")
    )
    if highway in EXCLUDED_HIGHWAYS and not has_place_tag:
        return True

    if public_transport in ("platform", "stop_position", "stop_area") and not has_place_tag:
        return True

    if (tags.get("barrier") or tags.get("kerb") or tags.get("entrance") or tags.get("door")) and not has_place_tag:
        return True

    # Exclure explicitement les lieux marqués wheelchair=no (sauf toilettes avec toilets:wheelchair=yes)
    if tags.get("wheelchair") == "no" and not (amenity == "toilets" and tags.get("toilets:wheelchair") == "yes"):
        return True

    return False


def classify_category(tags: dict) -> str:
    amenity = tags.get("amenity", "")
    shop = tags.get("shop", "")
    leisure = tags.get("leisure", "")
    tourism = tags.get("tourism", "")
    healthcare = tags.get("healthcare", "")
    public_transport = tags.get("public_transport", "")
    railway = tags.get("railway", "")
    aeroway = tags.get("aeroway", "")
    office = tags.get("office", "")
    craft = tags.get("craft", "")
    government = tags.get("government", "")
    sport = tags.get("sport", "")
    historic = tags.get("historic", "")
    building = tags.get("building", "")

    # 1. Toilettes publiques adaptées
    if amenity == "toilets":
        return "toilettes"

    # 2. Pharmacies & Aides techniques
    if (
        amenity == "pharmacy"
        or healthcare == "pharmacy"
        or shop in ("pharmacy", "chemist", "medical_supply", "hearing_aids", "mobility", "orthotics", "prosthetics")
    ):
        return "pharmacie"

    # 3. Soins & Cliniques
    if (
        amenity in ("hospital", "clinic", "doctors", "dentist", "nursing_home", "blood_bank")
        or healthcare != ""
        or shop == "optician"
        or office in ("therapist", "physician", "doctor", "dentist")
    ):
        return "soins"

    # 4. Transport & Accès
    if (
        railway in ("station", "subway_entrance", "light_rail", "halt")
        or public_transport == "station"
        or amenity in ("bus_station", "ferry_terminal", "taxi")
        or aeroway in ("terminal", "aerodrome")
        or tags.get("station") in ("subway", "light_rail", "train")
    ):
        return "transport"

    # 5. Éducation
    if (
        amenity in (
            "school", "university", "college", "kindergarten", "music_school",
            "language_school", "driving_school", "research_institute",
            "prep_school", "training", "childcare", "dancing_school",
        )
        or office == "educational_institution"
    ):
        return "education"

    # 6. Hôtels & Bibliothèques
    if (
        amenity in ("library", "archive")
        or tourism in ("hotel", "motel", "hostel", "guest_house", "apartment", "chalet", "alpine_hut")
    ):
        return "hebergement"

    # 7. Sports & Piscines
    if (
        leisure in (
            "sports_centre", "swimming_pool", "fitness_centre", "ice_rink", "stadium",
            "bowling_alley", "sports_hall", "golf_course", "miniature_golf", "dance",
            "horse_riding", "climbing", "trampoline_park", "pitch", "track",
        )
        or sport != ""
        or amenity == "dojo"
    ):
        return "sports"

    # 8. Parcs & Plein air
    if (
        leisure in (
            "park", "nature_reserve", "garden", "marina", "beach_resort",
            "playground", "dog_park", "bird_hide", "fishing", "water_park",
            "recreation_ground", "common", "slipway",
        )
        or tags.get("natural") in ("beach", "wood")
        or tourism in ("picnic_site", "camp_site", "caravan_site")
        or tags.get("boundary") in ("national_park", "protected_area")
    ):
        return "parcs"

    # 9. Culture & Loisirs
    if (
        tourism in ("museum", "gallery", "attraction", "zoo", "aquarium", "theme_park", "viewpoint", "artwork", "information")
        or amenity in (
            "theatre", "cinema", "arts_centre", "planetarium", "casino", "music_venue",
            "nightclub", "events_venue", "exhibition_centre", "concert_hall",
            "conference_centre", "studio",
        )
        or leisure in ("amusement_arcade", "escape_game", "hackerspace", "bandstand")
        or historic in ("monument", "memorial", "castle", "fort", "museum", "heritage", "manor")
    ):
        return "loisirs"

    # 10. Restaurants & Cafés
    if (
        amenity in ("restaurant", "cafe", "fast_food", "food_court", "ice_cream", "pub", "bar", "bistro", "biergarten", "internet_cafe")
        or shop in ("pastry", "confectionery", "chocolate", "coffee", "tea", "ice_cream", "deli", "cheese")
    ):
        return "resto"

    # 11. Services & Organismes
    if (
        amenity in (
            "community_centre", "social_facility", "townhall", "post_office", "bank",
            "bureau_de_change", "public_building", "courthouse", "police", "fire_station",
            "embassy", "place_of_worship", "monastery", "funeral_hall", "shelter",
            "social_centre", "coworking_space", "veterinary", "animal_shelter",
            "car_rental", "car_wash", "fuel", "charging_station", "parking",
        )
        or shop in (
            "hairdresser", "beauty", "dry_cleaning", "laundry", "travel_agency",
            "funeral_directors", "tailor", "shoe_repair", "copyshop", "photo",
            "locksmith", "estate_agent", "money_lender", "ticket", "telecommunication",
            "mobile_phone", "car_repair", "tyres", "massage", "tattoo", "pet_grooming",
        )
        or office != ""
        or craft != ""
        or government != ""
    ):
        return "services"

    # 12. AVD & Épiceries / Commerces du quotidien
    if (
        shop in (
            "supermarket", "grocery", "convenience", "greengrocer", "bakery", "butcher",
            "seafood", "mall", "department_store", "hardware", "doityourself", "furniture",
            "books", "clothes", "electronics", "variety_store", "general", "alcohol", "wine",
            "beverages", "wholesale", "health_food", "organic", "farm", "frozen_food",
            "spices", "nutrition_supplements", "cosmetics", "perfumery", "shoes", "bag",
            "jewelry", "watches", "gift", "toys", "stationery", "art", "fabric", "florist",
            "garden_centre", "pet", "bicycle", "outdoor", "sports", "musical_instruments",
            "computer", "hifi", "video_games", "appliance", "houseware", "kitchen", "bed",
            "carpet", "curtain", "interior_decoration", "lighting", "paint", "trade",
            "second_hand", "charity", "antiques", "kiosk", "newsagent", "tobacco",
            "cannabis", "baby_goods", "craft", "sewing",
        )
        or amenity == "marketplace"
    ):
        return "avd"

    # Repli intelligent : aucun vrai lieu accessible nommé ne doit être jeté
    if shop:
        return "avd"
    if tourism or leisure or historic:
        return "loisirs"
    if building in ("school", "university", "college"):
        return "education"
    if building in ("public", "civic", "government", "church", "cathedral", "mosque", "synagogue", "temple", "commercial", "retail", "office"):
        return "services"
    if amenity and amenity not in EXCLUDED_AMENITIES:
        return "services"

    return ""


def determine_access_level(tags: dict) -> str:
    wc = tags.get("wheelchair", "")
    if wc in ("yes", "designated"):
        return "full"
    if wc == "limited":
        return "partial"
    # Cas sans tag wheelchair explicite (récupéré via toilets:wheelchair, ramp:wheelchair, changing_table:adult)
    if tags.get("amenity") == "toilets" and tags.get("toilets:wheelchair") == "yes":
        return "full"
    if tags.get("ramp:wheelchair") == "yes":
        return "full"
    return "partial"


def extract_features(tags: dict, category: str, access_level: str) -> list:
    feats = set()
    wc = tags.get("wheelchair", "")
    wc_toilet = tags.get("toilets:wheelchair", "")
    ramp = tags.get("ramp", "") or tags.get("ramp:wheelchair", "")
    auto_door = tags.get("automatic_door", "")
    elevator = tags.get("elevator", "")
    tactile = tags.get("tactile_paving", "") or tags.get("blind", "")

    if wc in ("yes", "designated") or access_level == "full":
        feats.add("step_free")
    if ramp in ("yes", "separate", "automatic"):
        feats.add("ramp")
    if auto_door in ("yes", "button", "motion", "continuous"):
        feats.add("auto_door")
    if wc_toilet in ("yes", "designated") or (category == "toilettes" and wc in ("yes", "designated")):
        feats.add("toilet")
    if tags.get("parking") or tags.get("capacity:disabled") or tags.get("parking:disabled") == "yes":
        feats.add("parking")
    if elevator == "yes" or (tags.get("level") not in (None, "", "0") and wc == "yes" and category == "transport"):
        feats.add("elevator")
    if tactile in ("yes", "contrasted"):
        feats.add("sensory_tactile")
    if tags.get("changing_table:adult") == "yes" or tags.get("hoist") == "yes":
        feats.add("hoist_lift")

    # Déductions prudentes basées sur le type d'établissement quand wheelchair=yes est confirmé
    if category in ("avd", "pharmacie") and wc in ("yes", "designated"):
        feats.add("wide_aisles")
    if category == "soins" and tags.get("amenity") == "hospital":
        feats.update(["auto_door", "toilet", "elevator", "parking"])

    return sorted(feats & VALID_FEATURES)


def clean_hours(raw: str) -> str:
    if not raw:
        return ""
    cleaned = re.sub(r"\s+", " ", raw).strip()
    return cleaned[:160]


def extract_borough(tags: dict) -> str:
    return (
        tags.get("addr:suburb")
        or tags.get("addr:borough")
        or tags.get("addr:quarter")
        or ""
    ).strip()


def build_address(tags: dict, city: str) -> str:
    num = tags.get("addr:housenumber", "").strip()
    street = tags.get("addr:street", "").strip()
    postcode = tags.get("addr:postcode", "").strip()
    parts = []
    if num and street:
        parts.append(f"{num}, {street}")
    elif street:
        parts.append(street)
    if city:
        parts.append(city)
    if postcode:
        parts.append(postcode)
    if parts:
        return ", ".join(parts)
    return f"{city}, QC" if city else "Grand Montréal, QC"


def build_descriptions(tags: dict, features: list, category: str, access_level: str, hours: str) -> tuple:
    desc_osm_fr = (tags.get("wheelchair:description:fr") or tags.get("wheelchair:description") or "").strip()
    desc_osm_en = (tags.get("wheelchair:description:en") or tags.get("wheelchair:description") or "").strip()

    if access_level == "partial":
        fr_bits = ["Accès fauteuil roulant partiel signalé (OpenStreetMap) — vérifier les aménagements sur place."]
        en_bits = ["Partial wheelchair access reported (OpenStreetMap) — verify accessibility details before visiting."]
    else:
        if category == "toilettes":
            fr_bits = ["Toilettes publiques accessibles en fauteuil roulant (OpenStreetMap)."]
            en_bits = ["Wheelchair-accessible public restroom (OpenStreetMap)."]
        else:
            fr_bits = ["Accessibilité fauteuil roulant confirmée (OpenStreetMap)."]
            en_bits = ["Wheelchair accessibility confirmed (OpenStreetMap)."]

    if "toilet" in features and category != "toilettes":
        fr_bits.append("Toilette adaptée signalée.")
        en_bits.append("Accessible restroom reported.")
    if "ramp" in features:
        fr_bits.append("Rampe d'accès disponible.")
        en_bits.append("Access ramp available.")
    if "auto_door" in features:
        fr_bits.append("Porte automatique.")
        en_bits.append("Automatic door.")
    if "elevator" in features:
        fr_bits.append("Accès par ascenseur.")
        en_bits.append("Elevator access.")
    if "parking" in features:
        fr_bits.append("Stationnement réservé.")
        en_bits.append("Accessible parking.")
    if "hoist_lift" in features:
        fr_bits.append("Table à langer adulte / équipement de transfert signalé.")
        en_bits.append("Adult changing table / lift equipment reported.")
    if "sensory_tactile" in features:
        fr_bits.append("Repères tactiles ou sensoriels.")
        en_bits.append("Tactile or sensory cues.")
    if desc_osm_fr:
        fr_bits.append(f"Note : {desc_osm_fr[:160]}")
    if desc_osm_en:
        en_bits.append(f"Note: {desc_osm_en[:160]}")
    if hours and len(hours) < 80:
        fr_bits.append(f"Horaire : {hours}.")
        en_bits.append(f"Hours: {hours}.")

    return " ".join(fr_bits), " ".join(en_bits)


def synthesize_name(tags: dict, city: str, borough: str) -> str:
    name = (tags.get("name:fr") or tags.get("name") or "").strip()
    if name and len(name) >= 2:
        return name

    # Toilettes publiques sans nom (récupérées via toilets:wheelchair=yes ou changing_table:adult=yes)
    if tags.get("amenity") == "toilets":
        street = tags.get("addr:street", "").strip()
        operator = tags.get("operator", "").strip()
        loc = street or borough or operator or city or "Grand Montréal"
        return f"Toilettes publiques accessibles — {loc}"

    # Autres lieux avec changing_table:adult=yes sans nom : tenter brand ou operator
    fallback = (tags.get("brand") or tags.get("operator") or "").strip()
    if fallback and len(fallback) >= 2:
        return fallback

    return ""


def query_overpass_once(south: float, west: float, north: float, east: float) -> tuple:
    """Interroge les miroirs Overpass pour une bbox. Retourne (elements, success)."""
    bbox = f"{south:.5f},{west:.5f},{north:.5f},{east:.5f}"
    query = f"""
[out:json][timeout:60];
(
  nwr["wheelchair"~"^(yes|designated|limited)$"]["name"]({bbox});
  nwr["toilets:wheelchair"="yes"]({bbox});
  nwr["ramp:wheelchair"="yes"]["name"]({bbox});
  nwr["changing_table:adult"="yes"]({bbox});
);
out center tags qt;
"""
    payload = urllib.parse.urlencode({"data": query}).encode("utf-8")
    headers = {
        "User-Agent": "AccesGrandMTL-WeeklyUpdater/2.0 (https://github.com)",
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
    }

    for endpoint in OVERPASS_ENDPOINTS:
        try:
            req = urllib.request.Request(endpoint, data=payload, headers=headers, method="POST")
            with urllib.request.urlopen(req, timeout=70) as resp:
                raw = resp.read().decode("utf-8")
                data = json.loads(raw)
                elements = data.get("elements", [])
                print(f"  [OK] {endpoint} -> {len(elements)} éléments bruts")
                return elements, True
        except Exception as exc:
            print(f"  [WARN] Échec sur {endpoint}: {exc}")
            time.sleep(2)
    return [], False


def fetch_overpass_bbox(south: float, west: float, north: float, east: float, depth: int = 0) -> tuple:
    """
    Récupère les éléments d'une bbox avec subdivision automatique en 4 quadrants
    en cas d'échec/timeout sur tous les miroirs (jusqu'à profondeur 1).
    Retourne (elements, fully_or_partially_succeeded, failed_bboxes).
    """
    elements, ok = query_overpass_once(south, west, north, east)
    if ok:
        return elements, True, []

    if depth >= 1:
        print(f"  [ERR] Échec définitif sur sous-zone ({south:.4f},{west:.4f},{north:.4f},{east:.4f})")
        return [], False, [(south, west, north, east)]

    print("  [RETRY] Subdivision automatique en 4 sous-rectangles...")
    mid_lat = (south + north) / 2.0
    mid_lng = (west + east) / 2.0
    quadrants = [
        (south, west, mid_lat, mid_lng),
        (south, mid_lng, mid_lat, east),
        (mid_lat, west, north, mid_lng),
        (mid_lat, mid_lng, north, east),
    ]
    all_elements = []
    any_ok = False
    failed_bboxes = []
    for qs, qw, qn, qe in quadrants:
        time.sleep(1.5)
        q_el, q_ok, q_failed = fetch_overpass_bbox(qs, qw, qn, qe, depth=depth + 1)
        all_elements.extend(q_el)
        if q_ok:
            any_ok = True
        failed_bboxes.extend(q_failed)
    return all_elements, any_ok, failed_bboxes


def normalize_existing_place(p: dict) -> dict:
    """Garantit que tout lieu (curated, csv ou ancien OSM) respecte les champs du schéma Place."""
    out = dict(p)
    out.setdefault("borough", "")
    out.setdefault("hours", "")
    acc = out.get("access_level") or "full"
    out["access_level"] = acc if acc in VALID_ACCESS else "full"
    out["features"] = sorted(set(out.get("features") or []) & VALID_FEATURES)
    return out


def load_curated() -> list:
    if not os.path.exists(CURATED_PATH):
        return []
    with open(CURATED_PATH, "r", encoding="utf-8") as f:
        return [normalize_existing_place(p) for p in json.load(f)]


def load_custom_csv() -> list:
    if not os.path.exists(CUSTOM_CSV_PATH):
        return []
    rows = []
    with open(CUSTOM_CSV_PATH, "r", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        for idx, r in enumerate(reader):
            name = (r.get("name") or "").strip()
            if not name or "Clinique Exemple" in name:
                continue
            try:
                lat = float(r.get("lat", ""))
                lng = float(r.get("lng", ""))
            except ValueError:
                continue
            if not in_bounds(lat, lng):
                continue
            feats = [x.strip() for x in (r.get("features") or "").split("|") if x.strip() in VALID_FEATURES]
            cat = (r.get("category") or "services").strip()
            if cat not in VALID_CATEGORIES:
                cat = "services"
            reg = (r.get("region") or "montreal").strip()
            if reg not in VALID_REGIONS:
                reg = infer_region(r.get("city", ""), lat, lng, "montreal")
            city = normalize_city(r.get("city") or "", reg)
            acc = (r.get("access_level") or "full").strip()
            if acc not in VALID_ACCESS:
                acc = "full"
            rows.append({
                "id": f"csv-{idx + 1}",
                "name": name,
                "category": cat,
                "region": reg,
                "city": city,
                "borough": (r.get("borough") or "").strip(),
                "address": (r.get("address") or "").strip(),
                "lat": round(lat, 6),
                "lng": round(lng, 6),
                "phone": (r.get("phone") or "").strip(),
                "website": (r.get("website") or "").strip(),
                "hours": clean_hours(r.get("hours") or ""),
                "access_level": acc,
                "features": sorted(set(feats)) or ["step_free"],
                "desc_fr": (r.get("desc_fr") or "Lieu ajouté par l'équipe.").strip(),
                "desc_en": (r.get("desc_en") or "Place added by team.").strip(),
                "source": "custom_csv",
                "verified": True,
            })
    return rows


def load_existing_osm_places(path: str) -> list:
    if not os.path.exists(path):
        return []
    try:
        with open(path, "r", encoding="utf-8") as f:
            doc = json.load(f)
        places = doc.get("places", []) if isinstance(doc, dict) else []
        valid = []
        for p in places:
            if p.get("source") != "openstreetmap":
                continue
            lat, lng = p.get("lat"), p.get("lng")
            if not isinstance(lat, (int, float)) or not isinstance(lng, (int, float)):
                continue
            if not in_bounds(float(lat), float(lng)):
                continue
            if p.get("category") not in VALID_CATEGORIES or p.get("region") not in VALID_REGIONS:
                continue
            if not p.get("name") or len(str(p.get("name")).strip()) < 2:
                continue
            valid.append(normalize_existing_place(p))
        return valid
    except Exception:
        return []


def point_in_any_bbox(lat: float, lng: float, bboxes: list) -> bool:
    for s, w, n, e in bboxes:
        if s <= lat <= n and w <= lng <= e:
            return True
    return False


class SpatialDeduplicator:
    """Index spatial rapide (grille ~200m) pour dédoublonner en O(N)."""

    def __init__(self) -> None:
        self._grid: dict = {}

    def _cell(self, lat: float, lng: float) -> tuple:
        return (int(lat * 500), int(lng * 500))

    def is_duplicate(self, name: str, lat: float, lng: float) -> bool:
        nn = normalize_text(name)
        gx, gy = self._cell(lat, lng)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for s_name, s_lat, s_lng in self._grid.get((gx + dx, gy + dy), ()):
                    dist = haversine_m(lat, lng, s_lat, s_lng)
                    if dist < 80 and (nn == s_name or (len(nn) >= 4 and (nn in s_name or s_name in nn))):
                        return True
                    if dist < 25 and len(nn) >= 6 and nn[:10] == s_name[:10]:
                        return True
        return False

    def add(self, name: str, lat: float, lng: float) -> None:
        cell = self._cell(lat, lng)
        self._grid.setdefault(cell, []).append((normalize_text(name), lat, lng))


def parse_args(argv=None):
    parser = argparse.ArgumentParser(
        description="Collecte maximale des lieux accessibles du Grand Montréal (OpenStreetMap + base vérifiée)."
    )
    parser.add_argument(
        "--output",
        default=OUTPUT_PATH,
        help="Chemin du fichier JSON de sortie (défaut : data/places.json).",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Exécute la collecte et affiche les statistiques sans écrire le fichier de sortie.",
    )
    parser.add_argument(
        "--max-sectors",
        type=int,
        default=None,
        help="Limite le nombre de secteurs Overpass interrogés (utile pour test rapide).",
    )
    return parser.parse_args(argv)


def main(argv=None):
    args = parse_args(argv)
    output_path = os.path.abspath(args.output)

    print("=== AccèsGrandMTL : Démarrage de la collecte maximale Grand Montréal ===")
    curated = load_curated()
    custom_rows = load_custom_csv()
    existing_osm = load_existing_osm_places(output_path) or load_existing_osm_places(OUTPUT_PATH)
    print(f"Base clinique vérifiée : {len(curated)} lieux")
    print(f"Ajouts CSV personnalisés : {len(custom_rows)} lieux")
    print(f"Lieux OSM existants (sauvegarde résiliente) : {len(existing_osm)} lieux")

    merged = []
    dedup = SpatialDeduplicator()
    seen_ids = set()

    for p in curated + custom_rows:
        if p["id"] in seen_ids:
            continue
        seen_ids.add(p["id"])
        merged.append(p)
        dedup.add(p["name"], p["lat"], p["lng"])

    sectors = REGIONS_BBOX[: args.max_sectors] if args.max_sectors is not None else REGIONS_BBOX
    osm_added = 0
    osm_preserved = 0
    seen_osm_keys = set()
    failed_bboxes = []

    for idx, (region_code, label, south, west, north, east) in enumerate(sectors, start=1):
        print(f"\n[{idx}/{len(sectors)}] Interrogation secteur : {label} ...")
        elements, _ok, sector_failed = fetch_overpass_bbox(south, west, north, east)
        failed_bboxes.extend(sector_failed)
        if idx < len(sectors):
            time.sleep(2.5)  # Politesse envers les serveurs Overpass

        for el in elements:
            osm_key = f"{el.get('type', 'n')}-{el.get('id')}"
            if osm_key in seen_osm_keys:
                continue
            seen_osm_keys.add(osm_key)

            tags = el.get("tags", {})
            if is_excluded_non_place(tags):
                continue

            lat = el.get("lat")
            lng = el.get("lon")
            if lat is None or lng is None:
                center = el.get("center") or {}
                lat = center.get("lat")
                lng = center.get("lon")
            if lat is None or lng is None:
                continue
            lat_f, lng_f = float(lat), float(lng)
            if not in_bounds(lat_f, lng_f):
                continue

            category = classify_category(tags)
            if not category or category not in VALID_CATEGORIES:
                continue

            raw_city = (tags.get("addr:city") or tags.get("addr:municipality") or "").strip()
            borough = extract_borough(tags)
            region = infer_region(raw_city or borough, lat_f, lng_f, region_code)
            city = normalize_city(raw_city, region)

            name = synthesize_name(tags, city, borough)
            if not name or len(name) < 2:
                continue

            if dedup.is_duplicate(name, lat_f, lng_f):
                continue

            pid = f"osm-{osm_key}"
            if pid in seen_ids:
                continue

            access_level = determine_access_level(tags)
            features = extract_features(tags, category, access_level)
            hours = clean_hours(tags.get("opening_hours", ""))
            desc_fr, desc_en = build_descriptions(tags, features, category, access_level, hours)

            website = (tags.get("website") or tags.get("contact:website") or "").strip()
            if website and not website.startswith(("http://", "https://")):
                website = "https://" + website
            phone = (tags.get("phone") or tags.get("contact:phone") or "").strip()

            place = {
                "id": pid,
                "name": name,
                "category": category,
                "region": region,
                "city": city,
                "borough": borough,
                "address": build_address(tags, city),
                "lat": round(lat_f, 6),
                "lng": round(lng_f, 6),
                "phone": phone,
                "website": website,
                "hours": hours,
                "access_level": access_level,
                "features": features,
                "desc_fr": desc_fr,
                "desc_en": desc_en,
                "source": "openstreetmap",
                "verified": False,
            }
            seen_ids.add(pid)
            merged.append(place)
            dedup.add(name, place["lat"], place["lng"])
            osm_added += 1

    # Persistance cumulative hebdomadaire : si un secteur Overpass a échoué, conserver les anciens lieux OSM de ce secteur
    if failed_bboxes and existing_osm:
        print(f"\nSecteurs en échec ({len(failed_bboxes)}) — préservation des lieux OSM existants concernés...")
        for old_p in existing_osm:
            if old_p["id"] in seen_ids:
                continue
            if not point_in_any_bbox(old_p["lat"], old_p["lng"], failed_bboxes):
                continue
            if dedup.is_duplicate(old_p["name"], old_p["lat"], old_p["lng"]):
                continue
            seen_ids.add(old_p["id"])
            merged.append(old_p)
            dedup.add(old_p["name"], old_p["lat"], old_p["lng"])
            osm_preserved += 1

    # Sécurité globale : si aucun lieu OSM n'a été récupéré (panne totale Overpass), conserver toute l'ancienne base OSM
    if osm_added == 0 and osm_preserved == 0 and existing_osm and args.max_sectors is None:
        print("Aucun nouveau lieu OSM récupéré (serveurs occupés) — préservation complète des lieux OSM existants.")
        for old_p in existing_osm:
            if old_p["id"] in seen_ids or dedup.is_duplicate(old_p["name"], old_p["lat"], old_p["lng"]):
                continue
            seen_ids.add(old_p["id"])
            merged.append(old_p)
            dedup.add(old_p["name"], old_p["lat"], old_p["lng"])
            osm_preserved += 1

    # Tri : lieux vérifiés d'abord, puis accès complet avant partiel, puis par nom
    merged.sort(
        key=lambda x: (
            0 if x.get("verified") else 1,
            0 if x.get("access_level", "full") == "full" else 1,
            normalize_text(x.get("name", "")),
        )
    )

    by_region = {r: 0 for r in ("montreal", "rive-sud", "rive-nord", "vaudreuil")}
    by_access_level = {"full": 0, "partial": 0}
    for p in merged:
        r = p.get("region", "montreal")
        by_region[r] = by_region.get(r, 0) + 1
        acc = p.get("access_level", "full")
        by_access_level[acc] = by_access_level.get(acc, 0) + 1

    osm_total = osm_added + osm_preserved
    payload = {
        "updated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "total_count": len(merged),
        "sources": {
            "curated": len(curated),
            "custom_csv": len(custom_rows),
            "openstreetmap": osm_total,
        },
        "by_region": by_region,
        "by_access_level": by_access_level,
        "places": merged,
    }

    print(f"\nTotal OSM ajoutés : {osm_added} (préservés après panne secteur : {osm_preserved})")
    print(f"Répartition régions : {by_region}")
    print(f"Répartition accessibilité : {by_access_level}")
    print(f"Total combiné : {len(merged)}")

    if args.dry_run:
        print("[DRY-RUN] Aucune écriture effectuée.")
        return

    parent = os.path.dirname(output_path)
    if parent:
        os.makedirs(parent, exist_ok=True)
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))

    print(f"[SUCCÈS] {output_path} mis à jour avec {len(merged)} lieux.")


if __name__ == "__main__":
    main()
