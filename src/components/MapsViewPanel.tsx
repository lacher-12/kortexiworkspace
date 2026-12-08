import { useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin, MessageSquareQuote } from 'lucide-react';
import type { MapsPlaceCitation } from '../types/kortex';

interface MapsViewPanelProps {
  places: MapsPlaceCitation[];
  userLocation: { latitude: number; longitude: number } | null;
}

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

export function MapsViewPanel({
  places,
  userLocation,
  isLightTheme = false,
}: MapsViewPanelProps & { isLightTheme?: boolean }) {
  const [selectedPlace, setSelectedPlace] = useState<MapsPlaceCitation | null>(null);
  const [markerRef, marker] = useAdvancedMarkerRef();

  const center = userLocation
    ? { lat: userLocation.latitude, lng: userLocation.longitude }
    : { lat: 37.7749, lng: -122.4194 };

  return (
    <div className="mt-3 space-y-3">
      {/* Interactive Google Map Canvas when key is present */}
      {MAPS_API_KEY && (
        <div className="w-full h-56 rounded-2xl overflow-hidden bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
          <APIProvider apiKey={MAPS_API_KEY} libraries={['marker']}>
            <GoogleMap
              defaultCenter={center}
              defaultZoom={userLocation ? 13 : 11}
              mapId="DEMO_MAP_ID"
              colorScheme={isLightTheme ? 'LIGHT' : 'DARK'}
              gestureHandling="greedy"
              disableDefaultUI={false}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
            >
              <AdvancedMarker
                ref={markerRef}
                position={center}
                title={userLocation ? 'Your Location' : 'Default Map Focus'}
                onClick={() =>
                  setSelectedPlace(
                    places[0] || {
                      title: userLocation ? 'Your Current Area' : 'Map Focus',
                      uri: `https://www.google.com/maps/search/?api=1&query=${center.lat},${center.lng}`,
                      reviewSnippets: [],
                    }
                  )
                }
              >
                <Pin background="#0EA5E9" borderColor="#0369A1" glyphColor="#FFFFFF" />
              </AdvancedMarker>

              {selectedPlace && marker && (
                <InfoWindow anchor={marker} onCloseClick={() => setSelectedPlace(null)}>
                  <div className="p-1 text-xs text-slate-900 space-y-1 max-w-[200px]">
                    <p className="font-semibold">{selectedPlace.title}</p>
                    <a
                      href={selectedPlace.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sky-600 underline inline-flex items-center gap-1"
                    >
                      Open in Google Maps
                    </a>
                  </div>
                </InfoWindow>
              )}
            </GoogleMap>
          </APIProvider>
        </div>
      )}

      {/* Grounded Google Maps Place Links & Review Snippets */}
      {places.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {places.map((place, idx) => (
            <a
              key={`${place.uri}-${idx}`}
              href={place.uri}
              target="_blank"
              rel="noopener noreferrer"
              className="group p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] hover:border-sky-500/50 transition-colors flex flex-col justify-between gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
                  <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    {place.title}
                  </span>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-sky-500 shrink-0" />
              </div>

              {place.reviewSnippets.length > 0 && (
                <div className="space-y-1">
                  {place.reviewSnippets.map((snippet, sIdx) => (
                    <p
                      key={sIdx}
                      className="text-[11px] text-[var(--text-secondary)] flex items-start gap-1.5 line-clamp-2"
                    >
                      <MessageSquareQuote className="w-3 h-3 text-[var(--text-muted)] mt-0.5 shrink-0" />
                      <span>{snippet}</span>
                    </p>
                  ))}
                </div>
              )}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
