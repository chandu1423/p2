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
    drawReroute(null);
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
    // Do not show SAFE / HIGH-RISK yet; wait until user runs prediction.
    setStatusIdle();

    const neutralHtml = `
      <p>Route analysis complete for <strong>${data.route.label}</strong>.</p>
      <p><strong>Origin:</strong> ${data.origin.city} (${data.origin.code})<br/>
      <strong>Destination:</strong> ${data.destination.city} (${data.destination.code})</p>
      <p>Now use the <strong>Predict Volcano Hazard</strong> section below to evaluate risk and see rerouting options based on a selected volcano.</p>
    `;
    details.innerHTML = neutralHtml;

    const volcano = data.risk_details?.volcano;

    // Store current route info for rerouting after prediction
    window.currentRouteId = routeId;
    window.currentRiskDetails = data.risk_details;
    window.currentRouteLabel = data.route.label;

    // Show message to add custom volcano for rerouting
    const rerouteHtml = `
      <p><strong>Add a custom volcano and predict to see rerouting options.</strong></p>
      <p>Use the "Predict Volcano Hazard" section to add a custom volcano and see alternative routes.</p>
    `;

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
    // Do not draw the green reroute yet; it should only appear
    // after the user explicitly selects a reroute option.
    drawReroute(null);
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
    // Defer SAFE / HIGH-RISK messaging until after prediction.
    setStatusIdle();

    details.innerHTML = `
      <p>Custom route analysis complete for <strong>${data.route.label}</strong>.</p>
      <p><strong>Origin:</strong> ${data.origin.city} (${data.origin.code})<br/>
      <strong>Destination:</strong> ${data.destination.city} (${data.destination.code})</p>
      <p>Use the <strong>Predict Volcano Hazard</strong> section to select or define a volcano, then we will show detailed risk and rerouting options.</p>
    `;
  } catch (err) {
    console.error("Error analyzing custom route", err);
  }
}

async function predictVolcanoHazard() {
  try {
    const payload = getCustomVolcanoPayload();
    if (!payload) {
      alert("Please fill in the volcano details to predict.");
      return;
    }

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

    // Always update route-level status after prediction, even if no reroute is found.
    const details = document.getElementById("details-text");
    const routeMeta =
      appConfig?.routes?.find((r) => r.id === window.currentRouteId) || null;
    const routeLabel = window.currentRouteLabel || routeMeta?.label || "Route";

    if (!hazardous) {
      // Volcano prediction is below threshold -> treat route as safe for this scenario
      setStatusSafe(routeLabel);
      if (details) {
        details.innerHTML = `
          <p><strong>Route ${routeLabel} is SAFE</strong> for the current volcano prediction.</p>
          <p>P(eruption) = ${p.toFixed(2)}, ash radius ≈ ${ash.toFixed(
            0,
          )} km at threshold ${thr.toFixed(2)}.</p>
        `;
      }
      return;
    }

    // If there's a current route and the volcano is hazardous, try to compute reroute options
    if (window.currentRouteId && hazardous) {
      const routeId = window.currentRouteId;
      
      // Call custom_route API with the custom volcano
      const routeRes = await fetch("/api/custom_route", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          origin_code: appConfig.routes.find(r => r.id === routeId)?.origin || "DEL",
          destination_code: appConfig.routes.find(r => r.id === routeId)?.destination || "CGK",
          custom_volcano: payload,
        }),
      });

      if (routeRes.ok) {
        const routeData = await routeRes.json();
        
        // Show rerouting options if the backend returned any
        const rerouteOptions = routeData.reroute_options || [];
        
        if (rerouteOptions.length > 0) {
          const details = document.getElementById("details-text");
          const volcano = routeData.risk_details?.volcano;
          
          setStatusRisky(routeData.route.label, volcano?.name || "an active volcano", rerouteOptions[0]?.alternate_airport || null);

          window.currentRerouteOptions = rerouteOptions;
          window.currentRouteLabel = routeData.route.label;

          const rerouteHtml = `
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

          details.innerHTML = `
            <p><strong>Threat Volcano:</strong> ${volcano.name} (${volcano.country}) — ${volcano.type}</p>
            <p><strong>P(eruption):</strong> ${volcano.probability.toFixed(2)} &nbsp;|&nbsp;
            <strong>Ash radius:</strong> ${volcano.ash_radius_km.toFixed(0)} km</p>
            ${rerouteHtml}
          `;
        }
        // If no explicit reroute options, still show that the route is hazardous
        else {
          const volcano = routeData.risk_details?.volcano || data;
          setStatusRisky(
            routeLabel,
            volcano?.name || "an active volcano",
            routeData.reroute?.alternate_airport || null,
          );
          if (details) {
            details.innerHTML = `
              <p><strong>Threat Volcano:</strong> ${volcano.name} (${volcano.country}) — ${volcano.type}</p>
              <p><strong>P(eruption):</strong> ${(
                volcano.probability ?? p
              ).toFixed(2)} &nbsp;|&nbsp;
              <strong>Ash radius:</strong> ${(
                volcano.ash_radius_km ?? ash
              ).toFixed(0)} km</p>
              <p>No detailed reroute options were returned for this configuration, but the route is considered HIGH-RISK for this volcano.</p>
            `;
          }
        }
      } else {
        // Fallback: mark route as hazardous using current volcano info
        setStatusRisky(routeLabel, data.name || "an active volcano", null);
        if (details) {
          details.innerHTML = `
            <p><strong>Route ${routeLabel} is HIGH-RISK</strong> for this volcano prediction.</p>
            <p>P(eruption) = ${p.toFixed(2)}, ash radius ≈ ${ash.toFixed(
              0,
            )} km at threshold ${thr.toFixed(2)}.</p>
            <p>No rerouting information could be computed from the server.</p>
          `;
        }
      }
    }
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

    // For live analysis, only show neutral info until prediction is run.
    setStatusIdle();

    const liveInfo = liveThreats.length
      ? `<p>Live position is near some volcanoes; run a volcano prediction to see precise risk and rerouting suggestions.</p>`
      : `<p>Live route segment sampled. Run a volcano prediction below to evaluate risk and rerouting based on a selected volcano.</p>`;

    details.innerHTML = `
      ${liveInfo}
      <p><strong>Origin:</strong> ${data.origin.city} (${data.origin.code})<br/>
      <strong>Destination:</strong> ${data.destination.city} (${data.destination.code})</p>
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
