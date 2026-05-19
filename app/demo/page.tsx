'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Loader } from '@googlemaps/js-api-loader';
import { motion, AnimatePresence } from 'framer-motion';
import { useDataLayer } from '@/hooks/useDataLayer';
import type { Location } from '@/types/database';

// Hardcoded demo locations — mirrors supabase/seed.sql
const DEMO_LOCATIONS: Location[] = [
  {
    id: 1,
    name: 'Cicada Market',
    description: 'Vibrant weekend art market with local crafts, street food, and live music.',
    category: 'market',
    lat: 12.5509,
    lng: 99.9579,
    image_url: null,
    is_premium: false,
    website_url: null,
    created_at: '',
  },
  {
    id: 2,
    name: 'Vana Nava Water Jungle',
    description: "Thailand's first water jungle park with thrilling slides and lazy rivers.",
    category: 'attraction',
    lat: 12.57,
    lng: 99.951,
    image_url: null,
    is_premium: false,
    website_url: null,
    created_at: '',
  },
  {
    id: 3,
    name: 'Hua Hin Night Market',
    description:
      'The original night market in the heart of Hua Hin. Fresh seafood and Thai street food.',
    category: 'market',
    lat: 12.5684,
    lng: 99.9576,
    image_url: null,
    is_premium: false,
    website_url: null,
    created_at: '',
  },
  {
    id: 4,
    name: 'Khao Takiab Beach',
    description: 'Scenic beach at the foot of Monkey Mountain. Quieter than the main beach.',
    category: 'beach',
    lat: 12.5216,
    lng: 99.964,
    image_url: null,
    is_premium: false,
    website_url: null,
    created_at: '',
  },
  {
    id: 5,
    name: 'Hua Hin Beach',
    description: 'The main stretch of Hua Hin beach, 5km of white sand.',
    category: 'beach',
    lat: 12.5684,
    lng: 99.9636,
    image_url: null,
    is_premium: false,
    website_url: null,
    created_at: '',
  },
  {
    id: 6,
    name: 'Hua Hin Fishing',
    description:
      'Premier sport fishing charters in Hua Hin. Book your deep sea adventure today!',
    category: 'sponsored',
    lat: 12.575,
    lng: 99.948,
    image_url: '/images/huahin-fishing.jpg',
    is_premium: true,
    website_url: 'https://huahin-fishing.com',
    created_at: '',
  },
  {
    id: 7,
    name: 'Plearn Wan Vintage Village',
    description:
      "Nostalgic Thai village recreating 1950s–1960s Hua Hin life. Vintage shops and Thai snacks.",
    category: 'attraction',
    lat: 12.5798,
    lng: 99.9503,
    image_url: null,
    is_premium: false,
    website_url: null,
    created_at: '',
  },
  {
    id: 8,
    name: 'Chat Chai Market',
    description:
      'Local fresh market, beloved by residents. Best for early morning Thai breakfast.',
    category: 'market',
    lat: 12.572,
    lng: 99.959,
    image_url: null,
    is_premium: false,
    website_url: null,
    created_at: '',
  },
];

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
  if (os === 'ios') return `comgooglemaps://?daddr=${lat},${lng}&directionsmode=walking`;
  if (os === 'android')
    return `intent://maps.google.com/maps?daddr=${lat},${lng}#Intent;scheme=https;package=com.google.android.apps.maps;end`;
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

const BLUE_PIN_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="32" height="40" viewBox="0 0 32 40">
  <path d="M16 0C7.163 0 0 7.163 0 16c0 10 16 24 16 24S32 26 32 16C32 7.163 24.837 0 16 0z"
    fill="#3b82f6" stroke="#1d4ed8" stroke-width="1.5"/>
  <circle cx="16" cy="16" r="6" fill="white" opacity="0.9"/>
</svg>`;

const GOLD_PIN_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="36" height="46" viewBox="0 0 36 46">
  <path d="M18 0C8.059 0 0 8.059 0 18c0 11.5 18 28 18 28S36 29.5 36 18C36 8.059 27.941 0 18 0z"
    fill="#f59e0b" stroke="#d97706" stroke-width="1.5"/>
  <circle cx="18" cy="18" r="7" fill="white" opacity="0.95"/>
  <text x="18" y="22" text-anchor="middle" font-size="10" fill="#d97706" font-weight="bold">★</text>
</svg>`;

function svgToDataUrl(svg: string): string {
  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg.trim());
}

const CATEGORY_COLORS: Record<string, string> = {
  beach: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
  market: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  attraction: 'bg-green-500/20 text-green-300 border-green-500/30',
  sponsored: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
};

function categoryClass(cat: string | null): string {
  if (!cat) return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
  return CATEGORY_COLORS[cat.toLowerCase()] ?? 'bg-blue-500/20 text-blue-300 border-blue-500/30';
}

function BottomSheet({
  location,
  onClose,
  onGetDirections,
}: {
  location: Location;
  onClose: () => void;
  onGetDirections: (loc: Location) => void;
}) {
  return (
    <motion.div
      key="sheet"
      initial={{ y: '100%', opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: '100%', opacity: 0 }}
      transition={{ type: 'spring', damping: 28, stiffness: 300 }}
      className="fixed bottom-0 left-0 right-0 z-50 max-w-lg mx-auto"
    >
      <div className="fixed inset-0 bg-black/40 -z-10" onClick={onClose} />
      <div className="bg-[#16213e] rounded-t-3xl shadow-2xl border-t border-white/10">
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-white/20" />
        </div>
        <div className="mx-4 mt-2 mb-4 h-36 rounded-2xl bg-gradient-to-br from-[#0f3460] to-[#1a1a2e] flex items-center justify-center border border-white/5">
          <div className="flex flex-col items-center gap-2 text-gray-600">
            <svg width="36" height="36" viewBox="0 0 40 40" fill="none">
              <rect width="40" height="40" rx="8" fill="currentColor" fillOpacity="0.1" />
              <path d="M8 28l8-8 5 5 6-7 9 10H8z" fill="currentColor" fillOpacity="0.4" />
              <circle cx="12" cy="16" r="3" fill="currentColor" fillOpacity="0.4" />
            </svg>
            <span className="text-xs text-gray-600">Photo coming soon</span>
          </div>
        </div>
        <div className="px-4 pb-safe-or-6 pb-6">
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
            <p className="text-gray-400 text-sm leading-relaxed mb-5">{location.description}</p>
          )}
          {location.is_premium && (
            <div className="flex items-center gap-2 mb-4 bg-yellow-500/10 border border-yellow-500/20 rounded-xl px-3 py-2">
              <span className="text-yellow-400 text-sm">★</span>
              <span className="text-yellow-300 text-xs font-medium">Sponsored Listing</span>
            </div>
          )}
          <button
            onClick={() => onGetDirections(location)}
            className="w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 active:scale-95 text-white font-semibold py-3.5 px-6 rounded-2xl shadow-lg shadow-blue-500/20 transition-all duration-150 flex items-center justify-center gap-2"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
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

export default function DemoPage() {
  const { push } = useDataLayer();
  const mapRef = useRef<HTMLDivElement>(null);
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
      const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;
      if (!apiKey) {
        setMapError('Google Maps API key is not configured.');
        setIsLoading(false);
        return;
      }

      const loader = new Loader({ apiKey, version: 'weekly', libraries: ['marker'] });

      let googleObj: typeof window.google;
      try {
        googleObj = await loader.load();
      } catch {
        setMapError('Failed to load Google Maps. Check your connection and API key.');
        setIsLoading(false);
        return;
      }

      if (cancelled || !mapRef.current) return;

      const map = new googleObj.maps.Map(mapRef.current, {
        center: { lat: 12.5684, lng: 99.9577 },
        zoom: 13,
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
          { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#16213e' }] },
          {
            featureType: 'road',
            elementType: 'geometry.stroke',
            stylers: [{ color: '#212a37' }],
          },
          { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0f3460' }] },
          { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#16213e' }] },
        ],
      });

      DEMO_LOCATIONS.forEach((loc) => {
        const iconUrl = loc.is_premium ? svgToDataUrl(GOLD_PIN_SVG) : svgToDataUrl(BLUE_PIN_SVG);
        const size = loc.is_premium
          ? new googleObj.maps.Size(36, 46)
          : new googleObj.maps.Size(32, 40);
        const anchor = loc.is_premium
          ? new googleObj.maps.Point(18, 46)
          : new googleObj.maps.Point(16, 40);

        const marker = new googleObj.maps.Marker({
          position: { lat: loc.lat, lng: loc.lng },
          map,
          title: loc.name,
          icon: { url: iconUrl, scaledSize: size, anchor },
          animation: loc.is_premium ? googleObj.maps.Animation.BOUNCE : undefined,
          zIndex: loc.is_premium ? 10 : 1,
        });

        if (loc.is_premium) setTimeout(() => marker.setAnimation(null), 2000);

        marker.addListener('click', () => {
          if (!cancelled) setSelectedLocation(loc);
        });
      });

      if (!cancelled) setIsLoading(false);
    }

    init();
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="relative w-full h-screen bg-[#1a1a2e] overflow-hidden">
      {/* Demo banner */}
      <div className="absolute top-0 left-0 right-0 z-30 bg-gradient-to-r from-yellow-600/90 to-orange-600/90 backdrop-blur-sm px-4 py-2 flex items-center justify-between gap-3">
        <p className="text-white text-xs font-medium">
          🗺️ <span className="font-bold">DEMO MODE</span> — 8 of 50+ locations
        </p>
        <a
          href="/"
          className="flex-shrink-0 bg-white text-orange-700 text-xs font-bold px-3 py-1.5 rounded-full hover:bg-orange-50 transition-colors"
        >
          Unlock All – 300 THB
        </a>
      </div>

      {/* Map container */}
      <div ref={mapRef} className="absolute inset-0" style={{ paddingTop: '40px' }} />

      {/* Loading overlay */}
      <AnimatePresence>
        {isLoading && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="absolute inset-0 z-40 bg-[#1a1a2e] flex flex-col items-center justify-center gap-4"
          >
            <div
              className="w-12 h-12 rounded-full border-4 border-blue-500/30 border-t-blue-500"
              style={{ animation: 'spin 0.8s linear infinite' }}
            />
            <p className="text-gray-400 text-sm">Loading Hua Hin map…</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error state */}
      {mapError && (
        <div className="absolute inset-0 z-40 bg-[#1a1a2e] flex flex-col items-center justify-center gap-4 px-8 text-center">
          <div className="text-4xl">⚠️</div>
          <p className="text-white font-semibold">{mapError}</p>
          <p className="text-gray-400 text-sm">
            Add <code className="bg-white/10 px-1 rounded">NEXT_PUBLIC_GOOGLE_MAPS_KEY</code> to
            your Vercel environment variables.
          </p>
        </div>
      )}

      {/* Hint tooltip */}
      <AnimatePresence>
        {!isLoading && !mapError && !selectedLocation && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 0.5 }}
            className="absolute top-14 right-4 z-20"
          >
            <div className="bg-[#16213e]/90 backdrop-blur-sm border border-white/10 rounded-2xl px-3 py-2 shadow-lg">
              <p className="text-gray-400 text-xs">Tap a pin for details</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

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

      <style jsx global>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
