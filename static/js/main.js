let map;
let baseLayer;
let volcanoLayer;
let routeLayer;
let rerouteLayer;
let liveMarker;

let appConfig = null;
let latestVolcanoConfig = null;
let currentVolcanoes = [];

function initMap() {
  map = L.map("map", {
    center: [20, 90],
    zoom: 4,
    worldCopyJump: true,
  });

  baseLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 8,
    attribution: "&copy; OpenStreetMap contributors",
  }).addTo(map);

  volcanoLayer = L.layerGroup().addTo(map);
  routeLayer = L.layerGroup().addTo(map);
  rerouteLayer = L.layerGroup().addTo(map);
}

function setStatusIdle() {
  const status = document.getElementById("status-text");
  status.textContent = "Select a route to begin analysis.";
  status.className = "status-badge status-idle";
  document.getElementById("details-text").innerHTML = "";
}

function setStatusSafe(routeLabel) {
  const status = document.getElementById("status-text");
  status.textContent = `Route ${routeLabel} is SAFE. No ash intersection detected.`;
  status.className = "status-badge status-safe";
}

function setStatusRisky(routeLabel, volcanoName, altAirport) {
  const status = document.getElementById("status-text");
  if (altAirport) {
    status.textContent = `Route ${routeLabel} is HIGH-RISK near ${volcanoName}. Rerouted to ${altAirport.code} (${altAirport.city}).`;
  } else {
    status.textContent = `Route ${routeLabel} is HIGH-RISK near ${volcanoName}. No safe alternate airport found.`;
  }
  status.className = "status-badge status-risky";
}

function setStatusSuccessfullyRerouted(routeLabel, altAirport) {
  const status = document.getElementById("status-text");
  status.textContent = `Route ${routeLabel} SUCCESSFULLY REROUTED to ${altAirport.code} (${altAirport.city})!`;
  status.className = "status-badge status-safe";
}

function populateSidebar(config) {
  const thresholdText = document.getElementById("threshold-text");
  thresholdText.textContent = `A volcano is considered active if eruption probability ≥ ${config.eruption_threshold.toFixed(
    2,
  )}.`;

  const volcanoList = document.getElementById("volcano-list");
  volcanoList.innerHTML = "";
  const sorted = [...config.volcanoes].sort((a, b) => b.probability - a.probability);
  currentVolcanoes = sorted;

  sorted.forEach((v) => {
    const li = document.createElement("li");
    li.textContent = `${v.name} (${v.country}) — Lat: ${v.latitude.toFixed(4)}, Lon: ${v.longitude.toFixed(4)} — ${v.type} — P(eruption) = ${v.probability
      .toFixed(2)
      .padEnd(4, "0")}, ash radius ≈ ${v.ash_radius_km.toFixed(0)} km`;
    if (v.probability >= config.eruption_threshold) {
      li.classList.add("volcano-active");
    }
    volcanoList.appendChild(li);
  });

  populateVolcanoSelector(sorted);
}

function populateVolcanoSelector(volcanoes) {
  const sel = document.getElementById("cv-select");
  if (!sel) return;

  sel.innerHTML = "";

  const placeholder = document.createElement("option");
  placeholder.disabled = true;
  placeholder.selected = true;
  placeholder.value = "";
  placeholder.textContent = volcanoes.length ? "Choose volcano on this route…" : "No volcanoes on this route";
  sel.appendChild(placeholder);

  volcanoes.forEach((v) => {
    const opt = document.createElement("option");
    opt.value = v.id;
    opt.textContent = `${v.name} (${v.country})`;
    sel.appendChild(opt);
  });

  sel.onchange = () => {
    const id = sel.value;
    const v = volcanoes.find((x) => x.id === id);
    if (!v) return;

    const nameInput = document.getElementById("cv-name");
    const latInput = document.getElementById("cv-lat");
    const lonInput = document.getElementById("cv-lon");
    const typeSelect = document.getElementById("cv-type");

    if (nameInput) nameInput.value = v.name;
    if (latInput) latInput.value = v.latitude.toFixed(4);
    if (lonInput) lonInput.value = v.longitude.toFixed(4);
    if (typeSelect) typeSelect.value = v.type;
  };
}

function drawVolcanoesFromList(volcanoes, threshold) {
  volcanoLayer.clearLayers();

  const thr = threshold ?? appConfig?.eruption_threshold ?? 0.7;

  volcanoes.forEach((v) => {
    const center = [v.latitude, v.longitude];

    const marker = L.circleMarker(center, {
      radius: 5,
      color: v.probability >= thr ? "#ff4444" : "#888",
      fillColor: v.probability >= thr ? "#ff0000" : "#cccccc",
      fillOpacity: 0.9,
      weight: 1,
    }).bindPopup(
      `<strong>${v.name}</strong> (${v.country})<br/>
Type: ${v.type}<br/>
P(eruption): ${v.probability.toFixed(2)}<br/>
Ash radius: ${v.ash_radius_km.toFixed(0)} km`,
    );

    marker.addTo(volcanoLayer);

    // Convert km to meters for Leaflet's circle
    const radiusMeters = v.ash_radius_km * 1000;

    const circle = L.circle(center, {
      radius: radiusMeters,
      color: "#ff0000",
      weight: 1,
      fillColor: "#ff4444",
      fillOpacity: 0.15,
    });

    circle.addTo(volcanoLayer);
  });
}

function drawVolcanoes(config) {
  latestVolcanoConfig = {
    eruption_threshold: config.eruption_threshold,
    volcanoes: config.volcanoes,
  };
  drawVolcanoesFromList(config.volcanoes, config.eruption_threshold);
}

function populateRoutes(config) {
  const select = document.getElementById("route-select");
  select.innerHTML = "";

  const placeholder = document.createElement("option");
  placeholder.disabled = true;
  placeholder.selected = true;
  placeholder.value = "";
  placeholder.textContent = "Choose a predefined route…";
  select.appendChild(placeholder);

  config.routes.forEach((r) => {
    const opt = document.createElement("option");
    opt.value = r.id;
    opt.textContent = r.label;
    select.appendChild(opt);
  });

  select.addEventListener("change", () => {
    const routeId = select.value;
    if (!routeId) {
      setStatusIdle();
      return;
    }
    analyzeRoute(routeId);
  });

  const liveBtn = document.getElementById("analyze-live-btn");
  if (liveBtn) {
    liveBtn.addEventListener("click", () => {
      const routeId = select.value;
      if (!routeId) {
        alert("Please select a predefined route first.");
        return;
      }

      const pctStr = document.getElementById("live-progress")?.value?.trim();
      const pct = Number(pctStr);

      if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
        alert("Please enter a valid journey percentage between 0 and 100.");
        return;
      }

      analyzeLiveRoute(routeId, pct);
    });
  }
}

function drawRoute(points, isRisky) {
  routeLayer.clearLayers();

  const latlngs = points.map((p) => [p.lat, p.lon]);
  if (!latlngs.length) return;

  const color = isRisky ? "#e53935" : "#1e88e5";

  const polyline = L.polyline(latlngs, {
    color,
    weight: 3,
    opacity: 0.9,
  });

  polyline.addTo(routeLayer);

  // Fit bounds to the route while keeping some padding
  map.fitBounds(polyline.getBounds(), { padding: [30, 30] });
}

function drawReroute(reroute) {
  rerouteLayer.clearLayers();
  if (!reroute || !reroute.points || !reroute.points.length) {
    return;
  }

  const latlngs = reroute.points.map((p) => [p.lat, p.lon]);
  const polyline = L.polyline(latlngs, {
    color: "#43a047",
    weight: 3,
    opacity: 0.9,
    dashArray: "6,6",
  });

  polyline.addTo(rerouteLayer);
}

function updateLiveMarker(livePoint) {
  if (!map) return;
  if (liveMarker) {
    map.removeLayer(liveMarker);
    liveMarker = null;
  }
  if (!livePoint) return;

  liveMarker = L.marker([livePoint.lat, livePoint.lon]).addTo(map);
  liveMarker.bindPopup("Live aircraft position");
}

async function analyzeRoute(routeId) {
  try {
    const res = await fetch("/api/analyze_route", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ route_id: routeId }),
    });

    if (!res.ok) {
      console.error("Route analysis failed", res.status);
      return;
    }

    const data = await res.json();

    drawRoute(data.points, data.is_risky);
    drawReroute(data.reroute);
    updateLiveMarker(null);

    if (data.volcanoes_used && Array.isArray(data.volcanoes_used)) {
      latestVolcanoConfig = {
        eruption_threshold: appConfig.eruption_threshold,
        volcanoes: data.volcanoes_used,
      };
      drawVolcanoesFromList(data.volcanoes_used, appConfig.eruption_threshold);
      populateSidebar({
        eruption_threshold: appConfig.eruption_threshold,
        volcanoes: data.volcanoes_used,
      });
    } else if (latestVolcanoConfig) {
      drawVolcanoesFromList(latestVolcanoConfig.volcanoes, latestVolcanoConfig.eruption_threshold);
    }

    const details = document.getElementById("details-text");
    if (!data.is_risky) {
      setStatusSafe(data.route.label);
      details.innerHTML = `
        <p>This route remains fully outside all active ash zones.</p>
        <p><strong>Origin:</strong> ${data.origin.city} (${data.origin.code})<br/>
        <strong>Destination:</strong> ${data.destination.city} (${data.destination.code})</p>
      `;
      return;
    }

    const volcano = data.risk_details?.volcano;
    const rerouteOptions = data.reroute_options || [];

    setStatusRisky(data.route.label, volcano?.name || "an active volcano", rerouteOptions[0]?.alternate_airport || null);

    let rerouteHtml = "";
    if (rerouteOptions.length > 0) {
      rerouteHtml = `
        <p><strong>Available Rerouting Options:</strong></p>
        <div id="reroute-options">
          ${rerouteOptions.map((opt, idx) => `
            <div class="reroute-option" style="margin: 10px 0; padding: 10px; border: 1px solid #ccc; border-radius: 5px;">
              <p><strong>Option ${idx + 1}:</strong> ${opt.alternate_airport.city} (${opt.alternate_airport.code}), ${opt.alternate_airport.country}</p>
              <p>Distance: ${opt.distance_km?.toFixed(0) || 'N/A'} km</p>
              <button onclick="selectRerouteOption(${idx})" class="btn-reroute" style="padding: 8px 16px; background: #43a047; color: white; border: none; border-radius: 4px; cursor: pointer;">Select This Route</button>
            </div>
          `).join('')}
        </div>
      `;
    } else {
      rerouteHtml = `
        <p><strong>No safe alternate airport</strong> was available outside all ash zones near the intersection.</p>
      `;
    }

    window.currentRerouteOptions = rerouteOptions;
    window.currentRouteLabel = data.route.label;

    details.innerHTML = `
      <p><strong>Threat Volcano:</strong> ${volcano.name} (${volcano.country}) — ${volcano.type}</p>
      <p><strong>P(eruption):</strong> ${volcano.probability.toFixed(2)} &nbsp;|&nbsp;
      <strong>Ash radius:</strong> ${volcano.ash_radius_km.toFixed(0)} km</p>
      ${rerouteHtml}
    `;
  } catch (err) {
    console.error("Error analyzing route", err);
  }
}

function selectRerouteOption(index) {
  const options = window.currentRerouteOptions;
  if (!options || !options[index]) {
    console.error("Invalid reroute option selected");
    return;
  }

  const selectedOption = options[index];
  drawReroute(selectedOption);
  
  const routeLabel = window.currentRouteLabel || "Route";
  setStatusSuccessfullyRerouted(routeLabel, selectedOption.alternate_airport);

  const details = document.getElementById("details-text");
  details.innerHTML = `
    <p><strong>Successfully Rerouted!</strong></p>
    <p>New destination: ${selectedOption.alternate_airport.city} (${selectedOption.alternate_airport.code}), ${selectedOption.alternate_airport.country}</p>
    <p>Distance: ${selectedOption.distance_km?.toFixed(0) || 'N/A'} km</p>
    <p style="color: #43a047; font-weight: bold;">✓ The green dashed line on the map shows your new route.</p>
  `;
}

function getCustomVolcanoPayload() {
  const name = document.getElementById("cv-name")?.value?.trim();
  const latStr = document.getElementById("cv-lat")?.value?.trim();
  const lonStr = document.getElementById("cv-lon")?.value?.trim();
  const type = document.getElementById("cv-type")?.value;
  const eqStr = document.getElementById("cv-eq")?.value?.trim();
  const eqGrowthStr = document.getElementById("cv-eq-growth")?.value?.trim();
  const so2Str = document.getElementById("cv-so2")?.value?.trim();
  const so2GrowthStr = document.getElementById("cv-so2-growth")?.value?.trim();
  const upliftStr = document.getElementById("cv-uplift")?.value?.trim();
  const upliftGrowthStr = document.getElementById("cv-uplift-growth")?.value?.trim();
  const thermalStr = document.getElementById("cv-thermal")?.value?.trim();

  if (!name && !latStr && !lonStr && !type && !eqStr && !so2Str && !upliftStr && !thermalStr) {
    return null;
  }

  if (!name || !latStr || !lonStr || !type) {
    alert("For a custom volcano, please provide at least name, latitude, longitude, and type.");
    return null;
  }

  const parseOr = (value, fallback) => {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  };

  return {
    name,
    country: "Custom",
    vtype: type,
    latitude: parseOr(latStr, 0),
    longitude: parseOr(lonStr, 0),
    earthquakes_24h: parseOr(eqStr, 0),
    eq_growth_rate: parseOr(eqGrowthStr, 0),
    so2_ppm: parseOr(so2Str, 0),
    so2_growth_rate: parseOr(so2GrowthStr, 0),
    ground_uplift_mm: parseOr(upliftStr, 0),
    uplift_growth_rate: parseOr(upliftGrowthStr, 0),
    thermal_index: parseOr(thermalStr, 0.0),
  };
}

async function analyzeCustomRoute(originCode, destCode) {
  try {
    const customVolcano = getCustomVolcanoPayload();

    const payload = {
      origin_code: originCode,
      destination_code: destCode,
      custom_volcano: customVolcano,
    };

    const res = await fetch("/api/custom_route", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      console.error("Custom route analysis failed", res.status);
      return;
    }

    const data = await res.json();

    if (data.error) {
      alert(data.error);
      return;
    }

    drawRoute(data.points, data.is_risky);
    drawReroute(data.reroute);
    updateLiveMarker(null);

    if (data.volcanoes_used && Array.isArray(data.volcanoes_used)) {
      latestVolcanoConfig = {
        eruption_threshold: appConfig.eruption_threshold,
        volcanoes: data.volcanoes_used,
      };
      drawVolcanoesFromList(data.volcanoes_used, appConfig.eruption_threshold);
      populateSidebar({
        eruption_threshold: appConfig.eruption_threshold,
        volcanoes: data.volcanoes_used,
      });
    }

    const details = document.getElementById("details-text");
    if (!data.is_risky) {
      setStatusSafe(data.route.label);
      details.innerHTML = `
        <p>This route remains fully outside all active ash zones.</p>
        <p><strong>Origin:</strong> ${data.origin.city} (${data.origin.code})<br/>
        <strong>Destination:</strong> ${data.destination.city} (${data.destination.code})</p>
      `;
      return;
    }

    const volcano = data.risk_details?.volcano;
    const alt = data.reroute?.alternate_airport || null;

    setStatusRisky(data.route.label, volcano?.name || "an active volcano", alt);

    let rerouteHtml = "";
    if (alt) {
      rerouteHtml = `
        <p><strong>Rerouted to:</strong> ${alt.city} (${alt.code}), ${alt.country}</p>
      `;
    } else {
      rerouteHtml = `
        <p><strong>No safe alternate airport</strong> was available outside all ash zones near the intersection.</p>
      `;
    }

    details.innerHTML = `
      <p><strong>Threat Volcano:</strong> ${volcano.name} (${volcano.country}) — ${volcano.type}</p>
      <p><strong>P(eruption):</strong> ${volcano.probability.toFixed(2)} &nbsp;|&nbsp;
      <strong>Ash radius:</strong> ${volcano.ash_radius_km.toFixed(0)} km</p>
      ${rerouteHtml}
    `;
  } catch (err) {
    console.error("Error analyzing custom route", err);
  }
}

async function predictVolcanoHazard() {
  try {
    const payload = getCustomVolcanoPayload();
    if (!payload) return;

    const res = await fetch("/api/predict_volcano", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      console.error("Volcano prediction failed", res.status);
      return;
    }

    const data = await res.json();
    const p = data.probability ?? 0;
    const ash = data.ash_radius_km ?? 0;
    const thr = appConfig?.eruption_threshold ?? 0.7;
    const hazardous = p >= thr;

    const el = document.getElementById("cv-prediction-text");
    if (!el) return;

    el.innerHTML = `
      <p><strong>Prediction for ${data.name}:</strong></p>
      <p>P(eruption) = ${p.toFixed(2)}, ash radius ≈ ${ash.toFixed(
        0,
      )} km<br/>Status: <strong>${hazardous ? "HAZARDOUS (active)" : "SAFE (below threshold)"}</strong> at threshold ${thr.toFixed(
        2,
      )}</p>
    `;
  } catch (err) {
    console.error("Error predicting volcano hazard", err);
  }
}

async function analyzeLiveRoute(routeId, journeyPct) {
  try {
    const customVolcano = getCustomVolcanoPayload();

    const payload = {
      route_id: routeId,
      journey_pct: journeyPct,
      custom_volcano: customVolcano,
    };

    const res = await fetch("/api/live_route", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      console.error("Live route analysis failed", res.status);
      return;
    }

    const data = await res.json();

    if (data.error) {
      alert(data.error);
      return;
    }

    drawRoute(data.points, data.is_risky);
    drawReroute(data.reroute);
    updateLiveMarker(data.live_point);

    if (data.volcanoes_used && Array.isArray(data.volcanoes_used)) {
      latestVolcanoConfig = {
        eruption_threshold: appConfig.eruption_threshold,
        volcanoes: data.volcanoes_used,
      };
      drawVolcanoesFromList(data.volcanoes_used, appConfig.eruption_threshold);
      populateSidebar({
        eruption_threshold: appConfig.eruption_threshold,
        volcanoes: data.volcanoes_used,
      });
    }

    const details = document.getElementById("details-text");
    const liveThreats = Array.isArray(data.live_threats) ? data.live_threats : [];

    if (!data.is_risky) {
      setStatusSafe(data.route.label);
      const liveInfo = liveThreats.length
        ? `<p>Live position is near volcanoes but currently outside ash radii.</p>`
        : `<p>Live position is safely outside all active ash zones.</p>`;

      details.innerHTML = `
        ${liveInfo}
        <p><strong>Origin:</strong> ${data.origin.city} (${data.origin.code})<br/>
        <strong>Destination:</strong> ${data.destination.city} (${data.destination.code})</p>
      `;
      return;
    }

    const volcano = data.risk_details?.volcano;
    const alt = data.reroute?.alternate_airport || null;

    setStatusRisky(data.route.label, volcano?.name || "an active volcano", alt);

    let rerouteHtml = "";
    if (alt) {
      rerouteHtml = `
        <p><strong>Rerouted to:</strong> ${alt.city} (${alt.code}), ${alt.country}</p>
      `;
    } else {
      rerouteHtml = `
        <p><strong>No safe alternate airport</strong> was available outside all ash zones and the safety buffer.</p>
      `;
    }

    let threatsHtml = "";
    if (liveThreats.length) {
      const items = liveThreats
        .map(
          (v) =>
            `${v.name} (${v.country}) – P=${v.probability.toFixed(2)}, ash≈${v.ash_radius_km.toFixed(
              0,
            )} km, d≈${v.distance_km.toFixed(0)} km`,
        )
        .join("<br/>");
      threatsHtml = `<p><strong>Volcanoes affecting live position:</strong><br/>${items}</p>`;
    }

    details.innerHTML = `
      <p><strong>Threat Volcano (along route):</strong> ${volcano.name} (${volcano.country}) — ${volcano.type}</p>
      <p><strong>P(eruption):</strong> ${volcano.probability.toFixed(2)} &nbsp;|&nbsp;
      <strong>Ash radius:</strong> ${volcano.ash_radius_km.toFixed(0)} km</p>
      <p>A safety buffer of ±${data.buffer_degrees ?? 1.0}&deg; latitude/longitude is applied around the live position when choosing alternate airports.</p>
      ${threatsHtml}
      ${rerouteHtml}
    `;
  } catch (err) {
    console.error("Error analyzing live route", err);
  }
}

async function bootstrap() {
  initMap();
  setStatusIdle();

  try {
    const res = await fetch("/api/config");
    appConfig = await res.json();
  } catch (err) {
    console.error("Failed to load configuration", err);
    return;
  }

  populateSidebar(appConfig);
  drawVolcanoes(appConfig);
  populateRoutes(appConfig);

  const predictBtn = document.getElementById("predict-volcano-btn");
  if (predictBtn) {
    predictBtn.addEventListener("click", predictVolcanoHazard);
  }
}

window.addEventListener("DOMContentLoaded", bootstrap);
