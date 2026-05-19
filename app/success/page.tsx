'use client';

import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useDataLayer } from '@/hooks/useDataLayer';

type InstallState = 'ios' | 'android-prompt' | 'installed' | 'unsupported';

function detectInstallState(
  deferredPrompt: BeforeInstallPromptEvent | null,
): InstallState {
  if (typeof navigator === 'undefined') return 'unsupported';
  const ua = navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  if (isIOS) return 'ios';
  if (deferredPrompt) return 'android-prompt';
  if (window.matchMedia('(display-mode: standalone)').matches) return 'installed';
  return 'unsupported';
}

// The BeforeInstallPromptEvent is not in the standard TS lib
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const celebrationVariants = {
  hidden: { scale: 0, rotate: -180, opacity: 0 },
  visible: {
    scale: 1,
    rotate: 0,
    opacity: 1,
    transition: {
      type: 'spring',
      damping: 12,
      stiffness: 200,
      delay: 0.1,
    },
  },
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.2,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export default function SuccessPage() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id') ?? '';
  const { push } = useDataLayer();
  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const [installState, setInstallState] = useState<InstallState>('unsupported');
  const [installDone, setInstallDone] = useState(false);
  const hasFiredAnalytics = useRef(false);

  // Capture beforeinstallprompt before first render fires
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      deferredPromptRef.current = e as BeforeInstallPromptEvent;
      setInstallState('android-prompt');
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  useEffect(() => {
    if (hasFiredAnalytics.current) return;
    hasFiredAnalytics.current = true;

    push({
      event: 'purchase_complete',
      transaction_id: sessionId,
      value: 300,
      currency: 'THB',
    });

    setInstallState(detectInstallState(deferredPromptRef.current));
  }, [push, sessionId]);

  async function handleAddToHomeScreen() {
    if (installState === 'android-prompt' && deferredPromptRef.current) {
      await deferredPromptRef.current.prompt();
      const { outcome } = await deferredPromptRef.current.userChoice;
      if (outcome === 'accepted') {
        setInstallDone(true);
        setInstallState('installed');
      }
      deferredPromptRef.current = null;
    }
  }

  return (
    <main className="min-h-screen bg-[#1a1a2e] flex flex-col items-center justify-between px-6 py-10 overflow-hidden">
      {/* Celebration particles */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        {Array.from({ length: 12 }).map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 rounded-full"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 50}%`,
              backgroundColor: ['#3b82f6', '#f59e0b', '#10b981', '#8b5cf6', '#f43f5e'][i % 5],
            }}
            initial={{ opacity: 0, y: 0, scale: 0 }}
            animate={{
              opacity: [0, 1, 0],
              y: [0, -80 - Math.random() * 120],
              scale: [0, 1, 0.5],
              x: [(Math.random() - 0.5) * 80],
            }}
            transition={{
              duration: 1.5 + Math.random(),
              delay: Math.random() * 0.8,
              ease: 'easeOut',
            }}
          />
        ))}
      </div>

      <motion.div
        className="flex flex-col items-center gap-6 w-full max-w-sm"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Success icon */}
        <motion.div
          variants={celebrationVariants}
          className="w-24 h-24 rounded-full bg-green-500/20 border-2 border-green-500/40 flex items-center justify-center shadow-2xl shadow-green-500/20"
        >
          <svg
            width="48"
            height="48"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#4ade80"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </motion.div>

        {/* Heading */}
        <motion.div variants={itemVariants} className="text-center">
          <h1 className="text-3xl font-bold text-white mb-2">Payment Successful!</h1>
          <p className="text-gray-400 text-base leading-relaxed">
            Welcome to Hua Hin&apos;s best-kept secret spots.
          </p>
        </motion.div>

        {/* What's included */}
        <motion.div
          variants={itemVariants}
          className="w-full bg-[#16213e] border border-white/10 rounded-2xl p-4 space-y-3"
        >
          {[
            { icon: '📍', text: '50+ curated locations unlocked' },
            { icon: '⭐', text: 'Premium spots highlighted' },
            { icon: '🗺️', text: 'Turn-by-turn directions included' },
            { icon: '📶', text: 'Works offline after first load' },
          ].map(({ icon, text }) => (
            <div key={text} className="flex items-center gap-3">
              <span className="text-lg leading-none">{icon}</span>
              <span className="text-gray-300 text-sm">{text}</span>
            </div>
          ))}
        </motion.div>

        {/* Add to Home Screen */}
        {!installDone && installState !== 'installed' && installState !== 'unsupported' && (
          <motion.div
            variants={itemVariants}
            className="w-full bg-blue-500/10 border border-blue-500/20 rounded-2xl p-4"
          >
            <p className="text-blue-300 text-sm font-medium mb-3 text-center">
              Add to your home screen for the best experience
            </p>

            {installState === 'ios' && (
              <div className="space-y-3">
                <div className="flex items-start gap-3 text-gray-400 text-xs">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-300 font-bold text-xs">
                    1
                  </span>
                  <span>
                    Tap the{' '}
                    <span className="inline-flex items-center gap-1 text-blue-300">
                      {/* Safari share icon */}
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                        <polyline points="16 6 12 2 8 6" />
                        <line x1="12" y1="2" x2="12" y2="15" />
                      </svg>
                      Share
                    </span>{' '}
                    button in Safari
                  </span>
                </div>
                <div className="flex items-start gap-3 text-gray-400 text-xs">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-300 font-bold text-xs">
                    2
                  </span>
                  <span>
                    Scroll down and tap{' '}
                    <span className="text-blue-300">&quot;Add to Home Screen&quot;</span>
                  </span>
                </div>
                <div className="flex items-start gap-3 text-gray-400 text-xs">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-300 font-bold text-xs">
                    3
                  </span>
                  <span>Tap &quot;Add&quot; in the top right</span>
                </div>
              </div>
            )}

            {installState === 'android-prompt' && (
              <button
                onClick={handleAddToHomeScreen}
                className="w-full bg-blue-600 hover:bg-blue-500 active:scale-95 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-150 flex items-center justify-center gap-2"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
                  <line x1="12" y1="18" x2="12" y2="18" strokeWidth="3" />
                </svg>
                Add to Home Screen
              </button>
            )}
          </motion.div>
        )}

        {installDone && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full bg-green-500/10 border border-green-500/20 rounded-2xl p-3 text-center"
          >
            <p className="text-green-300 text-sm font-medium">
              App added to your home screen!
            </p>
          </motion.div>
        )}

        {/* CTA to map */}
        <motion.div variants={itemVariants} className="w-full">
          <Link href="/map">
            <button className="w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 active:scale-95 text-white font-semibold text-lg py-4 px-6 rounded-2xl shadow-lg shadow-blue-500/30 transition-all duration-150">
              Open the Map →
            </button>
          </Link>
        </motion.div>

        {sessionId && (
          <motion.p variants={itemVariants} className="text-gray-700 text-xs text-center">
            Order ref: {sessionId.slice(0, 24)}…
          </motion.p>
        )}
      </motion.div>
    </main>
  );
}
