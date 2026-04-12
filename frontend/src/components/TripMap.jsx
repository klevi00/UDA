import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

/* ── Geocoding ─────────────────────────────────────────────────────────────── */
const GEO_CACHE = {};

async function geocode(city) {
  const key = city.trim().toLowerCase();
  if (GEO_CACHE[key]) return GEO_CACHE[key];
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?` +
      `city=${encodeURIComponent(city.trim())}&country=Italy&format=json&limit=5&countrycodes=it`,
      { headers: { "Accept-Language": "it" } }
    );
    const data = await res.json();
    if (data.length > 0) {
      // Preferisce risultati classificati come città/comune, altrimenti usa il primo
      const best = data.find(r => ["city","town","village","municipality","administrative"].includes(r.type)) || data[0];
      const coord = [parseFloat(best.lat), parseFloat(best.lon)];
      GEO_CACHE[key] = coord;
      return coord;
    }
  } catch { /* network error */ }
  return null;
}

/* ── Custom markers ────────────────────────────────────────────────────────── */
const makePin = (color, letter) =>
  new L.DivIcon({
    html: `<div style="
      position:relative;
      width:30px;height:36px;
    ">
      <svg viewBox="0 0 30 36" xmlns="http://www.w3.org/2000/svg" width="30" height="36">
        <path d="M15 0C6.716 0 0 6.716 0 15c0 10 15 21 15 21S30 25 30 15C30 6.716 23.284 0 15 0z"
              fill="${color}" stroke="rgba(255,255,255,.4)" stroke-width="1.5"/>
        <circle cx="15" cy="14" r="7" fill="rgba(255,255,255,.25)"/>
        <text x="15" y="19" text-anchor="middle" fill="white"
              font-size="11" font-weight="800" font-family="Inter,sans-serif">${letter}</text>
      </svg>
    </div>`,
    className: "",
    iconSize: [30, 36],
    iconAnchor: [15, 36],
    popupAnchor: [0, -36],
  });

const PIN_A = makePin("#22D3EE", "A");
const PIN_B = makePin("#F87171", "B");

/* ── Auto-fit helper ───────────────────────────────────────────────────────── */
function AutoFit({ positions }) {
  const map = useMap();
  useEffect(() => {
    if (positions.length >= 2) {
      map.fitBounds(L.latLngBounds(positions), { padding: [48, 48], maxZoom: 13 });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, positions[0]?.[0], positions[1]?.[0]]);
  return null;
}

/* ── Main component ────────────────────────────────────────────────────────── */
export default function TripMap({ from, to, height = 260 }) {
  const [positions, setPositions] = useState(null); // null=loading, []=error, [[lat,lon],[lat,lon]]=ok
  const [kmEst,     setKmEst]     = useState(null);

  useEffect(() => {
    setPositions(null);
    setKmEst(null);
    Promise.all([geocode(from), geocode(to)]).then(([a, b]) => {
      if (a && b) {
        setPositions([a, b]);
        // rough straight-line distance
        const R = 6371;
        const dLat = (b[0] - a[0]) * Math.PI / 180;
        const dLon = (b[1] - a[1]) * Math.PI / 180;
        const chord =
          Math.sin(dLat / 2) ** 2 +
          Math.cos(a[0] * Math.PI / 180) *
          Math.cos(b[0] * Math.PI / 180) *
          Math.sin(dLon / 2) ** 2;
        setKmEst(Math.round(R * 2 * Math.atan2(Math.sqrt(chord), Math.sqrt(1 - chord))));
      } else {
        setPositions([]);
      }
    });
  }, [from, to]);

  /* Loading */
  if (positions === null) return (
    <div className="map-placeholder">
      <div className="map-placeholder-spinner" />
      <span>Caricamento mappa…</span>
    </div>
  );

  /* Error */
  if (positions.length === 0) return (
    <div className="map-placeholder">
      <span style={{ fontSize: 28 }}>🗺️</span>
      <span>Mappa non disponibile per queste città</span>
    </div>
  );

  const [posA, posB] = positions;

  return (
    <div className="trip-map-wrap" style={{ height }}>
      {/* Distance badge */}
      {kmEst && (
        <div className="map-dist-badge">
          📍 ~{kmEst} km
        </div>
      )}

      <MapContainer
        center={[41.9, 12.5]}
        zoom={6}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom={false}
        zoomControl={true}
        attributionControl={true}
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> © <a href="https://carto.com/attributions">CARTO</a>'
          maxZoom={19}
        />

        {/* Partenza */}
        <Marker position={posA} icon={PIN_A}>
          <Popup>
            <strong>Partenza</strong><br />{from}
          </Popup>
        </Marker>

        {/* Destinazione */}
        <Marker position={posB} icon={PIN_B}>
          <Popup>
            <strong>Destinazione</strong><br />{to}
          </Popup>
        </Marker>

        {/* Route line (dashed cyan) */}
        <Polyline
          positions={[posA, posB]}
          pathOptions={{ color: "#22D3EE", weight: 2.5, opacity: 0.85, dashArray: "7 5" }}
        />

        <AutoFit positions={positions} />
      </MapContainer>
    </div>
  );
}
