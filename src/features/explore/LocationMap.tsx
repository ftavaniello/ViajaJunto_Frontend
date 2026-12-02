"use client";

import "leaflet/dist/leaflet.css";
import { CircleMarker, MapContainer, TileLayer, ZoomControl } from "react-leaflet";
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
 */
export default function LocationMap({ latitude, longitude, name, zoom }: LocationMapProps) {
  const center: [number, number] = [latitude, longitude];

  return (
    <figure className={styles.map}>
      <MapContainer center={center} zoom={zoom} scrollWheelZoom={false} zoomControl={false} className={styles.mapCanvas}>
        <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />
        {/* Replaces Leaflet's default control, whose button names are in English. */}
        <ZoomControl position="topleft" zoomInTitle="Aproximar" zoomOutTitle="Afastar" />
        <CircleMarker
          center={center}
          radius={10}
          pathOptions={{ color: "#104581", fillColor: "#1759a7", fillOpacity: 0.9, weight: 3 }}
        />
      </MapContainer>
      <figcaption className={styles.srOnly}>Mapa com a localização de {name}.</figcaption>
    </figure>
  );
}
