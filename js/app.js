// ============================================================================
// AccèsGrandMTL — Logique Carte, Recherche sans accents, Tiroir Détail & UX
// ============================================================================

const FALLBACK_I18N_FR = {
  all_cities: "Toutes les villes",
  access_all: "Tous niveaux",
  access_full: "100 % sans marche",
  access_partial: "Accès partiel",
  badge_full: "Accessible",
  badge_partial: "Accès partiel",
  sort_verified: "Tri : Vérifiés",
  sort_distance: "Tri : Proximité",
  sort_az: "Tri : A → Z",
  clear_search: "Effacer",
  street_view: "Street View",
  copy_address: "Copier l'adresse",
  copied_toast: "Adresse copiée !",
  share_place: "Partager ce lieu",
  link_copied_toast: "Lien copié !",
  hours_label: "Horaires",
  detail_close: "Fermer",
  locate_address_btn: "Localiser l'adresse",
  pick_on_map_btn: "Placer sur la carte",
  pick_on_map_hint: "Cliquez sur la carte pour placer l'épingle du lieu...",
  print_note_placeholder: "Note ou titre pour la fiche patient (optionnel)...",
  legend_title: "Légende"
};

const REGION_FALLBACKS = {
  montreal: "Montréal",
  "rive-sud": "Rive-Sud",
  "rive-nord": "Rive-Nord / Laval",
  vaudreuil: "Vaudreuil-Soulanges"
};

const REGION_CENTERS = {
  montreal: [45.5088, -73.5617],
  "rive-sud": [45.472, -73.47],
  "rive-nord": [45.565, -73.74],
  vaudreuil: [45.4005, -74.036]
};

const REGION_DEFAULT_CITY = {
  montreal: "Montréal",
  "rive-sud": "Longueuil",
  "rive-nord": "Laval",
  vaudreuil: "Vaudreuil-Dorion"
};

function safeReadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

// State
const state = {
  places: [],
  filtered: [],
  meta: { updated_at: null, sources: {} },
  lang: localStorage.getItem("agm_lang") || "fr",
  theme: localStorage.getItem("agm_theme") || "light",
  largeText: localStorage.getItem("agm_large") === "true",
  query: "",
  region: "all",
  city: "all",
  access: "all", // all | full | partial
  sort: "verified", // verified | distance | az
  categories: new Set(),
  features: new Set(),
  verifiedOnly: false,
  favOnly: false,
  favorites: new Set(safeReadJson("agm_favs", [])),
  localSuggestions: safeReadJson("agm_local_places", []),
  userLoc: null, // { lat, lng, label }
  radiusKm: 0,
  selectedId: null,
  renderLimit: 50,
  accCollapsed: true,
  filtersOpen: window.innerWidth > 900,
  printNote: "",
  suggestCoords: null, // { lat, lng, source: "geocode" | "map", city?: string }
  pickingOnMap: false
};

let map, tileLayer, clusterGroup, radiusCircle, userMarker;
let searchDebounceTimer = null;
let initialPlaceId = null;
let urlInitialized = false;
const markerById = new Map();
const pinIconCache = new Map();
const collatorCache = new Map();

function getCollator(locale) {
  let col = collatorCache.get(locale);
  if (!col) {
    col = new Intl.Collator(locale, { sensitivity: "base" });
    collatorCache.set(locale, col);
  }
  return col;
}

// ---------------------------------------------------------------------------
// Helpers (i18n, normalisation, sécurité, presse-papiers)
// ---------------------------------------------------------------------------

function t(key, fallback) {
  const hasI18n = typeof I18N !== "undefined" && I18N;
  const dict = hasI18n ? (I18N[state.lang] || I18N.fr || {}) : {};
  const frDict = hasI18n ? (I18N.fr || {}) : {};
  return dict[key] || frDict[key] || fallback || FALLBACK_I18N_FR[key] || key;
}

function catLabel(id) {
  const dict = (typeof I18N !== "undefined" && (I18N[state.lang] || I18N.fr)) || {};
  const frDict = (typeof I18N !== "undefined" && I18N.fr) || {};
  return (dict.cats && dict.cats[id]) || (frDict.cats && frDict.cats[id]) || id;
}

function featLabel(id) {
  const dict = (typeof I18N !== "undefined" && (I18N[state.lang] || I18N.fr)) || {};
  const frDict = (typeof I18N !== "undefined" && I18N.fr) || {};
  return (dict.feats && dict.feats[id]) || (frDict.feats && frDict.feats[id]) || id;
}

function regionLabel(id) {
  const dict = (typeof I18N !== "undefined" && (I18N[state.lang] || I18N.fr)) || {};
  const frDict = (typeof I18N !== "undefined" && I18N.fr) || {};
  return (dict.regions && dict.regions[id]) || (frDict.regions && frDict.regions[id]) || REGION_FALLBACKS[id] || id;
}

function normText(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function preparePlace(p) {
  p.access_level = p.access_level === "partial" ? "partial" : "full";
  p.hours = p.hours || "";
  p.borough = p.borough || "";
  p.city = p.city || "";
  p._searchNorm = normText([p.name, p.address, p.city, p.borough, p.desc_fr, p.desc_en].join(" "));
  p._dist = null;
  return p;
}

function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("show"), 2800);
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function escapeHtml(str) {
  return String(str || "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}

function safeUrl(raw) {
  if (!raw) return "";
  try {
    const u = new URL(String(raw).trim());
    if (u.protocol === "http:" || u.protocol === "https:") return u.href;
  } catch (_) {}
  return "";
}

function safeTel(raw) {
  return String(raw || "").replace(/[^0-9+\-().\s]/g, "").trim();
}

function truncateText(str, maxLen) {
  const s = String(str || "").trim();
  if (s.length <= maxLen) return s;
  return s.slice(0, maxLen - 1).trimEnd() + "…";
}

function getStreetViewUrl(p) {
  return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${encodeURIComponent(p.lat)},${encodeURIComponent(p.lng)}`;
}

function getDirectionsUrl(p) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(p.lat)},${encodeURIComponent(p.lng)}`;
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (_) {}
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch (_) {}
  document.body.removeChild(ta);
  return ok;
}

function updateClearSearchBtn() {
  const input = document.getElementById("searchInput");
  const btn = document.getElementById("clearSearchBtn");
  if (!input || !btn) return;
  const hasVal = input.value.length > 0;
  btn.hidden = !hasVal;
  btn.classList.toggle("visible", hasVal);
  btn.style.display = hasVal ? "" : "none";
}

function getPlaceById(id) {
  if (!id) return null;
  return state.filtered.find(x => x.id === id) || state.places.find(x => x.id === id) || null;
}

// ---------------------------------------------------------------------------
// Deep Linking (URLSearchParams)
// ---------------------------------------------------------------------------

function readUrlParams() {
  try {
    const params = new URLSearchParams(window.location.search);
    const validRegions = new Set(["all", "montreal", "rive-sud", "rive-nord", "vaudreuil"]);
    const reg = params.get("region");
    if (reg && validRegions.has(reg)) {
      state.region = reg;
      const regEl = document.getElementById("regionSelect");
      if (regEl) regEl.value = reg;
    }
    const city = params.get("city");
    if (city && city.trim()) {
      state.city = city.trim();
    }
    const catParam = params.get("cat");
    if (catParam) {
      const validCats = new Set(CATEGORIES.map(c => c.id));
      catParam.split(",").map(s => s.trim()).filter(s => validCats.has(s)).forEach(c => state.categories.add(c));
    }
    const access = params.get("access");
    if (access === "full" || access === "partial") {
      state.access = access;
      const accEl = document.getElementById("accessSelect");
      if (accEl) accEl.value = access;
    }
    const q = params.get("q");
    if (q) {
      state.query = q;
      const searchEl = document.getElementById("searchInput");
      if (searchEl) searchEl.value = q;
      updateClearSearchBtn();
    }
    const placeId = params.get("place");
    if (placeId && placeId.trim()) {
      initialPlaceId = placeId.trim();
    }
  } catch (_) {}
}

function syncUrlParams() {
  if (!urlInitialized) return;
  try {
    const params = new URLSearchParams();
    if (state.region && state.region !== "all") params.set("region", state.region);
    if (state.city && state.city !== "all") params.set("city", state.city);
    if (state.categories.size > 0) params.set("cat", [...state.categories].join(","));
    if (state.access && state.access !== "all") params.set("access", state.access);
    if (state.query && state.query.trim()) params.set("q", state.query.trim());
    if (state.selectedId) params.set("place", state.selectedId);
    const qs = params.toString();
    const nextUrl = window.location.pathname + (qs ? "?" + qs : "") + window.location.hash;
    window.history.replaceState(null, "", nextUrl);
  } catch (_) {}
}

function buildPlaceShareUrl(id) {
  try {
    const url = new URL(window.location.href);
    url.search = "";
    url.searchParams.set("place", id);
    return url.toString();
  } catch (_) {
    return `${window.location.origin || ""}${window.location.pathname}?place=${encodeURIComponent(id)}`;
  }
}

window.sharePlace = async function(id) {
  const p = getPlaceById(id);
  const shareUrl = buildPlaceShareUrl(id);
  const title = p ? `${p.name} — AccèsGrandMTL` : "AccèsGrandMTL";
  const text = p ? `${p.name} — ${p.address || p.city}\n${shareUrl}` : shareUrl;
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url: shareUrl });
      return;
    } catch (_) {}
  }
  await copyTextToClipboard(shareUrl);
  showToast(t("link_copied_toast", "Lien copié !"));
};

window.copyAddress = async function(id) {
  const p = getPlaceById(id);
  if (!p) return;
  const addr = p.address || p.city || "";
  if (!addr) return;
  await copyTextToClipboard(addr);
  showToast(t("copied_toast", "Adresse copiée !"));
};

// ---------------------------------------------------------------------------
// Map Init & Tiles
// ---------------------------------------------------------------------------

function initMap() {
  if (typeof L === "undefined") return;
  map = L.map("map", { zoomControl: true, maxZoom: 19, minZoom: 8 }).setView([45.515, -73.60], 11);
  applyTileLayer();
  clusterGroup = L.markerClusterGroup({
    chunkedLoading: true,
    maxClusterRadius: 50,
    disableClusteringAtZoom: 16
  });
  map.addLayer(clusterGroup);

  map.on("popupopen", e => {
    const container = e.popup && e.popup.getElement();
    if (!container) return;
    container.querySelectorAll("[data-popup-action]").forEach(btn => {
      btn.onclick = ev => {
        ev.preventDefault();
        ev.stopPropagation();
        const action = btn.getAttribute("data-popup-action");
        const pid = btn.getAttribute("data-place-id");
        if (action === "detail") openDetailDrawer(pid);
        else if (action === "fav") toggleFav(pid);
        else if (action === "share") sharePlace(pid);
      };
    });
  });
}

function applyTileLayer() {
  if (!map) return;
  if (tileLayer) map.removeLayer(tileLayer);
  tileLayer = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
    maxZoom: 19
  }).addTo(map);
}

function applyTheme() {
  document.documentElement.setAttribute("data-theme", state.theme);
  document.documentElement.setAttribute("data-large-text", state.largeText ? "true" : "false");
  localStorage.setItem("agm_theme", state.theme);
  localStorage.setItem("agm_large", state.largeText ? "true" : "false");
  const btn = document.getElementById("themeBtn");
  if (btn) {
    if (state.theme === "light") btn.innerHTML = `🌙 <span>${escapeHtml(t("theme_dark", "Sombre"))}</span>`;
    else if (state.theme === "dark") btn.innerHTML = `⚡ <span>${escapeHtml(t("theme_contrast", "Contraste"))}</span>`;
    else btn.innerHTML = `☀️ <span>${escapeHtml(t("theme_light", "Clair"))}</span>`;
  }
  const textBtn = document.getElementById("textSizeBtn");
  if (textBtn) {
    textBtn.classList.toggle("active", state.largeText);
    textBtn.setAttribute("aria-pressed", state.largeText ? "true" : "false");
  }
  applyTileLayer();
}

function updateRegionSelectLabels() {
  const ids = (typeof REGIONS !== "undefined" && Array.isArray(REGIONS))
    ? REGIONS.map(r => r.id)
    : ["montreal", "rive-sud", "rive-nord", "vaudreuil"];

  const regionSel = document.getElementById("regionSelect");
  if (regionSel) {
    const cur = state.region || "all";
    regionSel.innerHTML = [
      `<option value="all">${escapeHtml(t("all_regions", "Tout le Grand Montréal"))}</option>`,
      ...ids.map(id => `<option value="${escapeHtml(id)}">${escapeHtml(regionLabel(id))}</option>`)
    ].join("");
    regionSel.value = cur;
  }

  const sRegion = document.getElementById("sRegion");
  if (sRegion) {
    const curS = sRegion.value || "montreal";
    sRegion.innerHTML = ids.map(id => `<option value="${escapeHtml(id)}">${escapeHtml(regionLabel(id))}</option>`).join("");
    sRegion.value = ids.includes(curS) ? curS : "montreal";
  }
}

function renderMapLegend() {
  const body = document.getElementById("mapLegendBody");
  if (!body) return;
  const badgesHtml = `
    <div class="legend-item"><span class="badge badge-verified">✓ ${escapeHtml(t("verified_badge", "Vérifié"))}</span></div>
    <div class="legend-item"><span class="badge badge-full">♿ ${escapeHtml(t("badge_full", "Accessible"))}</span></div>
    <div class="legend-item"><span class="badge badge-partial">⚠️ ${escapeHtml(t("badge_partial", "Accès partiel"))}</span></div>
  `;
  const catsHtml = CATEGORIES.map(c =>
    `<div class="legend-item"><span class="legend-dot" style="background:${c.color};"></span><span>${c.icon} ${escapeHtml(catLabel(c.id))}</span></div>`
  ).join("");
  body.innerHTML = badgesHtml + catsHtml;
}

function applyLanguage() {
  localStorage.setItem("agm_lang", state.lang);
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";
  const langEl = document.getElementById("langSelect");
  if (langEl) langEl.value = state.lang;

  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.getAttribute("data-i18n");
    el.textContent = t(key);
  });

  const searchInput = document.getElementById("searchInput");
  if (searchInput) searchInput.placeholder = t("search_ph");
  const clearBtn = document.getElementById("clearSearchBtn");
  if (clearBtn) clearBtn.setAttribute("aria-label", t("clear_search", "Effacer"));
  const printNoteInput = document.getElementById("printNoteInput");
  if (printNoteInput) printNoteInput.placeholder = t("print_note_placeholder", "Note ou titre pour la fiche patient (optionnel)...");

  updateRegionSelectLabels();
  applyTheme();
  populateCitySelect();
  renderFilterChips();
  renderMapLegend();
  populateSuggestModal();
  renderResults();
  updatePrintBanner();

  const drawer = document.getElementById("detailDrawer");
  if (drawer && drawer.classList.contains("open") && state.selectedId) {
    renderDetailDrawer(state.selectedId);
  }
}

// ---------------------------------------------------------------------------
// Load ./data/places.json with graceful fallback
// ---------------------------------------------------------------------------

async function loadData() {
  const badge = document.getElementById("syncBadge");
  try {
    const resp = await fetch("./data/places.json?v=" + Math.floor(Date.now() / 3600000));
    if (!resp.ok) throw new Error("HTTP " + resp.status);
    const data = await resp.json();
    const list = Array.isArray(data) ? data : (data.places || []);
    state.places = [...state.localSuggestions, ...list].map(preparePlace);
    state.meta = {
      updated_at: data.updated_at || null,
      sources: data.sources || { total: list.length }
    };
    const dateStr = state.meta.updated_at
      ? new Date(state.meta.updated_at).toLocaleDateString(state.lang === "en" ? "en-CA" : "fr-CA")
      : "";
    if (badge) badge.textContent = `✓ ${state.places.length} lieux${dateStr ? " • MAJ " + dateStr : ""}`;
  } catch (_) {
    state.places = [...state.localSuggestions, ...FALLBACK_PLACES].map(preparePlace);
    state.meta = { updated_at: null, sources: { curated: FALLBACK_PLACES.length } };
    if (badge) badge.textContent = `✓ ${state.places.length} lieux (base locale)`;
  }

  updateFavCounter();
  applyFilters();

  urlInitialized = true;
  if (initialPlaceId) {
    const target = getPlaceById(initialPlaceId);
    if (target) {
      focusPlace(target.id);
    }
    initialPlaceId = null;
  }
  syncUrlParams();
}

// ---------------------------------------------------------------------------
// Dynamic City Filter, Category/Feature Chips, Filtering & Sorting
// ---------------------------------------------------------------------------

function populateCitySelect() {
  const sel = document.getElementById("citySelect");
  if (!sel) return;

  const counts = new Map();
  for (const p of state.places) {
    if (state.region !== "all" && p.region !== state.region) continue;
    const city = (p.city || "").trim();
    if (!city) continue;
    counts.set(city, (counts.get(city) || 0) + 1);
  }

  // Preserve chosen city if it still exists (also support accent-insensitive URL ?city=montreal)
  if (state.places.length > 0 && state.city !== "all" && !counts.has(state.city)) {
    const targetNorm = normText(state.city);
    let matched = null;
    for (const cityName of counts.keys()) {
      if (normText(cityName) === targetNorm) {
        matched = cityName;
        break;
      }
    }
    state.city = matched || "all";
  }

  const col = getCollator(state.lang === "en" ? "en" : "fr");
  const sortedCities = [...counts.keys()].sort((a, b) => col.compare(a, b));

  sel.innerHTML = [
    `<option value="all">${escapeHtml(t("all_cities", "Toutes les villes"))}</option>`,
    ...sortedCities.map(city => `<option value="${escapeHtml(city)}">${escapeHtml(city)} (${counts.get(city)})</option>`)
  ].join("");
  if (state.places.length > 0) sel.value = state.city;
}

function renderFilterChips() {
  const counts = {};
  for (const p of state.places) {
    if (state.region !== "all" && p.region !== state.region) continue;
    if (state.city !== "all" && p.city !== state.city) continue;
    counts[p.category] = (counts[p.category] || 0) + 1;
  }

  const catContainer = document.getElementById("categoryChips");
  if (catContainer) {
    catContainer.innerHTML = CATEGORIES.map(c => {
      const isActive = state.categories.has(c.id);
      return `<button type="button" class="chip ${isActive ? "active" : ""}" data-cat="${c.id}" aria-pressed="${isActive ? "true" : "false"}">${c.icon} ${escapeHtml(catLabel(c.id))} <span class="cnt">(${counts[c.id] || 0})</span></button>`;
    }).join("");
    catContainer.querySelectorAll(".chip").forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.cat;
        state.categories.has(id) ? state.categories.delete(id) : state.categories.add(id);
        state.renderLimit = 50;
        applyFilters();
      };
    });
  }

  const featContainer = document.getElementById("featureChips");
  if (featContainer) {
    featContainer.style.display = state.accCollapsed ? "none" : "flex";
    featContainer.innerHTML = FEATURES.map(f => {
      const isActive = state.features.has(f.id);
      return `<button type="button" class="chip ${isActive ? "active" : ""}" data-feat="${f.id}" aria-pressed="${isActive ? "true" : "false"}">${f.icon} ${escapeHtml(featLabel(f.id))}</button>`;
    }).join("");
    featContainer.querySelectorAll(".chip").forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.feat;
        state.features.has(id) ? state.features.delete(id) : state.features.add(id);
        state.renderLimit = 50;
        applyFilters();
      };
    });
  }
}

function applyFilters() {
  populateCitySelect();

  const rawQ = state.query.trim();
  const qNorm = normText(rawQ);
  const isPostalQuery = /^[hj]\d[a-z]/i.test(rawQ.replace(/\s+/g, ""));
  const qTokens = qNorm ? qNorm.split(/\s+/).filter(Boolean) : [];
  const hasUserLoc = Boolean(state.userLoc);
  const hasRadius = hasUserLoc && state.radiusKm > 0;
  const reqFeatures = state.features.size > 0 ? [...state.features] : null;

  const list = [];
  for (let i = 0; i < state.places.length; i++) {
    const p = state.places[i];
    if (state.region !== "all" && p.region !== state.region) continue;
    if (state.city !== "all" && p.city !== state.city) continue;
    if (state.access !== "all" && p.access_level !== state.access) continue;
    if (state.verifiedOnly && !p.verified) continue;
    if (state.favOnly && !state.favorites.has(p.id)) continue;
    if (state.categories.size > 0 && !state.categories.has(p.category)) continue;

    if (reqFeatures) {
      const pf = p.features || [];
      let allMatch = true;
      for (let j = 0; j < reqFeatures.length; j++) {
        if (!pf.includes(reqFeatures[j])) { allMatch = false; break; }
      }
      if (!allMatch) continue;
    }

    if (qTokens.length > 0 && !isPostalQuery) {
      const hay = p._searchNorm || "";
      let allTok = true;
      for (let j = 0; j < qTokens.length; j++) {
        if (!hay.includes(qTokens[j])) { allTok = false; break; }
      }
      if (!allTok) continue;
    }

    if (hasUserLoc) {
      const d = haversineKm(state.userLoc.lat, state.userLoc.lng, p.lat, p.lng);
      p._dist = d;
      if (hasRadius && d > state.radiusKm) continue;
    } else {
      p._dist = null;
    }

    list.push(p);
  }

  const col = getCollator(state.lang === "en" ? "en" : "fr");
  if (state.sort === "distance" && hasUserLoc) {
    list.sort((a, b) => (a._dist - b._dist) || col.compare(a.name, b.name));
  } else if (state.sort === "az") {
    list.sort((a, b) => col.compare(a.name, b.name));
  } else {
    // verified first, then A -> Z
    list.sort((a, b) => ((b.verified ? 1 : 0) - (a.verified ? 1 : 0)) || col.compare(a.name, b.name));
  }

  state.filtered = list;
  updateActiveFiltersBadge();
  renderFilterChips();
  renderResults();
  renderMapMarkers();
  updatePrintBanner();
  syncUrlParams();
}

function updateActiveFiltersBadge() {
  let count = 0;
  if (state.region !== "all") count++;
  if (state.city !== "all") count++;
  if (state.access !== "all") count++;
  if (state.verifiedOnly) count++;
  if (state.radiusKm > 0) count++;
  if (state.sort !== "verified") count++;
  count += state.features.size;
  const badge = document.getElementById("activeFiltersBadge");
  const btn = document.getElementById("toggleFiltersBtn");
  if (badge) {
    badge.textContent = String(count);
    badge.hidden = count === 0;
  }
  if (btn) {
    btn.classList.toggle("active", state.filtersOpen || count > 0);
  }
}

function setFiltersOpen(open) {
  state.filtersOpen = Boolean(open);
  const panel = document.getElementById("filtersPanel");
  const btn = document.getElementById("toggleFiltersBtn");
  if (panel) panel.classList.toggle("open", state.filtersOpen);
  if (btn) btn.setAttribute("aria-expanded", state.filtersOpen ? "true" : "false");
  updateActiveFiltersBadge();
}

function setMobileMenuOpen(open) {
  const actions = document.getElementById("headerActions");
  const btn = document.getElementById("mobileMenuBtn");
  if (!actions || !btn) return;
  actions.classList.toggle("mobile-open", Boolean(open));
  btn.setAttribute("aria-expanded", open ? "true" : "false");
}

// ---------------------------------------------------------------------------
// Results List Rendering
// ---------------------------------------------------------------------------

function buildPlaceLocationLine(p) {
  const parts = [];
  if (p.city) parts.push(p.borough ? `${p.city} (${p.borough})` : p.city);
  else if (p.borough) parts.push(p.borough);
  if (p.address) parts.push(p.address);
  return parts.join(" • ");
}

function renderResults() {
  const countEl = document.getElementById("resultsCount");
  if (countEl) countEl.textContent = `${state.filtered.length} ${t("places_found")}`;

  const geoNote = document.getElementById("activeGeoNote");
  if (geoNote) {
    if (state.userLoc) {
      geoNote.innerHTML = `📍 ${escapeHtml(state.userLoc.label)} ${state.radiusKm ? `(≤ ${state.radiusKm} km)` : ""} <button type="button" class="filter-toggle-btn" onclick="clearUserLoc()" aria-label="${escapeHtml(t("clear_search", "Effacer"))}">✕</button>`;
    } else {
      geoNote.textContent = "";
    }
  }

  const listEl = document.getElementById("resultsList");
  if (!listEl) return;

  if (state.filtered.length === 0) {
    listEl.innerHTML = `<div class="card" style="text-align:center; padding:24px;">${escapeHtml(t("no_results"))}</div>`;
    return;
  }

  const slice = state.filtered.slice(0, state.renderLimit);
  const catMap = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));
  const featMap = Object.fromEntries(FEATURES.map(f => [f.id, f]));

  const html = slice.map(p => {
    const c = catMap[p.category] || { icon: "📍", color: "#0f766e" };
    const isFav = state.favorites.has(p.id);
    const desc = state.lang === "en" ? (p.desc_en || p.desc_fr) : (p.desc_fr || p.desc_en);
    const gmapsUrl = getDirectionsUrl(p);
    const streetViewUrl = getStreetViewUrl(p);
    const cleanWeb = safeUrl(p.website);
    const cleanTel = safeTel(p.phone);
    const locLine = buildPlaceLocationLine(p);

    const featHtml = (p.features || []).map(fid => {
      const f = featMap[fid];
      return f ? `<span class="feat-tag">${f.icon} ${escapeHtml(featLabel(fid))}</span>` : "";
    }).join("");

    const verifiedBadge = p.verified
      ? `<span class="badge badge-verified">✓ ${escapeHtml(t("verified_badge", "Vérifié"))}</span>`
      : `<span class="badge badge-osm">${escapeHtml(t("osm_badge", "OpenStreetMap"))}</span>`;

    const levelBadge = p.access_level === "partial"
      ? `<span class="badge badge-partial">⚠️ ${escapeHtml(t("badge_partial", "Accès partiel"))}</span>`
      : `<span class="badge badge-full">♿ ${escapeHtml(t("badge_full", "Accessible"))}</span>`;

    return `
      <article class="card ${state.selectedId === p.id ? "selected" : ""}" data-id="${escapeHtml(p.id)}" tabindex="0">
        <div class="card-top">
          <h3 class="card-title">${c.icon} ${escapeHtml(p.name)}</h3>
          <button type="button" class="fav-btn ${isFav ? "is-fav" : ""}" data-action="fav" data-id="${escapeHtml(p.id)}" aria-label="${escapeHtml(t("favorites", "Favoris"))}" aria-pressed="${isFav ? "true" : "false"}">${isFav ? "❤️" : "🤍"}</button>
        </div>
        <div class="card-meta">
          <span class="badge">${escapeHtml(catLabel(p.category))}</span>
          ${verifiedBadge}
          ${levelBadge}
          ${p._dist !== null ? `<span class="badge badge-dist">${p._dist.toFixed(1)} km</span>` : ""}
          ${p.hours ? `<span class="badge">🕒 ${escapeHtml(truncateText(p.hours, 42))}</span>` : ""}
          ${locLine ? `<span>${escapeHtml(locLine)}</span>` : ""}
        </div>
        <p class="card-desc">${escapeHtml(desc)}</p>
        <div class="feat-tags">${featHtml}</div>
        <div class="card-footer">
          <div class="card-links">
            <a class="card-action-btn" href="${gmapsUrl}" target="_blank" rel="noopener noreferrer">🧭 ${escapeHtml(t("directions", "Itinéraire"))}</a>
            <a class="card-action-btn" href="${streetViewUrl}" target="_blank" rel="noopener noreferrer">🛣️ ${escapeHtml(t("street_view", "Street View"))}</a>
            ${cleanTel ? `<a class="card-action-btn" href="tel:${escapeHtml(cleanTel)}">📞 ${escapeHtml(p.phone)}</a>` : ""}
            ${cleanWeb ? `<a class="card-action-btn" href="${escapeHtml(cleanWeb)}" target="_blank" rel="noopener noreferrer">🌐 ${escapeHtml(t("website_lbl", "Site web"))}</a>` : ""}
            <button type="button" class="card-action-btn" data-action="share" data-id="${escapeHtml(p.id)}">🔗 ${escapeHtml(t("share_place", "Partager ce lieu"))}</button>
          </div>
        </div>
      </article>
    `;
  }).join("");

  const remaining = state.filtered.length - slice.length;
  const loadMoreHtml = remaining > 0
    ? `<div class="load-more-wrap" style="text-align:center; padding:8px;"><button type="button" class="btn btn-primary" id="loadMoreBtn">${escapeHtml(t("load_more"))} (+${Math.min(60, remaining)} / ${remaining})</button></div>`
    : "";

  listEl.innerHTML = html + loadMoreHtml;

  const moreBtn = document.getElementById("loadMoreBtn");
  if (moreBtn) {
    moreBtn.onclick = () => {
      state.renderLimit += 60;
      renderResults();
    };
  }
}

// ---------------------------------------------------------------------------
// Detail Drawer (.detail-drawer)
// ---------------------------------------------------------------------------

function renderDetailDrawer(id) {
  const drawer = document.getElementById("detailDrawer");
  const p = getPlaceById(id);
  if (!drawer || !p) return;

  const catMap = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));
  const featMap = Object.fromEntries(FEATURES.map(f => [f.id, f]));
  const c = catMap[p.category] || { icon: "📍", color: "#0f766e" };
  const isFav = state.favorites.has(p.id);
  const desc = state.lang === "en" ? (p.desc_en || p.desc_fr) : (p.desc_fr || p.desc_en);
  const gmapsUrl = getDirectionsUrl(p);
  const streetViewUrl = getStreetViewUrl(p);
  const cleanWeb = safeUrl(p.website);
  const cleanTel = safeTel(p.phone);

  const verifiedBadge = p.verified
    ? `<span class="badge badge-verified">✓ ${escapeHtml(t("verified_badge", "Vérifié"))}</span>`
    : `<span class="badge badge-osm">${escapeHtml(t("osm_badge", "OpenStreetMap"))}</span>`;

  const levelBadge = p.access_level === "partial"
    ? `<span class="badge badge-partial">⚠️ ${escapeHtml(t("badge_partial", "Accès partiel"))}</span>`
    : `<span class="badge badge-full">♿ ${escapeHtml(t("badge_full", "Accessible"))}</span>`;

  const featListHtml = (p.features || []).map(fid => {
    const f = featMap[fid];
    return f ? `<span class="feat-tag">${f.icon} ${escapeHtml(featLabel(fid))}</span>` : "";
  }).join("");

  const seenLocParts = new Set();
  const regionCityLine = [regionLabel(p.region), p.city, p.borough].filter(part => {
    if (!part) return false;
    const key = normText(part);
    if (seenLocParts.has(key)) return false;
    seenLocParts.add(key);
    return true;
  }).join(" • ");

  drawer.innerHTML = `
    <div class="detail-header">
      <div class="detail-title-wrap">
        <h2 class="detail-title">${c.icon} ${escapeHtml(p.name)}</h2>
        ${regionCityLine ? `<div class="detail-subtitle">${escapeHtml(regionCityLine)}</div>` : ""}
      </div>
      <div class="detail-header-btns">
        <button type="button" class="fav-btn ${isFav ? "is-fav" : ""}" data-drawer-action="fav" data-id="${escapeHtml(p.id)}" aria-label="${escapeHtml(t("favorites", "Favoris"))}" aria-pressed="${isFav ? "true" : "false"}">${isFav ? "❤️" : "🤍"}</button>
        <button type="button" class="btn detail-close" data-drawer-action="close" aria-label="${escapeHtml(t("detail_close", "Fermer"))}">✕</button>
      </div>
    </div>
    <div class="detail-body">
      <div class="card-meta">
        <span class="badge">${c.icon} ${escapeHtml(catLabel(p.category))}</span>
        ${verifiedBadge}
        ${levelBadge}
        ${p._dist !== null ? `<span class="badge badge-dist">${p._dist.toFixed(1)} km</span>` : ""}
      </div>

      <div class="detail-address-row">
        <div><strong>📍</strong> ${escapeHtml(p.address || p.city || "")}</div>
        ${(p.address || p.city) ? `<button type="button" class="card-action-btn" data-drawer-action="copy-address" data-id="${escapeHtml(p.id)}">📋 ${escapeHtml(t("copy_address", "Copier l'adresse"))}</button>` : ""}
      </div>

      ${p.hours ? `<div class="detail-hours"><strong>🕒 ${escapeHtml(t("hours_label", "Horaires"))} :</strong> ${escapeHtml(p.hours)}</div>` : ""}

      <p class="detail-desc">${escapeHtml(desc)}</p>

      ${featListHtml ? `
        <div class="detail-features">
          <div class="section-label"><span>${escapeHtml(t("accessibility_label"))}</span></div>
          <div class="feat-tags">${featListHtml}</div>
        </div>
      ` : ""}

      <div class="detail-actions">
        <a class="card-action-btn" href="${gmapsUrl}" target="_blank" rel="noopener noreferrer">🧭 ${escapeHtml(t("directions", "Itinéraire"))}</a>
        <a class="card-action-btn" href="${streetViewUrl}" target="_blank" rel="noopener noreferrer">🛣️ ${escapeHtml(t("street_view", "Street View"))}</a>
        ${cleanTel ? `<a class="card-action-btn" href="tel:${escapeHtml(cleanTel)}">📞 ${escapeHtml(p.phone)}</a>` : ""}
        ${cleanWeb ? `<a class="card-action-btn" href="${escapeHtml(cleanWeb)}" target="_blank" rel="noopener noreferrer">🌐 ${escapeHtml(t("website_lbl", "Site web"))}</a>` : ""}
        <button type="button" class="card-action-btn" data-drawer-action="share" data-id="${escapeHtml(p.id)}">🔗 ${escapeHtml(t("share_place", "Partager ce lieu"))}</button>
      </div>
    </div>
  `;
}

function updateSelectedCardHighlight() {
  const listEl = document.getElementById("resultsList");
  if (!listEl) return;
  listEl.querySelectorAll(".card[data-id]").forEach(el => {
    el.classList.toggle("selected", el.dataset.id === state.selectedId);
  });
}

window.openDetailDrawer = function(id) {
  const p = getPlaceById(id);
  const drawer = document.getElementById("detailDrawer");
  if (!p || !drawer) return;
  state.selectedId = p.id;
  updateSelectedCardHighlight();
  renderDetailDrawer(p.id);
  drawer.classList.add("open");
  drawer.setAttribute("aria-hidden", "false");
  syncUrlParams();
};

window.closeDetailDrawer = function() {
  const drawer = document.getElementById("detailDrawer");
  if (drawer) {
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
  }
  state.selectedId = null;
  updateSelectedCardHighlight();
  syncUrlParams();
};

// ---------------------------------------------------------------------------
// Map Markers (Cached Icons + Lazy Popups for 3,000–8,000+ places)
// ---------------------------------------------------------------------------

function getPinIcon(catObj, accessLevel) {
  const key = `${catObj.id}:${accessLevel}`;
  let icon = pinIconCache.get(key);
  if (icon) return icon;
  const borderStyle = accessLevel === "partial" ? "2px dashed #fde047" : "2px solid #fff";
  icon = L.divIcon({
    className: "custom-pin",
    html: `<div style="background:${catObj.color}; color:#fff; width:30px; height:30px; border-radius:50%; display:grid; place-items:center; font-size:14px; border:${borderStyle}; box-shadow:0 2px 6px rgba(0,0,0,0.35);">${catObj.icon}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -14]
  });
  pinIconCache.set(key, icon);
  return icon;
}

function buildPopupHtml(p) {
  const catMap = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));
  const c = catMap[p.category] || { icon: "📍", color: "#0f766e" };
  const desc = state.lang === "en" ? (p.desc_en || p.desc_fr) : (p.desc_fr || p.desc_en);
  const gmaps = getDirectionsUrl(p);
  const streetView = getStreetViewUrl(p);
  const cleanWeb = safeUrl(p.website);
  const feats = (p.features || []).map(f => featLabel(f)).join(" • ");
  const isFav = state.favorites.has(p.id);

  return `
    <div style="min-width:220px; max-width:280px;">
      <strong>${c.icon} ${escapeHtml(p.name)}</strong><br/>
      <small style="opacity:0.8">${escapeHtml(p.address || p.city)}</small>
      ${p.hours ? `<div style="font-size:11.5px; margin-top:4px;">🕒 ${escapeHtml(truncateText(p.hours, 60))}</div>` : ""}
      <p style="margin:6px 0; font-size:12.5px;">${escapeHtml(truncateText(desc, 160))}</p>
      ${feats ? `<div style="font-size:11.5px; opacity:0.85; margin-bottom:6px;">♿ ${escapeHtml(feats)}</div>` : ""}
      <div style="display:flex; gap:8px; flex-wrap:wrap; font-size:12.5px; font-weight:600; align-items:center;">
        <button type="button" class="filter-toggle-btn" data-popup-action="detail" data-place-id="${escapeHtml(p.id)}">📄 ${escapeHtml(t("details_btn", "Fiche complète"))}</button>
        <a class="card-action-btn" href="${gmaps}" target="_blank" rel="noopener noreferrer">🧭 ${escapeHtml(t("directions", "Itinéraire"))}</a>
        <a class="card-action-btn" href="${streetView}" target="_blank" rel="noopener noreferrer">🛣️ ${escapeHtml(t("street_view", "Street View"))}</a>
        ${cleanWeb ? `<a class="card-action-btn" href="${escapeHtml(cleanWeb)}" target="_blank" rel="noopener noreferrer">🌐 ${escapeHtml(t("website_lbl", "Site web"))}</a>` : ""}
        <button type="button" class="filter-toggle-btn" data-popup-action="fav" data-place-id="${escapeHtml(p.id)}" aria-label="${escapeHtml(t("favorites", "Favoris"))}" aria-pressed="${isFav ? "true" : "false"}">${isFav ? "❤️" : "🤍"}</button>
      </div>
    </div>
  `;
}

function renderMapMarkers() {
  if (!clusterGroup) return;
  clusterGroup.clearLayers();
  markerById.clear();

  const catMap = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));
  const markers = new Array(state.filtered.length);

  for (let i = 0; i < state.filtered.length; i++) {
    const p = state.filtered[i];
    const c = catMap[p.category] || { id: "default", icon: "📍", color: "#0f766e" };
    const m = L.marker([p.lat, p.lng], {
      icon: getPinIcon(c, p.access_level),
      title: p.name
    });
    m.bindPopup(() => buildPopupHtml(p));
    m.on("click", () => {
      if (!state.pickingOnMap) {
        openDetailDrawer(p.id);
      }
    });
    markerById.set(p.id, m);
    markers[i] = m;
  }
  clusterGroup.addLayers(markers);

  if (radiusCircle) { map.removeLayer(radiusCircle); radiusCircle = null; }
  if (userMarker) { map.removeLayer(userMarker); userMarker = null; }
  if (state.userLoc) {
    userMarker = L.circleMarker([state.userLoc.lat, state.userLoc.lng], {
      radius: 8, fillColor: "#2563eb", color: "#fff", weight: 3, fillOpacity: 1
    }).addTo(map).bindPopup(`📍 ${escapeHtml(state.userLoc.label)}`);
    if (state.radiusKm > 0) {
      radiusCircle = L.circle([state.userLoc.lat, state.userLoc.lng], {
        radius: state.radiusKm * 1000, color: "#0f766e", weight: 2, fillOpacity: 0.08
      }).addTo(map);
    }
  }
}

function focusPlace(id) {
  const p = getPlaceById(id);
  if (!p) return;
  openDetailDrawer(p.id);
  const m = markerById.get(p.id);
  if (window.innerWidth <= 900) setMobileView("map");
  setTimeout(() => {
    if (!map) return;
    map.invalidateSize();
    if (m) {
      clusterGroup.zoomToShowLayer(m, () => {
        map.setView([p.lat, p.lng], Math.max(map.getZoom(), 15));
        m.openPopup();
      });
    } else {
      map.setView([p.lat, p.lng], 15);
    }
  }, 60);
}

// ---------------------------------------------------------------------------
// Favorites & Geolocation
// ---------------------------------------------------------------------------

window.toggleFav = function(id) {
  if (state.favorites.has(id)) state.favorites.delete(id);
  else state.favorites.add(id);
  localStorage.setItem("agm_favs", JSON.stringify([...state.favorites]));
  updateFavCounter();
  applyFilters();
  const drawer = document.getElementById("detailDrawer");
  if (drawer && drawer.classList.contains("open") && state.selectedId === id) {
    renderDetailDrawer(id);
  }
};

function updateFavCounter() {
  const cnt = document.getElementById("favCount");
  if (cnt) cnt.textContent = state.favorites.size;
  const mobCnt = document.getElementById("mobFavCount");
  if (mobCnt) mobCnt.textContent = state.favorites.size;
  const btn = document.getElementById("favFilterBtn");
  if (btn) {
    btn.classList.toggle("active", state.favOnly);
    btn.setAttribute("aria-pressed", state.favOnly ? "true" : "false");
  }
  const mobBtn = document.getElementById("mobFavBtn");
  if (mobBtn) {
    mobBtn.classList.toggle("active", state.favOnly);
    mobBtn.setAttribute("aria-pressed", state.favOnly ? "true" : "false");
  }
}

window.clearUserLoc = function() {
  state.userLoc = null;
  state.radiusKm = 0;
  const radEl = document.getElementById("radiusSelect");
  if (radEl) radEl.value = "0";
  if (state.sort === "distance") {
    state.sort = "verified";
    const sortEl = document.getElementById("sortSelect");
    if (sortEl) sortEl.value = "verified";
  }
  applyFilters();
};

function extractFsaFromText(raw) {
  const match = String(raw || "").toUpperCase().match(/\b([HJ]\d[A-Z])(?:\s?\d[A-Z]\d)?\b/);
  return match ? match[1] : null;
}

async function geocodeAddressCoords(rawAddress) {
  const raw = String(rawAddress || "").trim();
  if (!raw) return null;

  const compact = raw.toUpperCase().replace(/\s+/g, "");
  const isPurePostal = /^[HJ]\d[A-Z](\d[A-Z]\d)?$/.test(compact);
  if (isPurePostal && typeof POSTAL_FSA !== "undefined" && POSTAL_FSA[compact.slice(0, 3)]) {
    const [lat, lng] = POSTAL_FSA[compact.slice(0, 3)];
    return { lat, lng, label: compact.slice(0, 3) };
  }

  try {
    const query = /qu[eé]bec|canada/i.test(raw) ? raw : `${raw}, Quebec, Canada`;
    const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=1&countrycodes=ca&q=${encodeURIComponent(query)}`;
    const res = await fetch(url);
    if (res.ok) {
      const arr = await res.json();
      if (arr && arr.length > 0) {
        const lat = parseFloat(arr[0].lat);
        const lng = parseFloat(arr[0].lon);
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          const addr = arr[0].address || {};
          const city = addr.city || addr.town || addr.municipality || addr.village || "";
          return { lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)), city, label: raw };
        }
      }
    }
  } catch (_) {}

  // Fallback to embedded postal FSA if address contains a Greater Montreal postal code
  const fsa = extractFsaFromText(raw);
  if (fsa && typeof POSTAL_FSA !== "undefined" && POSTAL_FSA[fsa]) {
    const [lat, lng] = POSTAL_FSA[fsa];
    return { lat, lng, label: fsa };
  }
  return null;
}

async function geocodeInput() {
  const input = document.getElementById("searchInput");
  const raw = input ? input.value.trim() : "";
  if (!raw) return;

  const compact = raw.toUpperCase().replace(/\s+/g, "");
  const fsa = compact.slice(0, 3);
  if (/^[HJ]\d[A-Z]/.test(compact) && typeof POSTAL_FSA !== "undefined" && POSTAL_FSA[fsa]) {
    const [lat, lng] = POSTAL_FSA[fsa];
    state.userLoc = { lat, lng, label: fsa };
    if (state.radiusKm === 0) {
      state.radiusKm = 5;
      document.getElementById("radiusSelect").value = "5";
    }
    state.sort = "distance";
    const sortEl = document.getElementById("sortSelect");
    if (sortEl) sortEl.value = "distance";
    state.query = "";
    if (input) input.value = "";
    updateClearSearchBtn();
    applyFilters();
    map.setView([lat, lng], 13);
    showToast(`📍 Zone ${fsa} localisée (≤ ${state.radiusKm} km)`);
    return;
  }

  showToast("🔍 Recherche de l'adresse...");
  const geo = await geocodeAddressCoords(raw);
  if (geo) {
    state.userLoc = { lat: geo.lat, lng: geo.lng, label: raw };
    if (state.radiusKm === 0) {
      state.radiusKm = 5;
      document.getElementById("radiusSelect").value = "5";
    }
    state.sort = "distance";
    const sortEl = document.getElementById("sortSelect");
    if (sortEl) sortEl.value = "distance";
    state.query = "";
    if (input) input.value = "";
    updateClearSearchBtn();
    applyFilters();
    map.setView([geo.lat, geo.lng], 13);
    showToast(`📍 Adresse trouvée : ${raw}`);
  } else {
    state.query = raw;
    applyFilters();
  }
}

function locateMe() {
  if (!navigator.geolocation) {
    showToast("Géolocalisation non disponible — centrage sur Montréal.");
    state.userLoc = { lat: 45.5088, lng: -73.5617, label: "Montréal (centre)" };
    state.sort = "distance";
    const sortEl = document.getElementById("sortSelect");
    if (sortEl) sortEl.value = "distance";
    applyFilters();
    return;
  }
  showToast("📍 Localisation en cours...");
  navigator.geolocation.getCurrentPosition(
    pos => {
      state.userLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude, label: t("my_location") };
      if (state.radiusKm === 0) {
        state.radiusKm = 5;
        document.getElementById("radiusSelect").value = "5";
      }
      state.sort = "distance";
      const sortEl = document.getElementById("sortSelect");
      if (sortEl) sortEl.value = "distance";
      applyFilters();
      map.setView([state.userLoc.lat, state.userLoc.lng], 13);
      showToast("📍 Position détectée !");
    },
    () => {
      state.userLoc = { lat: 45.5088, lng: -73.5617, label: "Montréal (centre)" };
      state.sort = "distance";
      const sortEl = document.getElementById("sortSelect");
      if (sortEl) sortEl.value = "distance";
      applyFilters();
      map.setView([45.5088, -73.5617], 12);
      showToast("Position refusée — centrage sur le centre-ville de Montréal.");
    },
    { timeout: 8000 }
  );
}

function setMobileView(view) {
  const ws = document.getElementById("workspace");
  if (!ws) return;
  ws.classList.toggle("mobile-list", view === "list");
  ws.classList.toggle("mobile-map", view === "map");
  const listBtn = document.getElementById("mobListBtn");
  const mapBtn = document.getElementById("mobMapBtn");
  if (listBtn) listBtn.classList.toggle("btn-primary", view === "list");
  if (mapBtn) mapBtn.classList.toggle("btn-primary", view === "map");
  if (view === "map" && map) setTimeout(() => map.invalidateSize(), 80);
}

// ---------------------------------------------------------------------------
// Print Patient Sheet
// ---------------------------------------------------------------------------

function updatePrintBanner() {
  const noteEl = document.getElementById("printCustomNote");
  const metaEl = document.getElementById("printMeta");
  if (noteEl) {
    const trimmed = (state.printNote || "").trim();
    noteEl.textContent = trimmed;
    noteEl.style.display = trimmed ? "" : "none";
  }
  if (metaEl) {
    const locale = state.lang === "en" ? "en-CA" : "fr-CA";
    const today = new Date().toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" });
    const parts = [today, `${state.filtered.length} ${t("places_found")}`];
    if (state.region !== "all") parts.push(regionLabel(state.region));
    if (state.city !== "all") parts.push(state.city);
    if (state.access === "full") parts.push(t("access_full", "100 % sans marche"));
    else if (state.access === "partial") parts.push(t("access_partial", "Accès partiel"));
    if (state.categories.size > 0) parts.push([...state.categories].map(c => catLabel(c)).join(", "));
    if (state.verifiedOnly) parts.push(t("verified_only", "Vérifiés"));
    if (state.favOnly) parts.push(t("favorites", "Favoris"));
    if (state.query.trim()) parts.push(`« ${state.query.trim()} »`);
    metaEl.textContent = parts.join(" • ");
  }
}

// ---------------------------------------------------------------------------
// Modals & Suggest Place (with Geocoding + Map Click Pick)
// ---------------------------------------------------------------------------

function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add("open");
}

window.closeModal = function(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove("open");
};

function updateSuggestCoordsNote(msg) {
  const el = document.getElementById("sCoordsNote");
  if (el) el.textContent = msg || "";
}

function setMapPickBannerVisible(visible) {
  const banner = document.getElementById("mapPickBanner");
  if (!banner) return;
  banner.hidden = !visible;
  banner.classList.toggle("active", visible);
  banner.style.display = visible ? "" : "none";
}

function onMapPickClick(e) {
  const lat = Number(e.latlng.lat.toFixed(5));
  const lng = Number(e.latlng.lng.toFixed(5));
  state.suggestCoords = { lat, lng, source: "map" };
  stopMapPick(false);
  updateSuggestCoordsNote(`📍 Position sélectionnée sur la carte : ${lat}, ${lng}`);
  openModal("suggestModal");
  showToast("📍 Position enregistrée !");
}

function startMapPick() {
  if (!map) return;
  state.pickingOnMap = true;
  closeModal("suggestModal");
  if (window.innerWidth <= 900) setMobileView("map");
  setMapPickBannerVisible(true);
  map.getContainer().style.cursor = "crosshair";
  map.off("click", onMapPickClick);
  map.once("click", onMapPickClick);
  setTimeout(() => map.invalidateSize(), 80);
}

function stopMapPick(reopenModal) {
  state.pickingOnMap = false;
  setMapPickBannerVisible(false);
  if (map) {
    map.getContainer().style.cursor = "";
    map.off("click", onMapPickClick);
  }
  if (reopenModal) openModal("suggestModal");
}

function populateSuggestModal() {
  const catSel = document.getElementById("sCategory");
  if (catSel) {
    const prev = catSel.value;
    catSel.innerHTML = CATEGORIES.map(c =>
      `<option value="${c.id}">${c.icon} ${escapeHtml(catLabel(c.id))}</option>`
    ).join("");
    if (prev) catSel.value = prev;
  }

  const sf = document.getElementById("suggestFeatures");
  if (sf) {
    const activeSet = new Set([...sf.querySelectorAll(".chip.active")].map(b => b.dataset.sfeat));
    sf.innerHTML = FEATURES.map(f => {
      const isAct = activeSet.has(f.id);
      return `<button type="button" class="chip ${isAct ? "active" : ""}" data-sfeat="${f.id}" aria-pressed="${isAct ? "true" : "false"}">${f.icon} ${escapeHtml(featLabel(f.id))}</button>`;
    }).join("");
    sf.querySelectorAll(".chip").forEach(b => {
      b.onclick = () => {
        const next = !b.classList.contains("active");
        b.classList.toggle("active", next);
        b.setAttribute("aria-pressed", next ? "true" : "false");
      };
    });
  }
}

function inferCityFromAddress(address, region, detectedCity) {
  if (detectedCity) return detectedCity;
  const parts = String(address || "").split(",").map(s => s.trim()).filter(Boolean);
  if (parts.length >= 3) {
    const candidate = parts[parts.length - 2].replace(/\b(QC|Qu[eé]bec|Canada)\b/gi, "").trim();
    if (candidate.length >= 2) return candidate;
  }
  return REGION_DEFAULT_CITY[region] || "Montréal";
}

async function ensureSuggestCoords() {
  const addr = (document.getElementById("sAddress")?.value || "").trim();
  if (!state.suggestCoords && addr) {
    updateSuggestCoordsNote("🔍 Géolocalisation de l'adresse en cours...");
    const geo = await geocodeAddressCoords(addr);
    if (geo) {
      state.suggestCoords = { lat: geo.lat, lng: geo.lng, source: "geocode", city: geo.city };
      updateSuggestCoordsNote(`📍 Coordonnées détectées : ${geo.lat}, ${geo.lng}`);
    } else {
      updateSuggestCoordsNote("ℹ️ Adresse non géocodée automatiquement — coordonnées du secteur utilisées.");
    }
  }
}

function buildSuggestPayload() {
  const feats = [...document.querySelectorAll("#suggestFeatures .chip.active")].map(b => b.dataset.sfeat);
  const region = document.getElementById("sRegion").value || "montreal";
  const [fallbackLat, fallbackLng] = REGION_CENTERS[region] || REGION_CENTERS.montreal;
  const lat = state.suggestCoords ? state.suggestCoords.lat : fallbackLat;
  const lng = state.suggestCoords ? state.suggestCoords.lng : fallbackLng;
  const address = document.getElementById("sAddress").value.trim();
  const city = inferCityFromAddress(address, region, state.suggestCoords && state.suggestCoords.city);
  const accessLevel = document.getElementById("sAccessLevel")?.value === "partial" ? "partial" : "full";
  const hours = (document.getElementById("sHours")?.value || "").trim();
  const desc = document.getElementById("sDesc").value.trim();

  return preparePlace({
    id: "local-" + Date.now(),
    name: document.getElementById("sName").value.trim(),
    category: document.getElementById("sCategory").value,
    region,
    city,
    borough: "",
    address,
    lat,
    lng,
    phone: document.getElementById("sPhone").value.trim(),
    website: document.getElementById("sWebsite").value.trim(),
    hours,
    access_level: accessLevel,
    features: feats.length ? feats : ["step_free"],
    desc_fr: desc || "Lieu suggéré par un utilisateur.",
    desc_en: desc || "User-suggested accessible place.",
    source: "local",
    verified: true
  });
}

function renderInfoModal() {
  const byRegion = { montreal: 0, "rive-sud": 0, "rive-nord": 0, vaudreuil: 0 };
  const bySource = { curated: 0, openstreetmap: 0, custom_csv: 0, local: 0 };
  const byAccess = { full: 0, partial: 0 };
  state.places.forEach(p => {
    if (byRegion[p.region] !== undefined) byRegion[p.region]++;
    if (bySource[p.source] !== undefined) bySource[p.source]++;
    if (p.access_level === "partial") byAccess.partial++;
    else byAccess.full++;
  });
  const dateStr = state.meta.updated_at
    ? new Date(state.meta.updated_at).toLocaleString("fr-CA")
    : "Base intégrée (lancez le workflow GitHub Actions pour activer la base complète)";

  document.getElementById("infoContent").innerHTML = `
    <p><strong>Dernière synchronisation :</strong> ${escapeHtml(dateStr)}</p>
    <ul>
      <li><strong>Total des lieux affichables :</strong> ${state.places.length} (${byAccess.full} sans marche • ${byAccess.partial} accès partiel)</li>
      <li>${escapeHtml(regionLabel("montreal"))} : ${byRegion.montreal} • ${escapeHtml(regionLabel("rive-sud"))} : ${byRegion["rive-sud"]} • ${escapeHtml(regionLabel("rive-nord"))} : ${byRegion["rive-nord"]} • ${escapeHtml(regionLabel("vaudreuil"))} : ${byRegion.vaudreuil}</li>
      <li>Base clinique vérifiée : ${bySource.curated} • OpenStreetMap : ${bySource.openstreetmap} • Ajouts équipe CSV : ${bySource.custom_csv}${bySource.local ? ` • Ajouts locaux : ${bySource.local}` : ""}</li>
    </ul>
    <p><strong>Mise à jour automatique :</strong> Lorsque ce site est hébergé sur GitHub Pages, le robot <em>GitHub Actions</em> met à jour <code>data/places.json</code> automatiquement chaque dimanche à 3 h du matin en fusionnant OpenStreetMap, la base vérifiée et le fichier <code>data/custom_places.csv</code>.</p>
    <p><strong>Ressources complémentaires officielles :</strong></p>
    <ul>
      <li><a href="https://www.keroul.qc.ca" target="_blank" rel="noopener noreferrer">Kéroul (Culture & Tourisme accessible au Québec)</a></li>
      <li><a href="https://www.stm.info/fr/accessibilite" target="_blank" rel="noopener noreferrer">STM – Accessibilité universelle & état des ascenseurs</a></li>
      <li><a href="https://rem.info/fr/accessibilite" target="_blank" rel="noopener noreferrer">REM – Stations 100 % accessibles</a></li>
      <li><a href="https://donnees.montreal.ca" target="_blank" rel="noopener noreferrer">Données ouvertes de la Ville de Montréal</a></li>
    </ul>
  `;
}

// ---------------------------------------------------------------------------
// Event Wiring
// ---------------------------------------------------------------------------

document.addEventListener("DOMContentLoaded", () => {
  try {
    initMap();
  } catch (err) {
    console.error("Map init warning:", err);
  }
  readUrlParams();

  // Map legend toggle (collapsed by default so map & detail drawer stay unobstructed)
  const mapLegend = document.getElementById("mapLegend");
  const mapLegendToggle = document.getElementById("mapLegendToggle");
  if (mapLegend && mapLegendToggle) {
    mapLegendToggle.onclick = () => {
      const collapsed = mapLegend.classList.toggle("collapsed");
      mapLegendToggle.setAttribute("aria-expanded", collapsed ? "false" : "true");
    };
  }

  document.getElementById("langSelect").onchange = e => {
    state.lang = e.target.value;
    applyLanguage();
  };
  document.getElementById("themeBtn").onclick = () => {
    const order = ["light", "dark", "contrast"];
    state.theme = order[(order.indexOf(state.theme) + 1) % order.length];
    applyTheme();
  };
  document.getElementById("textSizeBtn").onclick = () => {
    state.largeText = !state.largeText;
    applyTheme();
  };

  // Search with 120ms debounce & clear button
  const searchInput = document.getElementById("searchInput");
  searchInput.oninput = e => {
    state.query = e.target.value;
    updateClearSearchBtn();
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => {
      state.renderLimit = 50;
      applyFilters();
    }, 120);
  };
  searchInput.onkeydown = e => {
    if (e.key === "Enter") {
      e.preventDefault();
      clearTimeout(searchDebounceTimer);
      geocodeInput();
    }
  };
  document.getElementById("clearSearchBtn").onclick = () => {
    clearTimeout(searchDebounceTimer);
    searchInput.value = "";
    state.query = "";
    state.renderLimit = 50;
    updateClearSearchBtn();
    searchInput.focus();
    applyFilters();
  };
  document.getElementById("searchGeoBtn").onclick = geocodeInput;
  document.getElementById("locateBtn").onclick = locateMe;

  document.getElementById("radiusSelect").onchange = e => {
    state.radiusKm = parseInt(e.target.value, 10) || 0;
    if (state.radiusKm > 0 && !state.userLoc) locateMe();
    else applyFilters();
  };
  document.getElementById("regionSelect").onchange = e => {
    state.region = e.target.value;
    state.renderLimit = 50;
    applyFilters();
  };
  document.getElementById("citySelect").onchange = e => {
    state.city = e.target.value;
    state.renderLimit = 50;
    applyFilters();
  };
  document.getElementById("accessSelect").onchange = e => {
    state.access = e.target.value;
    state.renderLimit = 50;
    applyFilters();
  };
  document.getElementById("sortSelect").onchange = e => {
    state.sort = e.target.value;
    state.renderLimit = 50;
    if (state.sort === "distance" && !state.userLoc) {
      locateMe();
    } else {
      applyFilters();
    }
  };

  document.getElementById("verifiedOnlyBtn").onclick = e => {
    state.verifiedOnly = !state.verifiedOnly;
    e.currentTarget.classList.toggle("active", state.verifiedOnly);
    e.currentTarget.setAttribute("aria-pressed", state.verifiedOnly ? "true" : "false");
    state.renderLimit = 50;
    applyFilters();
  };
  document.getElementById("favFilterBtn").onclick = () => {
    state.favOnly = !state.favOnly;
    state.renderLimit = 50;
    updateFavCounter();
    applyFilters();
    setMobileMenuOpen(false);
  };
  const mobFavBtn = document.getElementById("mobFavBtn");
  if (mobFavBtn) {
    mobFavBtn.onclick = () => {
      state.favOnly = !state.favOnly;
      state.renderLimit = 50;
      updateFavCounter();
      applyFilters();
    };
  }
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  if (mobileMenuBtn) {
    mobileMenuBtn.onclick = () => {
      const actions = document.getElementById("headerActions");
      setMobileMenuOpen(!(actions && actions.classList.contains("mobile-open")));
    };
  }
  const toggleFiltersBtn = document.getElementById("toggleFiltersBtn");
  if (toggleFiltersBtn) {
    toggleFiltersBtn.onclick = () => setFiltersOpen(!state.filtersOpen);
  }
  setFiltersOpen(state.filtersOpen);
  document.getElementById("toggleAccBtn").onclick = e => {
    state.accCollapsed = !state.accCollapsed;
    e.currentTarget.textContent = state.accCollapsed ? "▸" : "▾";
    e.currentTarget.setAttribute("aria-expanded", state.accCollapsed ? "false" : "true");
    renderFilterChips();
  };

  document.getElementById("resetFiltersBtn").onclick = () => {
    clearTimeout(searchDebounceTimer);
    state.query = "";
    searchInput.value = "";
    updateClearSearchBtn();
    state.region = "all";
    document.getElementById("regionSelect").value = "all";
    state.city = "all";
    document.getElementById("citySelect").value = "all";
    state.access = "all";
    document.getElementById("accessSelect").value = "all";
    state.sort = "verified";
    document.getElementById("sortSelect").value = "verified";
    state.categories.clear();
    state.features.clear();
    state.verifiedOnly = false;
    const verBtn = document.getElementById("verifiedOnlyBtn");
    verBtn.classList.remove("active");
    verBtn.setAttribute("aria-pressed", "false");
    state.favOnly = false;
    updateFavCounter();
    state.renderLimit = 50;
    clearUserLoc();
  };

  document.getElementById("resetMapBtn").onclick = () => map.setView([45.515, -73.60], 11);

  // Print note synchronization
  const printNoteInput = document.getElementById("printNoteInput");
  if (printNoteInput) {
    printNoteInput.oninput = e => {
      state.printNote = e.target.value;
      updatePrintBanner();
    };
  }
  window.addEventListener("beforeprint", updatePrintBanner);
  document.getElementById("printBtn").onclick = () => {
    updatePrintBanner();
    window.print();
  };

  document.getElementById("shareBtn").onclick = async () => {
    const shareList = state.favOnly || state.favorites.size > 0
      ? state.places.filter(p => state.favorites.has(p.id))
      : state.filtered.slice(0, 10);
    const lines = [
      `AccèsGrandMTL (${window.location.href})`,
      ...shareList.map(p => `• ${p.name} — ${p.address || p.city} (${buildPlaceShareUrl(p.id)})`)
    ].join("\n");
    if (navigator.share) {
      try { await navigator.share({ title: "AccèsGrandMTL", text: lines, url: window.location.href }); return; } catch (_) {}
    }
    await copyTextToClipboard(lines);
    showToast("📋 Liste et liens copiés dans le presse-papiers !");
  };

  // Delegated listeners for Results List (click & keyboard WCAG AA)
  const resultsList = document.getElementById("resultsList");
  resultsList.addEventListener("click", e => {
    const actionBtn = e.target.closest("[data-action]");
    if (actionBtn) {
      e.stopPropagation();
      const action = actionBtn.getAttribute("data-action");
      const id = actionBtn.getAttribute("data-id");
      if (action === "fav") toggleFav(id);
      else if (action === "share") sharePlace(id);
      return;
    }
    if (e.target.closest("a")) {
      e.stopPropagation();
      return;
    }
    const card = e.target.closest(".card[data-id]");
    if (card) focusPlace(card.dataset.id);
  });
  resultsList.addEventListener("keydown", e => {
    const card = e.target.closest(".card[data-id]");
    if (!card || e.target !== card) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      focusPlace(card.dataset.id);
    }
  });

  // Delegated listeners for Detail Drawer
  const detailDrawer = document.getElementById("detailDrawer");
  detailDrawer.addEventListener("click", e => {
    const btn = e.target.closest("[data-drawer-action]");
    if (!btn) return;
    const action = btn.getAttribute("data-drawer-action");
    const id = btn.getAttribute("data-id");
    if (action === "close") closeDetailDrawer();
    else if (action === "fav") toggleFav(id);
    else if (action === "share") sharePlace(id);
    else if (action === "copy-address") copyAddress(id);
  });

  // Modals & Suggest Geolocation
  document.getElementById("suggestBtn").onclick = () => { setMobileMenuOpen(false); openModal("suggestModal"); };
  document.getElementById("infoBtn").onclick = () => { setMobileMenuOpen(false); renderInfoModal(); openModal("infoModal"); };

  ["suggestModal", "infoModal"].forEach(modalId => {
    const backdrop = document.getElementById(modalId);
    if (backdrop) {
      backdrop.addEventListener("click", e => {
        if (e.target === backdrop) closeModal(modalId);
      });
    }
  });

  const sAddress = document.getElementById("sAddress");
  if (sAddress) {
    sAddress.addEventListener("input", () => {
      if (state.suggestCoords && state.suggestCoords.source === "geocode") {
        state.suggestCoords = null;
        updateSuggestCoordsNote("");
      }
    });
  }

  document.getElementById("sLocateAddrBtn").onclick = async () => {
    const addr = (document.getElementById("sAddress")?.value || "").trim();
    if (!addr) {
      showToast("Entrez d'abord une adresse à localiser.");
      return;
    }
    updateSuggestCoordsNote("🔍 Localisation de l'adresse en cours...");
    const geo = await geocodeAddressCoords(addr);
    if (geo) {
      state.suggestCoords = { lat: geo.lat, lng: geo.lng, source: "geocode", city: geo.city };
      updateSuggestCoordsNote(`📍 Coordonnées trouvées : ${geo.lat}, ${geo.lng}`);
      showToast("📍 Adresse localisée !");
    } else {
      updateSuggestCoordsNote("⚠️ Adresse introuvable. Utilisez « Placer sur la carte ».");
      showToast("Adresse introuvable — essayez « Placer sur la carte ».");
    }
  };

  document.getElementById("sPickMapBtn").onclick = startMapPick;
  document.getElementById("cancelPickMapBtn").onclick = () => stopMapPick(true);

  document.getElementById("copyCsvBtn").onclick = async () => {
    const name = (document.getElementById("sName")?.value || "").trim();
    if (!name) {
      showToast("Entrez au moins le nom du lieu.");
      return;
    }
    await ensureSuggestCoords();
    const p = buildSuggestPayload();
    const csvLine = `"${p.name.replace(/"/g, '""')}",${p.category},${p.region},"${p.city.replace(/"/g, '""')}","${p.address.replace(/"/g, '""')}",${p.lat},${p.lng},"${p.phone.replace(/"/g, '""')}","${p.website.replace(/"/g, '""')}","${p.features.join("|")}","${p.desc_fr.replace(/"/g, '""')}","${p.desc_en.replace(/"/g, '""')}","${p.access_level || "full"}","${(p.hours || "").replace(/"/g, '""')}"`;
    await copyTextToClipboard(csvLine);
    showToast("📋 Ligne CSV copiée ! Collez-la dans data/custom_places.csv sur GitHub.");
  };

  document.getElementById("suggestForm").onsubmit = async e => {
    e.preventDefault();
    await ensureSuggestCoords();
    const p = buildSuggestPayload();
    state.localSuggestions.unshift(p);
    localStorage.setItem("agm_local_places", JSON.stringify(state.localSuggestions));
    state.places.unshift(p);
    state.suggestCoords = null;
    updateSuggestCoordsNote("");
    closeModal("suggestModal");
    e.target.reset();
    populateSuggestModal();
    applyFilters();
    focusPlace(p.id);
    showToast("✅ Lieu ajouté à votre carte locale !");
  };

  document.getElementById("mobListBtn").onclick = () => setMobileView("list");
  document.getElementById("mobMapBtn").onclick = () => setMobileView("map");

  // Global Escape handler (map pick -> modals -> detail drawer)
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (state.pickingOnMap) {
      e.preventDefault();
      stopMapPick(true);
      return;
    }
    const suggestModal = document.getElementById("suggestModal");
    if (suggestModal && suggestModal.classList.contains("open")) {
      e.preventDefault();
      closeModal("suggestModal");
      return;
    }
    const infoModal = document.getElementById("infoModal");
    if (infoModal && infoModal.classList.contains("open")) {
      e.preventDefault();
      closeModal("infoModal");
      return;
    }
    const drawer = document.getElementById("detailDrawer");
    if (drawer && drawer.classList.contains("open")) {
      e.preventDefault();
      closeDetailDrawer();
      return;
    }
    const headerActions = document.getElementById("headerActions");
    if (headerActions && headerActions.classList.contains("mobile-open")) {
      e.preventDefault();
      setMobileMenuOpen(false);
    }
  });

  applyLanguage();
  loadData();
});
