'use client';

import { useEffect, useState } from 'react';
import { useDataLayer } from '@/hooks/useDataLayer';

export default function CheckoutPage() {
  const { push } = useDataLayer();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    push({ event: 'begin_checkout' });

    async function startCheckout() {
      try {
        const res = await fetch('/api/create-checkout-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        });

        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body?.error ?? `Request failed with status ${res.status}`);
        }

        const { url } = await res.json();

        if (!url) {
          throw new Error('No checkout URL received from server.');
        }

        window.location.href = url;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Something went wrong.';
        setError(message);
      }
    }

    startCheckout();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (error) {
    return (
      <main className="min-h-screen bg-[#1a1a2e] flex flex-col items-center justify-center px-6">
        <div className="text-4xl mb-4">⚠️</div>
        <h1 className="text-xl font-bold text-white mb-2 text-center">Checkout Error</h1>
        <p className="text-gray-400 text-sm text-center mb-8 max-w-xs">{error}</p>
        <a
          href="/"
          className="bg-blue-600 hover:bg-blue-500 text-white font-semibold px-6 py-3 rounded-2xl transition-colors"
        >
          Go Back
        </a>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#1a1a2e] flex flex-col items-center justify-center px-6 gap-6">
      {/* Spinner */}
      <div className="relative">
        <div className="w-16 h-16 rounded-full border-4 border-blue-500/20 border-t-blue-500 animate-spin" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-8 h-8 rounded-full bg-blue-500/10 animate-pulse" />
        </div>
      </div>

      <div className="text-center">
        <h1 className="text-xl font-bold text-white mb-2">Redirecting to Checkout</h1>
        <p className="text-gray-400 text-sm">
          Setting up your secure payment via Stripe…
        </p>
      </div>

      {/* Security badge */}
      <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/20 rounded-xl px-4 py-2 mt-2">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-green-400"
        >
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
        <span className="text-green-300 text-xs font-medium">Secured by Stripe</span>
      </div>
    </main>
  );
}
