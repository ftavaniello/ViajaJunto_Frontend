"use client";

import "leaflet/dist/leaflet.css";
import { circleMarker, control, map as createMap, tileLayer } from "leaflet";
import { useEffect, useRef } from "react";
import styles from "./explore.module.css";

export type LocationMapProps = {
  latitude: number;
  longitude: number;
  /** Place name, used in the accessible description of the map. */
  name: string;
  /** Leaflet zoom level: 12 shows a city, 16 a few streets. */
  zoom: number;
};

// OpenStreetMap tiles are free to use with visible attribution:
// https://operations.osmfoundation.org/policies/tiles/
const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

/**
 * Interactive map centered on a place, with a marker on it. Leaflet needs the
 * browser (`window`), so load it with next/dynamic and `ssr: false`.
 *
 * The map is created in an effect and removed in its cleanup, so it is built
 * again whenever the effect runs again. Next.js keeps visited pages and runs
 * their effects again when the person comes back; react-leaflet's
 * MapContainer kept the removed map in that case and the page crashed with
 * "Cannot read properties of undefined (reading 'appendChild')".
 */
export default function LocationMap({ latitude, longitude, name, zoom }: LocationMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const center: [number, number] = [latitude, longitude];
    const map = createMap(container, { scrollWheelZoom: false, zoomControl: false }).setView(center, zoom);
    tileLayer(TILE_URL, { attribution: ATTRIBUTION }).addTo(map);
    // Replaces Leaflet's default control, whose button names are in English.
    control.zoom({ position: "topleft", zoomInTitle: "Aproximar", zoomOutTitle: "Afastar" }).addTo(map);
    circleMarker(center, { radius: 10, color: "#104581", fillColor: "#1759a7", fillOpacity: 0.9, weight: 3 }).addTo(map);

    return () => {
      map.remove();
    };
  }, [latitude, longitude, zoom]);

  return (
    <figure className={styles.map}>
      <div ref={containerRef} className={styles.mapCanvas} />
      <figcaption className={styles.srOnly}>Mapa com a localização de {name}.</figcaption>
    </figure>
  );
}
