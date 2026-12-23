'use client';

import 'leaflet/dist/leaflet.css';
import type { Map as LeafletMap, LayerGroup, Marker } from 'leaflet';
import { useEffect, useRef } from 'react';

export interface MapPoint {
  id: string;
  latitude: number;
  longitude: number;
  label: string;
  href?: string;
}

interface VenueMapProps {
  points: MapPoint[];
  /** Highlighted marker (e.g. the venue on its own page). */
  activeId?: string;
  /** "You are here" dot. */
  me?: { latitude: number; longitude: number } | null;
  /** Admin pin picker: click / drag to choose a location. */
  pickable?: boolean;
  onPick?: (lat: number, lng: number) => void;
  className?: string;
  zoom?: number;
}

const INDIA_CENTRE: [number, number] = [20.5937, 78.9629];

function pinHtml(active: boolean) {
  const fill = active ? 'var(--brand-primary)' : 'var(--brand-gold-deep)';
  return `<div style="width:26px;height:26px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${fill};border:3px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,.35)"></div>`;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}

/** OpenStreetMap via Leaflet: free, no API key. Loaded only in the browser. */
export function VenueMap({ points, activeId, me, pickable, onPick, className = '', zoom }: VenueMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const layerRef = useRef<LayerGroup | null>(null);
  const pickRef = useRef<Marker | null>(null);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    void import('leaflet').then((L) => {
      if (cancelled || !containerRef.current || mapRef.current) return;
      const map = L.map(containerRef.current, { scrollWheelZoom: false, attributionControl: true }).setView(INDIA_CENTRE, 5);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      layerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      if (pickable) {
        map.on('click', (e) => onPickRef.current?.(e.latlng.lat, e.latlng.lng));
      }
      map.fire('wedora:ready');
      setTimeout(() => map.invalidateSize(), 50);
    });
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      layerRef.current = null;
      pickRef.current = null;
    };
  }, [pickable]);

  // Draw markers whenever the data changes.
  const key = JSON.stringify([points, activeId, me]);
  useEffect(() => {
    let cancelled = false;
    const draw = () =>
      import('leaflet').then((L) => {
        const map = mapRef.current;
        const layer = layerRef.current;
        if (cancelled || !map || !layer) return;
        layer.clearLayers();
        const bounds: [number, number][] = [];
        for (const p of points) {
          const active = p.id === activeId;
          const marker = L.marker([p.latitude, p.longitude], {
            icon: L.divIcon({ html: pinHtml(active), className: '', iconSize: [26, 26], iconAnchor: [13, 26] }),
            draggable: Boolean(pickable),
            zIndexOffset: active ? 1000 : 0,
          });
          const label = escapeHtml(p.label);
          marker.bindPopup(p.href ? `<a href="${escapeHtml(p.href)}" style="font-weight:600">${label}</a>` : `<strong>${label}</strong>`);
          if (pickable) {
            marker.on('dragend', () => {
              const ll = marker.getLatLng();
              onPickRef.current?.(ll.lat, ll.lng);
            });
            pickRef.current = marker;
          }
          marker.addTo(layer);
          bounds.push([p.latitude, p.longitude]);
        }
        if (me) {
          L.circleMarker([me.latitude, me.longitude], {
            radius: 8,
            color: '#fff',
            weight: 3,
            fillColor: '#2563eb',
            fillOpacity: 1,
          })
            .bindPopup('You are here')
            .addTo(layer);
          bounds.push([me.latitude, me.longitude]);
        }
        if (bounds.length === 1) {
          map.setView(bounds[0], zoom ?? 14);
        } else if (bounds.length > 1) {
          map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
        }
      });
    if (mapRef.current) {
      void draw();
    } else {
      const t = setInterval(() => {
        if (mapRef.current) {
          clearInterval(t);
          void draw();
        }
      }, 60);
      return () => {
        cancelled = true;
        clearInterval(t);
      };
    }
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, pickable, zoom]);

  return (
    <div
      ref={containerRef}
      className={`relative z-0 overflow-hidden rounded-2xl border border-border-subtle bg-subtle ${className}`}
      aria-label="Map"
    />
  );
}
