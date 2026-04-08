import React, { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Polyline, CircleMarker, Circle, Marker, Popup, Tooltip, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Custom SVG icons for the airplane
const planeSvg = `
<svg class="plane-svg" style="transform-origin: center; transition: transform 0.1s linear;" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#06b6d4" stroke="white" stroke-width="1">
  <path transform="rotate(45 12 12)" d="M17.8 19.2L16 11l4-4c.6-.6.3-1.6-.5-1.8l-8 2-6-6-1.5.5 3.5 7.5-3.5 3.5-2.5-1-1 .5 2 3.5 3.5 2 1-1-1-2.5 3.5-3.5 7.5 3.5.5-1.5z"/>
</svg>
`;
const planeIcon = new L.DivIcon({
  html: planeSvg,
  className: 'plane-icon',
  iconSize: [32, 32],
  iconAnchor: [16, 16]
});

export default function MapComponent({ 
  routePoints, 
  previewRoutes, 
  optimizedRoute, 
  volcanoes, 
  journeyPct, 
  riskState, 
  onSelectPreview
}) {
  const [currentPlanePos, setCurrentPlanePos] = useState(null);
  const markerRef = useRef(null);
  const currentPosRef = useRef(null);
  const reqRef = useRef(null);
  
  const activeRouteRef = useRef(null);
  const journeyPctRef = useRef(0);

  useEffect(() => {
    activeRouteRef.current = optimizedRoute || routePoints;
  }, [optimizedRoute, routePoints]);

  useEffect(() => {
    journeyPctRef.current = journeyPct;
  }, [journeyPct]);

  // Interpolate airplane position based on journeyPct (Continuous Physics Simulation)
  useEffect(() => {
    const getPointAtPct = (route, pct) => {
      if (!route || route.length < 2) return null;
      const numSegments = route.length - 1;
      const totalFloat = (pct / 100) * numSegments;
      const segmentIndex = Math.min(Math.floor(totalFloat), numSegments - 1);
      const remainder = totalFloat - segmentIndex;
      const p1 = route[segmentIndex];
      const p2 = route[segmentIndex + 1];
      if (p1 && p2) {
        return {
          lat: p1.lat + (p2.lat - p1.lat) * remainder,
          lon: p1.lon + (p2.lon - p1.lon) * remainder
        };
      }
      return p1 ? { lat: p1.lat, lon: p1.lon } : null;
    };

    const loop = () => {
      const route = activeRouteRef.current;
      const pct = journeyPctRef.current;
      
      if (!route) {
        reqRef.current = requestAnimationFrame(loop);
        return;
      }
      
      const target = getPointAtPct(route, pct);
      if (!target) {
        reqRef.current = requestAnimationFrame(loop);
        return;
      }

      if (!currentPosRef.current) {
        currentPosRef.current = { ...target };
        setCurrentPlanePos([target.lat, target.lon]);
      } else {
        const current = currentPosRef.current;
        // Smoothing / Physics interpolation towards the target point
        const dx = target.lon - current.lon;
        const dy = target.lat - current.lat;
        
        current.lon += dx * 0.04;
        current.lat += dy * 0.04;
        
        // Calculate bearing
        if (Math.abs(dx) > 0.0001 || Math.abs(dy) > 0.0001) {
            const heading = Math.atan2(dx, dy) * (180 / Math.PI);
            current.heading = heading;
        }

        if (markerRef.current) {
           markerRef.current.setLatLng([current.lat, current.lon]);
           if (markerRef.current._icon) {
              const svg = markerRef.current._icon.querySelector('.plane-svg');
              if (svg && current.heading !== undefined) {
                 svg.style.transform = `rotate(${current.heading}deg)`;
              }
           }
        }
      }
      reqRef.current = requestAnimationFrame(loop);
    };

    reqRef.current = requestAnimationFrame(loop);
    return () => {
      if (reqRef.current) cancelAnimationFrame(reqRef.current);
    };
  }, []);

  return (
    <MapContainer 
      center={[15, 95]} 
      zoom={4} 
      style={{ height: '100%', width: '100%', background: '#020617' }}
      zoomControl={false}
    >
      {/* Dark theme tiles */}
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        attribution="&copy; <a href='https://carto.com/'>CARTO</a>"
      />

      {/* Base Route */}
      {routePoints && routePoints.length > 0 && (
        <Polyline 
          positions={routePoints.map(p => [p.lat, p.lon])} 
          color={riskState === 'danger' ? '#f43f5e' : '#3b82f6'} 
          weight={riskState === 'danger' ? 4 : 3} 
          dashArray={riskState === 'danger' ? "10, 10" : undefined}
          opacity={optimizedRoute ? 0.3 : 0.8} 
          className={riskState === 'danger' ? 'route-danger-glow shadow-glow transition-all duration-1000' : 'transition-opacity duration-1000'}
        />
      )}

      {/* Preview Alternate Routes (Yellow/Orange) */}
      {previewRoutes && previewRoutes.map((rt, idx) => (
        rt.points && (
          <Polyline 
            key={`preview-${idx}`}
            positions={rt.points.map(p => [p.lat, p.lon])} 
            color="#f59e0b" 
            weight={5} 
            opacity={0.6}
            className="route-pulse-glow"
            eventHandlers={{
              mouseover: (e) => {
                const layer = e.target;
                layer.setStyle({ weight: 8, opacity: 1, color: '#fbbf24' });
              },
              mouseout: (e) => {
                const layer = e.target;
                if (!rt.selected) layer.setStyle({ weight: 5, opacity: 0.6, color: '#f59e0b' });
              },
              click: () => onSelectPreview && onSelectPreview(rt)
            }}
          >
            <Tooltip sticky className="bg-slate-900 border border-amber-500 text-white rounded shadow-lg">
              <div className="p-1 font-inter text-xs">
                <strong className="text-amber-400 font-orbitron">Reroute Option {idx + 1}</strong><br/>
                <span>Risk Score: {rt.risk_score}</span><br/>
                <span>Distance: +{rt.distance_add} nm</span><br/>
                <span>Delay: +{rt.delay_mins} mins</span>
              </div>
            </Tooltip>
          </Polyline>
        )
      ))}

      {/* Final Optimized Reroute (Green) */}
      {optimizedRoute && (
        <Polyline 
          positions={optimizedRoute.map(p => [p.lat, p.lon])} 
          color="#10b981" 
          weight={6} 
          opacity={1} 
          className="route-green-glow transition-all duration-1000"
        >
          <Tooltip permanent direction="top" className="bg-emerald-900/80 border border-emerald-400 text-emerald-100 rounded">
            Optimized Path Active
          </Tooltip>
        </Polyline>
      )}

      {/* Volcanoes */}
      {volcanoes && volcanoes.map((v) => (
        <React.Fragment key={v.id || v.name}>
          <CircleMarker
            center={[v.latitude, v.longitude]}
            radius={6}
            color={v.probability >= 0.7 ? "#fca5a5" : "#94a3b8"}
            fillColor={v.probability >= 0.7 ? "#ef4444" : "#475569"}
            fillOpacity={0.9}
            weight={2}
          >
            <Popup>
              <strong>{v.name}</strong><br/>
              P(erup): {v.probability.toFixed(2)}
            </Popup>
          </CircleMarker>
          <Circle
            center={[v.latitude, v.longitude]}
            radius={(v.ash_radius_km || 0) * 1000}
            color="#ef4444"
            weight={1}
            fillColor="#ef4444"
            fillOpacity={v.probability >= 0.7 ? 0.3 : 0.05}
          />
        </React.Fragment>
      ))}

      {/* Live aircraft marker */}
      {currentPlanePos && (
        <Marker 
          position={currentPlanePos} 
          icon={planeIcon} 
          zIndexOffset={1000} 
          ref={markerRef}
        />
      )}
    </MapContainer>
  );
}
