import { memo, useEffect, useRef } from 'react';
import L from 'leaflet';

import { MAP_MAX_ZOOM } from '@/const';
import type { Offer } from '@/types/offer';
import 'leaflet/dist/leaflet.css';
import './map.css';

type MapOffer = Pick<Offer, 'id' | 'title' | 'location'>;

interface MapProps {
  offers: MapOffer[];
  city: Offer['city'];
  className?: string;
  activeOfferId?: Offer['id'] | null;
  isInteractive?: boolean;
}

const PIN_SIZE: L.PointTuple = [27, 39];
const PIN_ANCHOR: L.PointTuple = [13, 39];
const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const PIN_STYLES = {
  Default: {
    icon: L.icon({ iconUrl: `${import.meta.env.BASE_URL}img/pin.svg`, iconSize: PIN_SIZE, iconAnchor: PIN_ANCHOR }),
    zIndexOffset: 0,
  },
  Active: {
    icon: L.icon({ iconUrl: `${import.meta.env.BASE_URL}img/pin-active.svg`, iconSize: PIN_SIZE, iconAnchor: PIN_ANCHOR }),
    zIndexOffset: 1000,
  },
} as const;

const OffersMapView = ({ offers, city, activeOfferId = null, className = 'cities__map map', isInteractive = true }: MapProps) => {
  const mapContainerRef = useRef<HTMLElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const markersRef = useRef<Map<Offer['id'], L.Marker>>();
  const activeMarkerRef = useRef<L.Marker | undefined>();

  useEffect(() => {
    if (!mapContainerRef.current) {
      return;
    }

    const map = L.map(mapContainerRef.current, {
      dragging: isInteractive,
      touchZoom: isInteractive,
      scrollWheelZoom: isInteractive,
      doubleClickZoom: isInteractive,
      boxZoom: isInteractive,
      keyboard: isInteractive,
      zoomControl: isInteractive,
    });

    L.tileLayer(TILE_URL, {
      attribution: TILE_ATTRIBUTION,
      maxZoom: MAP_MAX_ZOOM,
    }).addTo(map);

    mapInstanceRef.current = map;
    markersLayerRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
      markersRef.current = undefined;
      activeMarkerRef.current = undefined;
    };
  }, [isInteractive]);

  useEffect(() => {
    mapInstanceRef.current?.setView(
      [city.location.latitude, city.location.longitude],
      city.location.zoom
    );
  }, [city.location.latitude, city.location.longitude, city.location.zoom, isInteractive]);

  useEffect(() => {
    const markersLayer = markersLayerRef.current;

    if (!markersLayer) {
      return;
    }

    markersLayer.clearLayers();
    const markers = new Map<Offer['id'], L.Marker>();
    markersRef.current = markers;
    activeMarkerRef.current = undefined;

    for (const offer of offers) {
      const marker = L.marker([offer.location.latitude, offer.location.longitude], {
        ...PIN_STYLES.Default,
        title: offer.title,
        alt: offer.title,
        interactive: false,
        keyboard: false,
      }).addTo(markersLayer);
      markers.set(offer.id, marker);
    }
  }, [isInteractive, offers]);

  useEffect(() => {
    const activeMarker = activeOfferId === null ? undefined : markersRef.current?.get(activeOfferId);

    if (activeMarkerRef.current !== activeMarker) {
      activeMarkerRef.current?.setIcon(PIN_STYLES.Default.icon).setZIndexOffset(PIN_STYLES.Default.zIndexOffset);
      activeMarker?.setIcon(PIN_STYLES.Active.icon).setZIndexOffset(PIN_STYLES.Active.zIndexOffset);
      activeMarkerRef.current = activeMarker;
    }
  }, [activeOfferId, isInteractive, offers]);

  return <section className={className} ref={mapContainerRef} aria-label="Map of rental offers" />;
};

export const OffersMap = memo(OffersMapView);
