import { memo, useEffect, useRef } from 'react';
import L from 'leaflet';
import { Link } from 'react-router-dom';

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

const ATTRIBUTION_URLS = {
  leaflet: 'https://leafletjs.com',
  openStreetMap: 'https://www.openstreetmap.org/copyright',
} as const;

const PIN_GEOMETRY: Readonly<Pick<L.IconOptions, 'iconSize' | 'iconAnchor'>> = {
  iconSize: [27, 39],
  iconAnchor: [13, 39],
};
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

const PIN_STYLES = {
  default: {
    icon: L.icon({ iconUrl: `${import.meta.env.BASE_URL}img/pin.svg`, ...PIN_GEOMETRY }),
    zIndexOffset: 0,
  },
  active: {
    icon: L.icon({ iconUrl: `${import.meta.env.BASE_URL}img/pin-active.svg`, ...PIN_GEOMETRY }),
    zIndexOffset: 1000,
  },
} as const;

const OffersMapView = ({ offers, city, activeOfferId = null, className = 'cities__map map', isInteractive = true }: MapProps) => {
  const mapContainerRef = useRef<HTMLElement | null>(null);
  const attributionRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const markersRef = useRef<Map<Offer['id'], L.Marker>>();
  const activeMarkerRef = useRef<L.Marker | undefined>();

  useEffect(() => {
    const attributionElement = attributionRef.current;

    if (!mapContainerRef.current || !attributionElement) {
      return;
    }

    const map = L.map(mapContainerRef.current, {
      attributionControl: false,
      dragging: isInteractive,
      touchZoom: isInteractive,
      scrollWheelZoom: isInteractive,
      doubleClickZoom: isInteractive,
      boxZoom: isInteractive,
      keyboard: isInteractive,
      zoomControl: isInteractive,
    });

    L.DomEvent.disableClickPropagation(attributionElement);

    L.tileLayer(TILE_URL, {
      maxZoom: MAP_MAX_ZOOM,
    }).addTo(map);

    mapInstanceRef.current = map;
    markersLayerRef.current = L.layerGroup().addTo(map);

    return () => {
      L.DomEvent.off(attributionElement);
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
        ...PIN_STYLES.default,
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
      activeMarkerRef.current?.setIcon(PIN_STYLES.default.icon).setZIndexOffset(PIN_STYLES.default.zIndexOffset);
      activeMarker?.setIcon(PIN_STYLES.active.icon).setZIndexOffset(PIN_STYLES.active.zIndexOffset);
      activeMarkerRef.current = activeMarker;
    }
  }, [activeOfferId, isInteractive, offers]);

  return (
    <section className={className} ref={mapContainerRef} aria-label="Map of rental offers">
      <div className="leaflet-bottom leaflet-right">
        <div className="leaflet-control-attribution leaflet-control" ref={attributionRef}>
          <Link to={ATTRIBUTION_URLS.leaflet} title="A JS library for interactive maps">Leaflet</Link>
          {' | © '}
          <Link to={ATTRIBUTION_URLS.openStreetMap}>OpenStreetMap</Link> contributors
        </div>
      </div>
    </section>
  );
};

export const OffersMap = memo(OffersMapView);
