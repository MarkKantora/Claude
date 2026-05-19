'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Loader } from '@googlemaps/js-api-loader';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import { useDataLayer } from '@/hooks/useDataLayer';
import type { Location } from '@/types/database';

type DirectionsOS = 'ios' | 'android' | 'other';

function detectOS(): DirectionsOS {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'other';
}

function buildDirectionsUrl(lat: number, lng: number): string {
  const os = detectOS();
  if (os === 'ios') {
    return `comgooglemaps://?daddr=${lat},${lng}&directionsmode=walking`;
  }
  if (os === 'android') {
    return `intent://maps.google.com/maps?daddr=${lat},${lng}#Intent;scheme=https;package=com.google.android.apps.maps;end`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

const BLUE_PIN_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="32" height="40" viewBox="0 0 32 40">
  <path d="M16 0C7.163 0 0 7.163 0 16c0 10 16 24 16 24S32 26 32 16C32 7.163 24.837 0 16 0z"
    fill="#3b82f6" stroke="#1d4ed8" stroke-width="1.5"/>
  <circle cx="16" cy="16" r="6" fill="white" opacity="0.9"/>
</svg>
`;

const GOLD_PIN_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="36" height="46" viewBox="0 0 36 46">
  <path d="M18 0C8.059 0 0 8.059 0 18c0 11.5 18 28 18 28S36 29.5 36 18C36 8.059 27.941 0 18 0z"
    fill="#f59e0b" stroke="#d97706" stroke-width="1.5"/>
  <circle cx="18" cy="18" r="7" fill="white" opacity="0.95"/>
  <text x="18" y="22" text-anchor="middle" font-size="10" fill="#d97706" font-weight="bold">★</text>
</svg>
`;

function svgToDataUrl(svg: string): string {
  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg.trim());
}

const CATEGORY_COLORS: Record<string, string> = {
  beach: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
  market: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  food: 'bg-red-500/20 text-red-300 border-red-500/30',
  hotel: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  activity: 'bg-green-500/20 text-green-300 border-green-500/30',
  bar: 'bg-pink-500/20 text-pink-300 border-pink-500/30',
};

function categoryClass(cat: string | null): string {
  if (!cat) return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
  return CATEGORY_COLORS[cat.toLowerCase()] ?? 'bg-blue-500/20 text-blue-300 border-blue-500/30';
}

interface BottomSheetProps {
  location: Location;
  onClose: () => void;
  onGetDirections: (location: Location) => void;
}

function BottomSheet({ location, onClose, onGetDirections }: BottomSheetProps) {
  return (
    <motion.div
      key="bottom-sheet"
      initial={{ y: '100%', opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: '100%', opacity: 0 }}
      transition={{ type: 'spring', damping: 28, stiffness: 300 }}
      className="fixed bottom-0 left-0 right-0 z-50 max-w-lg mx-auto"
    >
      {/* Backdrop tap target */}
      <div
        className="fixed inset-0 bg-black/40 -z-10"
        onClick={onClose}
        aria-label="Close"
      />
      <div className="bg-[#16213e] rounded-t-3xl shadow-2xl border-t border-white/10 overflow-hidden">
        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-white/20" />
        </div>

        {/* Image placeholder */}
        <div className="mx-4 mt-2 mb-4 h-40 rounded-2xl bg-gradient-to-br from-[#0f3460] to-[#1a1a2e] flex items-center justify-center overflow-hidden border border-white/5">
          {location.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={location.image_url}
              alt={location.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-gray-600">
              <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
                <rect width="40" height="40" rx="8" fill="currentColor" fillOpacity="0.1" />
                <path
                  d="M8 28l8-8 5 5 6-7 9 10H8z"
                  fill="currentColor"
                  fillOpacity="0.4"
                />
                <circle cx="12" cy="16" r="3" fill="currentColor" fillOpacity="0.4" />
              </svg>
              <span className="text-xs text-gray-600">No image available</span>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="px-4 pb-6">
          <div className="flex items-start justify-between gap-3 mb-2">
            <h2 className="text-xl font-bold text-white leading-tight">{location.name}</h2>
            {location.category && (
              <span
                className={`flex-shrink-0 text-xs font-medium px-2.5 py-1 rounded-full border ${categoryClass(location.category)}`}
              >
                {location.category}
              </span>
            )}
          </div>

          {location.description && (
            <p className="text-gray-400 text-sm leading-relaxed mb-5">
              {location.description}
            </p>
          )}

          {location.is_premium && (
            <div className="flex items-center gap-2 mb-4 bg-yellow-500/10 border border-yellow-500/20 rounded-xl px-3 py-2">
              <span className="text-yellow-400 text-sm">★</span>
              <span className="text-yellow-300 text-xs font-medium">Premium Spot</span>
            </div>
          )}

          <button
            onClick={() => onGetDirections(location)}
            className="w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 active:scale-95 text-white font-semibold py-3.5 px-6 rounded-2xl shadow-lg shadow-blue-500/20 transition-all duration-150 flex items-center justify-center gap-2"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="3 11 22 2 13 21 11 13 3 11" />
            </svg>
            Get Directions
          </button>

          {location.website_url && (
            <a
              href={location.website_url}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full mt-3 text-center text-blue-400 text-sm py-2 hover:text-blue-300 transition-colors"
            >
              Visit Website →
            </a>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export default function MapPage() {
  const router = useRouter();
  const { push } = useDataLayer();
  const mapRef = useRef<HTMLDivElement>(null);
  const googleMapRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mapError, setMapError] = useState<string | null>(null);

  const handleGetDirections = useCallback(
    (location: Location) => {
      push({
        event: 'click_route_pin',
        location_name: location.name,
        lat: location.lat,
        lng: location.lng,
        category: location.category ?? 'unknown',
      });
      const url = buildDirectionsUrl(location.lat, location.lng);
      window.open(url, '_blank', 'noopener,noreferrer');
    },
    [push],
  );

  useEffect(() => {
    let cancelled = false;

    async function init() {
      // 1. Check auth + payment
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.replace('/');
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('payment_status')
        .eq('id', session.user.id)
        .single();

      if (profileError || !profile || profile.payment_status !== 'active') {
        router.replace('/');
        return;
      }

      if (cancelled) return;

      // 2. Load Google Maps
      const loader = new Loader({
        apiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY ?? '',
        version: 'weekly',
        libraries: ['marker'],
      });

      let google: typeof window.google;
      try {
        google = await loader.load();
      } catch {
        setMapError('Failed to load Google Maps. Please check your connection.');
        setIsLoading(false);
        return;
      }

      if (cancelled || !mapRef.current) return;

      // 3. Initialize map centred on Hua Hin
      const map = new google.maps.Map(mapRef.current, {
        center: { lat: 12.5684, lng: 99.9577 },
        zoom: 14,
        mapTypeId: 'roadmap',
        disableDefaultUI: false,
        zoomControl: true,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        styles: [
          { elementType: 'geometry', stylers: [{ color: '#1a1a2e' }] },
          { elementType: 'labels.text.stroke', stylers: [{ color: '#1a1a2e' }] },
          { elementType: 'labels.text.fill', stylers: [{ color: '#8ec3b9' }] },
          {
            featureType: 'road',
            elementType: 'geometry',
            stylers: [{ color: '#16213e' }],
          },
          {
            featureType: 'road',
            elementType: 'geometry.stroke',
            stylers: [{ color: '#212a37' }],
          },
          {
            featureType: 'water',
            elementType: 'geometry',
            stylers: [{ color: '#0f3460' }],
          },
          {
            featureType: 'poi',
            elementType: 'geometry',
            stylers: [{ color: '#16213e' }],
          },
          {
            featureType: 'transit',
            elementType: 'geometry',
            stylers: [{ color: '#2f3948' }],
          },
        ],
      });

      googleMapRef.current = map;

      // 4. Fetch locations
      const token = session.access_token;
      let locations: Location[] = [];

      try {
        const res = await fetch('/api/locations', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        locations = await res.json();
      } catch {
        setMapError('Failed to fetch locations. Please try again.');
        setIsLoading(false);
        return;
      }

      if (cancelled) return;

      // 5. Place markers
      locations.forEach((loc) => {
        const iconUrl = loc.is_premium ? svgToDataUrl(GOLD_PIN_SVG) : svgToDataUrl(BLUE_PIN_SVG);
        const iconSize = loc.is_premium
          ? new google.maps.Size(36, 46)
          : new google.maps.Size(32, 40);
        const iconAnchor = loc.is_premium
          ? new google.maps.Point(18, 46)
          : new google.maps.Point(16, 40);

        const marker = new google.maps.Marker({
          position: { lat: loc.lat, lng: loc.lng },
          map,
          title: loc.name,
          icon: {
            url: iconUrl,
            scaledSize: iconSize,
            anchor: iconAnchor,
          },
          animation: loc.is_premium ? google.maps.Animation.BOUNCE : undefined,
          zIndex: loc.is_premium ? 10 : 1,
        });

        // Stop bounce after a short time for premium markers
        if (loc.is_premium) {
          setTimeout(() => {
            marker.setAnimation(null);
          }, 2000);
        }

        marker.addListener('click', () => {
          if (!cancelled) setSelectedLocation(loc);
        });

        markersRef.current.push(marker);
      });

      setIsLoading(false);
    }

    init();

    return () => {
      cancelled = true;
      markersRef.current.forEach((m) => m.setMap(null));
      markersRef.current = [];
    };
  }, [router]);

  return (
    <div className="relative w-full h-screen bg-[#1a1a2e] overflow-hidden">
      {/* Map container */}
      <div ref={mapRef} className="map-container" />

      {/* Loading overlay */}
      <AnimatePresence>
        {isLoading && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="absolute inset-0 z-40 bg-[#1a1a2e] flex flex-col items-center justify-center gap-4"
          >
            <div className="w-12 h-12 rounded-full border-3 border-blue-500/30 border-t-blue-500 spinner" />
            <p className="text-gray-400 text-sm">Loading your map…</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error state */}
      {mapError && (
        <div className="absolute inset-0 z-40 bg-[#1a1a2e] flex flex-col items-center justify-center gap-4 px-8">
          <div className="text-4xl">⚠️</div>
          <p className="text-white font-semibold text-center">{mapError}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-blue-600 text-white px-6 py-3 rounded-2xl font-medium"
          >
            Retry
          </button>
        </div>
      )}

      {/* Bottom sheet */}
      <AnimatePresence>
        {selectedLocation && (
          <BottomSheet
            location={selectedLocation}
            onClose={() => setSelectedLocation(null)}
            onGetDirections={handleGetDirections}
          />
        )}
      </AnimatePresence>

      {/* Floating close button when sheet is open */}
      <AnimatePresence>
        {!isLoading && !mapError && !selectedLocation && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute top-4 right-4 z-30"
          >
            <div className="bg-[#16213e]/90 backdrop-blur-sm border border-white/10 rounded-2xl px-3 py-2 shadow-lg">
              <p className="text-gray-400 text-xs">Tap a pin for details</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
