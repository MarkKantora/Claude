import Link from 'next/link';

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-[#1a1a2e] flex flex-col">
      {/* Hero Section with blurred map preview */}
      <div className="relative flex-1 flex flex-col">
        {/* Map preview background */}
        <div className="absolute inset-0 overflow-hidden">
          <div
            className="absolute inset-0 bg-gradient-to-br from-[#0f3460] via-[#16213e] to-[#1a1a2e]"
            style={{
              backgroundImage: `
                radial-gradient(circle at 20% 30%, rgba(59, 130, 246, 0.15) 0%, transparent 50%),
                radial-gradient(circle at 80% 70%, rgba(16, 185, 129, 0.1) 0%, transparent 50%),
                radial-gradient(circle at 50% 50%, rgba(139, 92, 246, 0.05) 0%, transparent 70%)
              `,
            }}
          />
          {/* Simulated map grid lines */}
          <div className="absolute inset-0 opacity-10"
            style={{
              backgroundImage: `
                linear-gradient(rgba(59, 130, 246, 0.3) 1px, transparent 1px),
                linear-gradient(90deg, rgba(59, 130, 246, 0.3) 1px, transparent 1px)
              `,
              backgroundSize: '40px 40px',
            }}
          />
          {/* Blur overlay */}
          <div className="absolute inset-0 backdrop-blur-sm" />
          {/* Gradient overlay for text readability */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#1a1a2e] via-[#1a1a2e]/70 to-transparent" />
        </div>

        {/* Map pin decorations */}
        <div className="relative z-10 flex-1 flex flex-col">
          {/* Top decorative pins */}
          <div className="absolute top-16 left-8 w-3 h-3 rounded-full bg-blue-500 shadow-lg shadow-blue-500/50 animate-pulse" />
          <div className="absolute top-24 right-12 w-2 h-2 rounded-full bg-yellow-400 shadow-lg shadow-yellow-400/50 animate-pulse" style={{ animationDelay: '0.5s' }} />
          <div className="absolute top-32 left-1/3 w-2 h-2 rounded-full bg-green-400 shadow-lg shadow-green-400/50 animate-pulse" style={{ animationDelay: '1s' }} />
          <div className="absolute top-20 right-1/3 w-3 h-3 rounded-full bg-blue-400 shadow-lg shadow-blue-400/50 animate-pulse" style={{ animationDelay: '1.5s' }} />

          {/* Content */}
          <div className="flex-1 flex flex-col items-center justify-end pb-0 px-6 pt-24">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 bg-blue-500/20 border border-blue-500/30 rounded-full px-4 py-1.5 mb-6">
              <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
              <span className="text-blue-300 text-sm font-medium">50+ Curated Spots</span>
            </div>

            {/* Hero text */}
            <h1 className="text-4xl font-bold text-center text-white leading-tight mb-4">
              Discover Hua Hin{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-400">
                Like a Local
              </span>
            </h1>

            <p className="text-gray-300 text-center text-lg leading-relaxed mb-3 max-w-sm">
              Night markets, hidden beaches, rooftop bars, and secret street food spots — all in one offline-ready map.
            </p>

            {/* Feature pills */}
            <div className="flex flex-wrap justify-center gap-2 mb-10">
              {[
                '🏖️ Beaches',
                '🌙 Night Markets',
                '🍜 Street Food',
                '🏨 Hotels',
                '🎭 Activities',
              ].map((tag) => (
                <span
                  key={tag}
                  className="text-xs bg-white/10 text-gray-300 px-3 py-1 rounded-full border border-white/10"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom CTA section */}
      <div className="relative z-10 bg-[#1a1a2e] px-6 pb-10 pt-6">
        {/* Pricing info */}
        <div className="flex items-center justify-center gap-3 mb-6">
          <div className="text-center">
            <div className="flex items-baseline justify-center gap-1">
              <span className="text-3xl font-bold text-white">300</span>
              <span className="text-lg text-gray-400 font-medium">THB</span>
            </div>
            <p className="text-gray-500 text-sm">one-time purchase · lifetime access</p>
          </div>
        </div>

        {/* Value props */}
        <div className="space-y-2 mb-8">
          {[
            { icon: '✓', text: 'Works offline once loaded' },
            { icon: '✓', text: 'Turn-by-turn directions to every spot' },
            { icon: '✓', text: 'Curated by locals, updated regularly' },
          ].map(({ icon, text }) => (
            <div key={text} className="flex items-center gap-3">
              <span className="text-green-400 font-bold text-sm">{icon}</span>
              <span className="text-gray-300 text-sm">{text}</span>
            </div>
          ))}
        </div>

        {/* CTA Button */}
        <Link href="/checkout">
          <button className="w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-semibold text-lg py-4 px-6 rounded-2xl shadow-lg shadow-blue-500/30 transition-all duration-200 active:scale-95">
            Unlock the Map – 300 THB
          </button>
        </Link>

        <p className="text-gray-600 text-xs text-center mt-4">
          Secure payment via Stripe · Instant access
        </p>
      </div>
    </main>
  );
}
