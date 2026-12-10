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
  categories: new Set(),
  features: new Set(),
  verifiedOnly: false,
  favOnly: false,
  favorites: new Set(JSON.parse(localStorage.getItem("agm_favs") || "[]")),
  localSuggestions: JSON.parse(localStorage.getItem("agm_local_places") || "[]"),
  userLoc: null, // { lat, lng, label }
  radiusKm: 0,
  selectedId: null,
  renderLimit: 50,
  accCollapsed: false
};

let map, tileLayer, clusterGroup, radiusCircle, userMarker;
const markerById = new Map();

function t(key) {
  const dict = I18N[state.lang] || I18N.fr;
  return dict[key] || I18N.fr[key] || key;
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("show"), 2800);
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180) * Math.cos(lat2*Math.PI/180) * Math.sin(dLon/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function escapeHtml(str) {
  return String(str || "").replace(/[&<>"']/g, m => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[m]));
}

// Init Map
function initMap() {
  map = L.map("map", { zoomControl: true }).setView([45.515, -73.60], 11);
  clusterGroup = L.markerClusterGroup({ maxClusterRadius: 48, disableClusteringAtZoom: 16 });
  map.addLayer(clusterGroup);
  applyTileLayer();
}

function applyTileLayer() {
  if (!map) return;
  if (tileLayer) map.removeLayer(tileLayer);
  let url = "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
  if (state.theme === "dark") {
    url = "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";
  } else if (state.theme === "contrast") {
    url = "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png";
  }
  tileLayer = L.tileLayer(url, {
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    subdomains: "abcd", maxZoom: 19
  }).addTo(map);
}

function applyTheme() {
  document.documentElement.setAttribute("data-theme", state.theme);
  document.documentElement.setAttribute("data-large-text", state.largeText ? "true" : "false");
  localStorage.setItem("agm_theme", state.theme);
  localStorage.setItem("agm_large", state.largeText ? "true" : "false");
  const btn = document.getElementById("themeBtn");
  if (state.theme === "light") btn.innerHTML = `🌙 <span>${t("theme_dark")}</span>`;
  else if (state.theme === "dark") btn.innerHTML = `⚡ <span>${t("theme_contrast")}</span>`;
  else btn.innerHTML = `☀️ <span>${t("theme_light")}</span>`;
  document.getElementById("textSizeBtn").classList.toggle("active", state.largeText);
  applyTileLayer();
}

function applyLanguage() {
  localStorage.setItem("agm_lang", state.lang);
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";
  document.getElementById("langSelect").value = state.lang;
  document.querySelectorAll("[data-i18n]").forEach(el => {
    el.textContent = t(el.getAttribute("data-i18n"));
  });
  document.getElementById("searchInput").placeholder = t("search_ph");
  applyTheme();
  renderFilterChips();
  populateSuggestModal();
  renderResults();
}

// Load ./data/places.json with graceful fallback
async function loadData() {
  const badge = document.getElementById("syncBadge");
  try {
    const resp = await fetch("./data/places.json?v=" + Math.floor(Date.now() / 3600000));
    if (!resp.ok) throw new Error("HTTP " + resp.status);
    const data = await resp.json();
    const list = Array.isArray(data) ? data : (data.places || []);
    state.places = [...state.localSuggestions, ...list];
    state.meta = {
      updated_at: data.updated_at || null,
      sources: data.sources || { total: list.length }
    };
    const dateStr = state.meta.updated_at ? new Date(state.meta.updated_at).toLocaleDateString(state.lang === "en" ? "en-CA" : "fr-CA") : "";
    badge.textContent = `✓ ${state.places.length} lieux${dateStr ? " • MAJ " + dateStr : ""}`;
  } catch (e) {
    state.places = [...state.localSuggestions, ...FALLBACK_PLACES];
    state.meta = { updated_at: null, sources: { curated: FALLBACK_PLACES.length } };
    badge.textContent = `✓ ${state.places.length} lieux (base locale)`;
  }
  updateFavCounter();
  applyFilters();
}

function renderFilterChips() {
  const dict = I18N[state.lang] || I18N.fr;
  // Category counts respecting current region/search
  const counts = {};
  state.places.forEach(p => {
    if (state.region !== "all" && p.region !== state.region) return;
    counts[p.category] = (counts[p.category] || 0) + 1;
  });

  const catContainer = document.getElementById("categoryChips");
  catContainer.innerHTML = CATEGORIES.map(c => {
    const active = state.categories.has(c.id) ? "active" : "";
    return `<button class="chip ${active}" data-cat="${c.id}">${c.icon} ${dict.cats[c.id]} <span class="cnt">(${counts[c.id] || 0})</span></button>`;
  }).join("");
  catContainer.querySelectorAll(".chip").forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.cat;
      state.categories.has(id) ? state.categories.delete(id) : state.categories.add(id);
      state.renderLimit = 50;
      applyFilters();
    };
  });

  const featContainer = document.getElementById("featureChips");
  featContainer.style.display = state.accCollapsed ? "none" : "flex";
  featContainer.innerHTML = FEATURES.map(f => {
    const active = state.features.has(f.id) ? "active" : "";
    return `<button class="chip ${active}" data-feat="${f.id}">${f.icon} ${dict.feats[f.id]}</button>`;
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

function applyFilters() {
  const q = state.query.trim().toLowerCase();
  const isPostalQuery = /^[hj]\d[a-z]/i.test(q.replace(/\s+/g, ""));

  let list = state.places.filter(p => {
    if (state.region !== "all" && p.region !== state.region) return false;
    if (state.verifiedOnly && !p.verified) return false;
    if (state.favOnly && !state.favorites.has(p.id)) return false;
    if (state.categories.size > 0 && !state.categories.has(p.category)) return false;
    if (state.features.size > 0) {
      const pf = new Set(p.features || []);
      for (const req of state.features) if (!pf.has(req)) return false;
    }
    if (q && !isPostalQuery) {
      const hay = `${p.name} ${p.address} ${p.city} ${p.desc_fr} ${p.desc_en}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  // Compute distance if userLoc is set
  if (state.userLoc) {
    list = list.map(p => ({
      ...p,
      _dist: haversineKm(state.userLoc.lat, state.userLoc.lng, p.lat, p.lng)
    }));
    if (state.radiusKm > 0) {
      list = list.filter(p => p._dist <= state.radiusKm);
    }
    list.sort((a, b) => a._dist - b._dist);
  } else {
    list = list.map(p => ({ ...p, _dist: null }));
  }

  state.filtered = list;
  renderFilterChips();
  renderResults();
  renderMapMarkers();
}

function renderResults() {
  const dict = I18N[state.lang] || I18N.fr;
  const countEl = document.getElementById("resultsCount");
  countEl.textContent = `${state.filtered.length} ${t("places_found")}`;

  const geoNote = document.getElementById("activeGeoNote");
  if (state.userLoc) {
    geoNote.innerHTML = `📍 ${escapeHtml(state.userLoc.label)} ${state.radiusKm ? `(≤ ${state.radiusKm} km)` : ""} <button class="filter-toggle-btn" onclick="clearUserLoc()">✕</button>`;
  } else {
    geoNote.textContent = "";
  }

  const listEl = document.getElementById("resultsList");
  if (state.filtered.length === 0) {
    listEl.innerHTML = `<div class="card" style="text-align:center; padding:24px;">${t("no_results")}</div>`;
    return;
  }

  const slice = state.filtered.slice(0, state.renderLimit);
  const catMap = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));
  const featMap = Object.fromEntries(FEATURES.map(f => [f.id, f]));

  const html = slice.map(p => {
    const c = catMap[p.category] || { icon: "📍", color: "#0f766e" };
    const isFav = state.favorites.has(p.id);
    const desc = state.lang === "en" ? (p.desc_en || p.desc_fr) : (p.desc_fr || p.desc_en);
    const gmapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
    const featHtml = (p.features || []).map(fid => {
      const f = featMap[fid];
      return f ? `<span class="feat-tag">${f.icon} ${dict.feats[fid] || fid}</span>` : "";
    }).join("");

    return `
      <article class="card ${state.selectedId === p.id ? "selected" : ""}" data-id="${escapeHtml(p.id)}">
        <div class="card-top">
          <h3 class="card-title">${c.icon} ${escapeHtml(p.name)}</h3>
          <button class="fav-btn ${isFav ? "is-fav" : ""}" onclick="event.stopPropagation(); toggleFav('${escapeHtml(p.id)}')" aria-label="Favori">${isFav ? "❤️" : "🤍"}</button>
        </div>
        <div class="card-meta">
          <span class="badge">${dict.cats[p.category] || p.category}</span>
          ${p.verified ? `<span class="badge badge-verified">✓ ${t("verified_badge")}</span>` : `<span class="badge">${t("osm_badge")}</span>`}
          ${p._dist !== null ? `<span class="badge badge-dist">${p._dist.toFixed(1)} km</span>` : ""}
          <span>${escapeHtml(p.address || p.city)}</span>
        </div>
        <p class="card-desc">${escapeHtml(desc)}</p>
        <div class="feat-tags">${featHtml}</div>
        <div class="card-footer">
          <div class="card-links">
            <a href="${gmapsUrl}" target="_blank" rel="noopener" onclick="event.stopPropagation()">🧭 ${t("directions")}</a>
            ${p.phone ? `<a href="tel:${escapeHtml(p.phone)}" onclick="event.stopPropagation()">📞 ${escapeHtml(p.phone)}</a>` : ""}
            ${p.website ? `<a href="${escapeHtml(p.website)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">🌐 ${t("website_lbl")}</a>` : ""}
          </div>
        </div>
      </article>
    `;
  }).join("");

  const remaining = state.filtered.length - slice.length;
  const loadMoreHtml = remaining > 0
    ? `<div class="load-more-wrap" style="text-align:center; padding:8px;"><button class="btn btn-primary" id="loadMoreBtn">${t("load_more")} (+${Math.min(60, remaining)} / ${remaining})</button></div>`
    : "";

  listEl.innerHTML = html + loadMoreHtml;

  listEl.querySelectorAll(".card[data-id]").forEach(el => {
    el.onclick = () => focusPlace(el.dataset.id);
  });
  const moreBtn = document.getElementById("loadMoreBtn");
  if (moreBtn) {
    moreBtn.onclick = () => { state.renderLimit += 60; renderResults(); };
  }
}

function makePinIcon(color, iconChar) {
  return L.divIcon({
    className: "custom-pin",
    html: `<div style="background:${color}; color:#fff; width:30px; height:30px; border-radius:50%; display:grid; place-items:center; font-size:14px; border:2px solid #fff; box-shadow:0 2px 6px rgba(0,0,0,0.35);">${iconChar}</div>`,
    iconSize: [30, 30], iconAnchor: [15, 15], popupAnchor: [0, -14]
  });
}

function renderMapMarkers() {
  if (!clusterGroup) return;
  clusterGroup.clearLayers();
  markerById.clear();

  const catMap = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));
  const dict = I18N[state.lang] || I18N.fr;
  const markers = [];

  for (const p of state.filtered) {
    const c = catMap[p.category] || { icon: "📍", color: "#0f766e" };
    const m = L.marker([p.lat, p.lng], { icon: makePinIcon(c.color, c.icon) });
    const desc = state.lang === "en" ? (p.desc_en || p.desc_fr) : (p.desc_fr || p.desc_en);
    const gmaps = `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
    const feats = (p.features || []).map(f => dict.feats[f] || f).join(" • ");
    m.bindPopup(`
      <div style="min-width:210px; max-width:270px;">
        <strong>${c.icon} ${escapeHtml(p.name)}</strong><br/>
        <small style="opacity:0.8">${escapeHtml(p.address || p.city)}</small>
        <p style="margin:6px 0; font-size:12.5px;">${escapeHtml(desc)}</p>
        ${feats ? `<div style="font-size:11.5px; opacity:0.85; margin-bottom:6px;">♿ ${escapeHtml(feats)}</div>` : ""}
        <div style="display:flex; gap:10px; font-size:12.5px; font-weight:600;">
          <a href="${gmaps}" target="_blank" rel="noopener">🧭 ${t("directions")}</a>
          ${p.website ? `<a href="${escapeHtml(p.website)}" target="_blank" rel="noopener">🌐 ${t("website_lbl")}</a>` : ""}
          <a href="#" onclick="event.preventDefault(); toggleFav('${escapeHtml(p.id)}')">${state.favorites.has(p.id) ? "❤️" : "🤍"}</a>
        </div>
      </div>
    `);
    markerById.set(p.id, m);
    markers.push(m);
  }
  clusterGroup.addLayers(markers);

  // User location & radius circle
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
  state.selectedId = id;
  const p = state.filtered.find(x => x.id === id);
  if (!p) return;
  const m = markerById.get(id);
  if (window.innerWidth <= 900) setMobileView("map");
  setTimeout(() => {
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

window.toggleFav = function(id) {
  if (state.favorites.has(id)) state.favorites.delete(id);
  else state.favorites.add(id);
  localStorage.setItem("agm_favs", JSON.stringify([...state.favorites]));
  updateFavCounter();
  applyFilters();
};

function updateFavCounter() {
  document.getElementById("favCount").textContent = state.favorites.size;
  document.getElementById("favFilterBtn").classList.toggle("active", state.favOnly);
}

window.clearUserLoc = function() {
  state.userLoc = null;
  state.radiusKm = 0;
  document.getElementById("radiusSelect").value = "0";
  applyFilters();
};

async function geocodeInput() {
  const raw = document.getElementById("searchInput").value.trim();
  if (!raw) return;
  const cleaned = raw.toUpperCase().replace(/\s+/g, "");
  const fsa = cleaned.slice(0, 3);
  if (POSTAL_FSA[fsa]) {
    const [lat, lng] = POSTAL_FSA[fsa];
    state.userLoc = { lat, lng, label: fsa };
    if (state.radiusKm === 0) { state.radiusKm = 5; document.getElementById("radiusSelect").value = "5"; }
    state.query = "";
    applyFilters();
    map.setView([lat, lng], 13);
    showToast(`📍 Zone ${fsa} localisée (≤ ${state.radiusKm} km)`);
    return;
  }
  // Nominatim lookup for full street addresses
  try {
    showToast("🔍 Recherche de l'adresse...");
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=ca&q=${encodeURIComponent(raw + ", Quebec, Canada")}`;
    const res = await fetch(url);
    const arr = await res.json();
    if (arr && arr.length > 0) {
      const lat = parseFloat(arr[0].lat), lng = parseFloat(arr[0].lon);
      state.userLoc = { lat, lng, label: raw };
      if (state.radiusKm === 0) { state.radiusKm = 5; document.getElementById("radiusSelect").value = "5"; }
      state.query = "";
      applyFilters();
      map.setView([lat, lng], 13);
      showToast(`📍 Adresse trouvée : ${raw}`);
    } else {
      state.query = raw;
      applyFilters();
    }
  } catch (e) {
    state.query = raw;
    applyFilters();
  }
}

function locateMe() {
  if (!navigator.geolocation) {
    showToast("Géolocalisation non disponible — centrage sur Montréal.");
    state.userLoc = { lat: 45.5088, lng: -73.5617, label: "Montréal (centre)" };
    applyFilters();
    return;
  }
  showToast("📍 Localisation en cours...");
  navigator.geolocation.getCurrentPosition(
    pos => {
      state.userLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude, label: t("my_location") };
      if (state.radiusKm === 0) { state.radiusKm = 5; document.getElementById("radiusSelect").value = "5"; }
      applyFilters();
      map.setView([state.userLoc.lat, state.userLoc.lng], 13);
      showToast("📍 Position détectée !");
    },
    () => {
      state.userLoc = { lat: 45.5088, lng: -73.5617, label: "Montréal (centre)" };
      applyFilters();
      map.setView([45.5088, -73.5617], 12);
      showToast("Position refusée — centrage sur le centre-ville de Montréal.");
    },
    { timeout: 8000 }
  );
}

function setMobileView(view) {
  const ws = document.getElementById("workspace");
  ws.classList.toggle("mobile-list", view === "list");
  ws.classList.toggle("mobile-map", view === "map");
  document.getElementById("mobListBtn").classList.toggle("btn-primary", view === "list");
  document.getElementById("mobMapBtn").classList.toggle("btn-primary", view === "map");
  if (view === "map") setTimeout(() => map.invalidateSize(), 80);
}

function openModal(id) { document.getElementById(id).classList.add("open"); }
window.closeModal = function(id) { document.getElementById(id).classList.remove("open"); };

function populateSuggestModal() {
  const dict = I18N[state.lang] || I18N.fr;
  document.getElementById("sCategory").innerHTML = CATEGORIES.map(c =>
    `<option value="${c.id}">${c.icon} ${dict.cats[c.id]}</option>`
  ).join("");
  const sf = document.getElementById("suggestFeatures");
  sf.innerHTML = FEATURES.map(f =>
    `<button type="button" class="chip" data-sfeat="${f.id}">${f.icon} ${dict.feats[f.id]}</button>`
  ).join("");
  sf.querySelectorAll(".chip").forEach(b => b.onclick = () => b.classList.toggle("active"));
}

function buildSuggestPayload() {
  const feats = [...document.querySelectorAll("#suggestFeatures .chip.active")].map(b => b.dataset.sfeat);
  const region = document.getElementById("sRegion").value;
  const defaults = { montreal: [45.5088, -73.5617], "rive-sud": [45.472, -73.47], "rive-nord": [45.565, -73.74] };
  const [lat, lng] = defaults[region] || defaults.montreal;
  return {
    id: "local-" + Date.now(),
    name: document.getElementById("sName").value.trim(),
    category: document.getElementById("sCategory").value,
    region,
    city: region === "montreal" ? "Montréal" : (region === "rive-sud" ? "Rive-Sud" : "Rive-Nord"),
    address: document.getElementById("sAddress").value.trim(),
    lat, lng,
    phone: document.getElementById("sPhone").value.trim(),
    website: document.getElementById("sWebsite").value.trim(),
    features: feats.length ? feats : ["step_free"],
    desc_fr: document.getElementById("sDesc").value.trim() || "Lieu suggéré par un utilisateur.",
    desc_en: document.getElementById("sDesc").value.trim() || "User-suggested accessible place.",
    source: "local",
    verified: true
  };
}

function renderInfoModal() {
  const byRegion = { montreal: 0, "rive-sud": 0, "rive-nord": 0 };
  const bySource = { curated: 0, openstreetmap: 0, custom_csv: 0, local: 0 };
  state.places.forEach(p => {
    if (byRegion[p.region] !== undefined) byRegion[p.region]++;
    if (bySource[p.source] !== undefined) bySource[p.source]++;
  });
  const dateStr = state.meta.updated_at
    ? new Date(state.meta.updated_at).toLocaleString("fr-CA")
    : "Base intégrée (lancez le workflow GitHub Actions pour activer les 800–2 500+ lieux)";

  document.getElementById("infoContent").innerHTML = `
    <p><strong>Dernière synchronisation :</strong> ${escapeHtml(dateStr)}</p>
    <ul>
      <li><strong>Total des lieux affichables :</strong> ${state.places.length}</li>
      <li>Montréal : ${byRegion.montreal} • Rive-Sud : ${byRegion["rive-sud"]} • Rive-Nord / Laval : ${byRegion["rive-nord"]}</li>
      <li>Base clinique vérifiée : ${bySource.curated} • OpenStreetMap : ${bySource.openstreetmap} • Ajouts équipe CSV : ${bySource.custom_csv}</li>
    </ul>
    <p><strong>Mise à jour automatique :</strong> Lorsque ce site est hébergé sur GitHub Pages, le robot <em>GitHub Actions</em> met à jour <code>data/places.json</code> automatiquement chaque dimanche à 3 h du matin en fusionnant OpenStreetMap, la base vérifiée et le fichier <code>data/custom_places.csv</code>.</p>
    <p><strong>Ressources complémentaires officielles :</strong></p>
    <ul>
      <li><a href="https://www.keroul.qc.ca" target="_blank" rel="noopener">Kéroul (Culture & Tourisme accessible au Québec)</a></li>
      <li><a href="https://www.stm.info/fr/accessibilite" target="_blank" rel="noopener">STM – Accessibilité universelle & état des ascenseurs</a></li>
      <li><a href="https://rem.info/fr/accessibilite" target="_blank" rel="noopener">REM – Stations 100 % accessibles</a></li>
      <li><a href="https://donnees.montreal.ca" target="_blank" rel="noopener">Données ouvertes de la Ville de Montréal</a></li>
    </ul>
  `;
}

// Event Wiring
document.addEventListener("DOMContentLoaded", () => {
  initMap();

  document.getElementById("langSelect").onchange = e => { state.lang = e.target.value; applyLanguage(); };
  document.getElementById("themeBtn").onclick = () => {
    const order = ["light", "dark", "contrast"];
    state.theme = order[(order.indexOf(state.theme) + 1) % order.length];
    applyTheme();
  };
  document.getElementById("textSizeBtn").onclick = () => { state.largeText = !state.largeText; applyTheme(); };

  document.getElementById("searchInput").oninput = e => {
    state.query = e.target.value;
    state.renderLimit = 50;
    applyFilters();
  };
  document.getElementById("searchInput").onkeydown = e => {
    if (e.key === "Enter") { e.preventDefault(); geocodeInput(); }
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
  document.getElementById("verifiedOnlyBtn").onclick = e => {
    state.verifiedOnly = !state.verifiedOnly;
    e.currentTarget.classList.toggle("active", state.verifiedOnly);
    applyFilters();
  };
  document.getElementById("favFilterBtn").onclick = () => {
    state.favOnly = !state.favOnly;
    updateFavCounter();
    applyFilters();
  };
  document.getElementById("toggleAccBtn").onclick = e => {
    state.accCollapsed = !state.accCollapsed;
    e.currentTarget.textContent = state.accCollapsed ? "▸" : "▾";
    renderFilterChips();
  };
  document.getElementById("resetFiltersBtn").onclick = () => {
    state.query = ""; document.getElementById("searchInput").value = "";
    state.region = "all"; document.getElementById("regionSelect").value = "all";
    state.categories.clear(); state.features.clear();
    state.verifiedOnly = false; document.getElementById("verifiedOnlyBtn").classList.remove("active");
    state.favOnly = false; updateFavCounter();
    state.renderLimit = 50;
    clearUserLoc();
  };
  document.getElementById("resetMapBtn").onclick = () => map.setView([45.515, -73.60], 11);

  document.getElementById("printBtn").onclick = () => window.print();
  document.getElementById("shareBtn").onclick = async () => {
    const shareList = state.favOnly || state.favorites.size > 0
      ? state.places.filter(p => state.favorites.has(p.id))
      : state.filtered.slice(0, 10);
    const lines = [
      `AccèsGrandMTL (${window.location.href})`,
      ...shareList.map(p => `• ${p.name} — ${p.address} (https://maps.google.com/?q=${p.lat},${p.lng})`)
    ].join("\n");
    if (navigator.share) {
      try { await navigator.share({ title: "AccèsGrandMTL", text: lines, url: window.location.href }); return; } catch (_) {}
    }
    await navigator.clipboard.writeText(lines);
    showToast("📋 Liste et liens copiés dans le presse-papiers !");
  };

  document.getElementById("suggestBtn").onclick = () => openModal("suggestModal");
  document.getElementById("infoBtn").onclick = () => { renderInfoModal(); openModal("infoModal"); };

  document.getElementById("copyCsvBtn").onclick = async () => {
    const p = buildSuggestPayload();
    if (!p.name) { showToast("Entrez au moins le nom du lieu."); return; }
    const csvLine = `"${p.name.replace(/"/g,'""')}",${p.category},${p.region},"${p.city}","${p.address.replace(/"/g,'""')}",${p.lat},${p.lng},"${p.phone}","${p.website}","${p.features.join("|")}","${p.desc_fr.replace(/"/g,'""')}","${p.desc_en.replace(/"/g,'""')}"`;
    await navigator.clipboard.writeText(csvLine);
    showToast("📋 Ligne CSV copiée ! Collez-la dans data/custom_places.csv sur GitHub.");
  };

  document.getElementById("suggestForm").onsubmit = e => {
    e.preventDefault();
    const p = buildSuggestPayload();
    state.localSuggestions.unshift(p);
    localStorage.setItem("agm_local_places", JSON.stringify(state.localSuggestions));
    state.places.unshift(p);
    closeModal("suggestModal");
    e.target.reset();
    applyFilters();
    showToast("✅ Lieu ajouté à votre carte locale !");
  };

  document.getElementById("mobListBtn").onclick = () => setMobileView("list");
  document.getElementById("mobMapBtn").onclick = () => setMobileView("map");

  applyLanguage();
  loadData();
});
