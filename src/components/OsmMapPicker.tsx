'use client';

import React, { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';

interface OsmMapPickerProps {
  lat: number | null;
  lng: number | null;
  zoom?: number;
  heightClass?: string;
  onSelectPosition: (lat: number, lng: number) => void;
}

const DEFAULT_LAT = -6.2088;
const DEFAULT_LNG = 106.8456;

export default function OsmMapPicker({
  lat,
  lng,
  zoom = 13,
  heightClass = 'h-56 sm:h-64',
  onSelectPosition,
}: OsmMapPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import('leaflet').Map | null>(null);
  const markerRef = useRef<import('leaflet').Marker | null>(null);
  const onSelectRef = useRef(onSelectPosition);

  useEffect(() => {
    onSelectRef.current = onSelectPosition;
  }, [onSelectPosition]);

  // Initialize Leaflet OpenStreetMap instance once on client
  useEffect(() => {
    let active = true;
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    import('leaflet').then((L) => {
      if (!active || !containerRef.current || mapRef.current) return;

      const startLat = lat ?? DEFAULT_LAT;
      const startLng = lng ?? DEFAULT_LNG;

      const map = L.map(containerRef.current, {
        center: [startLat, startLng],
        zoom: lat !== null && lng !== null ? zoom : 5,
        scrollWheelZoom: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      const pinIcon = L.divIcon({
        className: 'nusa-osm-pin',
        html: `<div style="width:32px;height:32px;display:flex;align-items:center;justify-content:center;transform:translate(-50%,-100%);">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="#b93222" stroke="#ffffff" stroke-width="1.8">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
            <circle cx="12" cy="9" r="2.7" fill="#fffdf8" stroke="none"/>
          </svg>
        </div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([startLat, startLng], {
        draggable: true,
        autoPan: true,
        icon: pinIcon,
      }).addTo(map);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onSelectRef.current(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
      });

      map.on('click', (ev: import('leaflet').LeafletMouseEvent) => {
        const nextLat = Number(ev.latlng.lat.toFixed(6));
        const nextLng = Number(ev.latlng.lng.toFixed(6));
        marker.setLatLng([nextLat, nextLng]);
        onSelectRef.current(nextLat, nextLng);
      });

      mapRef.current = map;
      markerRef.current = marker;

      // Ensure tiles size correctly inside modals/tabs
      setTimeout(() => {
        map.invalidateSize();
      }, 220);
    });

    return () => {
      active = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fly map & marker smoothly when external coordinates change (e.g., from geocoding address)
  useEffect(() => {
    if (lat === null || lng === null || !mapRef.current || !markerRef.current) return;
    markerRef.current.setLatLng([lat, lng]);
    const currentZoom = mapRef.current.getZoom();
    mapRef.current.setView([lat, lng], Math.max(currentZoom, zoom), { animate: true });
  }, [lat, lng, zoom]);

  return (
    <div
      ref={containerRef}
      className={`relative z-0 w-full overflow-hidden rounded-xl border border-border bg-[#e8dfd1] ${heightClass}`}
    />
  );
}
