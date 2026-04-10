import Link from "next/link";
import {
  Zap,
  Star,
  BarChart3,
  QrCode,
  MessageSquare,
  TrendingUp,
  Sparkles,
  Globe,
  Users,
  ArrowRight,
  MapPin,
  Target,
  MessageCircle,
} from "lucide-react";

// JSON-LD Structured Data for SEO
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "ProRank.in",
      url: "https://www.prorank.in",
      description: "AI-powered Google Business Profile automation platform. Auto-publish posts, reply to reviews, optimize your profile & beat competitors.",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "INR",
        description: "Free trial available",
      },
    },
    {
      "@type": "Organization",
      name: "ProRank.in",
      url: "https://www.prorank.in",
      logo: "https://www.prorank.in/og-image.png",
      description: "AI-powered Google Business Profile, Facebook & Instagram automation platform for local businesses in India.",
      sameAs: [
        "https://www.facebook.com/profile.php?id=122104648509275094",
      ],
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer service",
        availableLanguage: ["English", "Hindi"],
      },
    },
    {
      "@type": "WebSite",
      name: "ProRank.in",
      url: "https://www.prorank.in",
      potentialAction: {
        "@type": "SearchAction",
        target: "https://www.prorank.in/?q={search_term_string}",
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

const features = [
  {
    icon: MessageCircle,
    title: "WhatsApp Business Agent",
    description: "Manage your entire business from WhatsApp. Generate posts, view reviews, run audits — just by chatting.",
    color: "bg-green-50 text-green-600 border-green-100",
    badge: "★ Unique",
  },
  {
    icon: Sparkles,
    title: "AI Post Generation",
    description: "Generate stunning posts with AI-crafted images and captions for Google, Facebook & Instagram.",
    color: "bg-blue-50 text-blue-600 border-blue-100",
  },
  {
    icon: MessageSquare,
    title: "Smart Review Replies",
    description: "Auto-reply to Google reviews with AI that understands context, tone, and sentiment.",
    color: "bg-emerald-50 text-emerald-600 border-emerald-100",
  },
  {
    icon: QrCode,
    title: "Magic QR System",
    description: "Filter negative feedback privately. Redirect happy customers to leave 5-star public reviews.",
    color: "bg-purple-50 text-purple-600 border-purple-100",
  },
  {
    icon: BarChart3,
    title: "GMB Health Audit",
    description: "Score your Google Business Profile out of 100 and get actionable optimization tips.",
    color: "bg-orange-50 text-orange-600 border-orange-100",
  },
  {
    icon: Target,
    title: "Competitor Intelligence",
    description: "AI-powered analysis of what your local competitors are doing right — and where they're vulnerable.",
    color: "bg-red-50 text-red-600 border-red-100",
  },
  {
    icon: MapPin,
    title: "Multi-Location Dashboard",
    description: "Manage Google, Facebook & Instagram for all your business locations from one powerful dashboard.",
    color: "bg-indigo-50 text-indigo-600 border-indigo-100",
  },
];

const stats = [
  { value: "500", label: "Free AI Coins on Signup" },
  { value: "6+", label: "Powerful AI Features" },
  { value: "99.9%", label: "Uptime Guaranteed" },
  { value: "3", label: "Platforms Connected" },
];

const steps = [
  {
    step: "01",
    title: "Connect Your Business",
    description: "Link your Google Business Profile, Facebook Page, and Instagram account in under 2 minutes.",
    icon: Globe,
  },
  {
    step: "02",
    title: "Let AI Take Over",
    description: "Our AI generates posts, replies to reviews, audits your profile, and monitors competitors — automatically.",
    icon: Sparkles,
  },
  {
    step: "03",
    title: "Watch Your Rankings Climb",
    description: "See your Google Maps ranking improve, review count grow, and foot traffic increase — while you sleep.",
    icon: TrendingUp,
  },
];

// Platform SVG logos for the integration strip
function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" width="32" height="32" fill="none">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z" fill="#4285F4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z" fill="#34A853"/>
      <path d="M5.84 14.09A6.97 6.97 0 0 1 5.48 12c0-.72.13-1.43.36-2.09V7.07H2.18A11.96 11.96 0 0 0 .96 12c0 1.94.46 3.77 1.22 5.33l3.66-2.84Z" fill="#FBBC05"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.77 14.97.5 12 .5 7.7.5 3.99 2.97 2.18 6.67l3.66 2.84c.87-2.6 3.3-4.13 6.16-4.13Z" fill="#EA4335"/>
    </svg>
  );
}
function InstagramLogo() {
  return (
    <svg viewBox="0 0 24 24" width="32" height="32" fill="none">
      <defs><linearGradient id="ig" x1="0" y1="24" x2="24" y2="0"><stop offset="0%" stopColor="#feda75"/><stop offset="25%" stopColor="#fa7e1e"/><stop offset="50%" stopColor="#d62976"/><stop offset="75%" stopColor="#962fbf"/><stop offset="100%" stopColor="#4f5bd5"/></linearGradient></defs>
      <rect x="2" y="2" width="20" height="20" rx="5" stroke="url(#ig)" strokeWidth="2"/><circle cx="12" cy="12" r="4.5" stroke="url(#ig)" strokeWidth="2"/><circle cx="17.5" cy="6.5" r="1.2" fill="url(#ig)"/>
    </svg>
  );
}
function FacebookLogo() {
  return (
    <svg viewBox="0 0 24 24" width="32" height="32"><path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.018 1.792-4.687 4.533-4.687 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.93-1.956 1.886v2.276h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073Z" fill="#1877F2"/></svg>
  );
}
function WhatsAppLogo() {
  return (
    <svg viewBox="0 0 24 24" width="32" height="32"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.174.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.019-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.174-.008-.372-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" fill="#25D366"/></svg>
  );
}
function GoogleMapsLogo() {
  return (
    <svg viewBox="0 0 24 24" width="32" height="32"><path d="M12 0C7.31 0 3.5 3.81 3.5 8.5c0 6.48 7.18 14.27 7.49 14.61a1.38 1.38 0 0 0 2.02 0c.31-.34 7.49-8.13 7.49-14.61C20.5 3.81 16.69 0 12 0Zm0 12.5a4 4 0 1 1 0-8 4 4 0 0 1 0 8Z" fill="#EA4335"/></svg>
  );
}
function N8nLogo() {
  return (
    <svg viewBox="0 0 24 24" width="32" height="32"><rect width="24" height="24" rx="4" fill="#FF6D5A"/><text x="12" y="16" textAnchor="middle" fill="white" fontWeight="800" fontSize="11" fontFamily="Arial">n8n</text></svg>
  );
}
function ZapierLogo() {
  return (
    <svg viewBox="0 0 24 24" width="32" height="32"><path d="M15.186 12l4.007-4.007a1.5 1.5 0 0 0 0-2.121l-.728-.728a1.5 1.5 0 0 0-2.121 0L12.337 9.15h-3.85L6.08 5.144a1.5 1.5 0 0 0-2.121 0l-.728.728a1.5 1.5 0 0 0 0 2.121L7.238 12l-4.007 4.007a1.5 1.5 0 0 0 0 2.121l.728.728a1.5 1.5 0 0 0 2.121 0l2.407-2.407v-3.85l4.007 4.007a1.5 1.5 0 0 0 2.121 0l.728-.728a1.5 1.5 0 0 0 0-2.121L12.337 12z" fill="#FF4A00"/></svg>
  );
}
function ZohoLogo() {
  return (
    <svg viewBox="0 0 24 24" width="32" height="32"><rect width="24" height="24" rx="4" fill="#1C8ADB"/><text x="12" y="16" textAnchor="middle" fill="white" fontWeight="700" fontSize="9" fontFamily="Arial">Zoho</text></svg>
  );
}

const platformLogos = [GoogleLogo, InstagramLogo, FacebookLogo, WhatsAppLogo, GoogleMapsLogo, N8nLogo, ZapierLogo, ZohoLogo];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">
      {/* JSON-LD Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* ═══════ NAVBAR ═══════ */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-emerald-600 flex items-center justify-center shadow-sm">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900 tracking-tight">Pro<span className="text-emerald-600">Rank</span><span className="text-gray-400 font-semibold">.in</span></span>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            <Link href="#features" className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
              Features
            </Link>
            <Link href="/pricing" className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
              Pricing
            </Link>
            <Link href="#how-it-works" className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
              How It Works
            </Link>
            <Link href="/franchise" className="text-sm font-medium text-emerald-600 hover:text-emerald-700 transition-colors flex items-center gap-1">
              <Users className="w-3.5 h-3.5" />
              Franchise
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors px-4 py-2"
            >
              Log in
            </Link>
            <Link
              href="/login"
              className="text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-lg transition-all shadow-sm hover:shadow-md"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* ═══════ HERO ═══════ */}
      <section className="relative pt-32 pb-20 px-6 overflow-hidden">
        {/* Subtle background pattern */}
        <div className="absolute inset-0 bg-gradient-to-b from-emerald-50/50 via-white to-white pointer-events-none" />

        <div className="max-w-5xl mx-auto text-center relative">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-sm text-emerald-700 font-medium mb-8">
            <Zap className="w-4 h-4" />
            <span>AI-Powered Reputation Management</span>
          </div>

          {/* Headline */}
          <h1 className="text-5xl md:text-7xl font-extrabold leading-[1.1] mb-6 text-gray-900 tracking-tight">
            Own Your
            <br />
            <span className="text-emerald-600">Local Presence.</span>
          </h1>

          {/* Subtitle */}
          <p className="text-lg md:text-xl text-gray-500 max-w-2xl mx-auto mb-10 leading-relaxed">
            ProRank helps local businesses rank #1 on Google Maps, collect 5-star reviews on autopilot, and generate AI-powered social posts — from one intelligent dashboard.
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/login"
              className="group flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-8 py-4 rounded-xl text-lg transition-all shadow-lg shadow-emerald-600/20 hover:shadow-emerald-600/30"
            >
              Start Free — 500 AI Coins
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link
              href="#how-it-works"
              className="flex items-center gap-2 bg-white text-gray-700 font-medium px-8 py-4 rounded-xl text-lg border border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition-all"
            >
              <Globe className="w-5 h-5 text-gray-400" />
              See How It Works
            </Link>
          </div>

          {/* Trust line */}
          <p className="text-gray-400 text-sm mt-8">
            No credit card required • 500 free coins • Setup in 2 minutes
          </p>
        </div>
      </section>

      {/* ═══════ PLATFORM INTEGRATION STRIP ═══════ */}
      <section className="py-8 px-6 border-y border-gray-100 bg-gray-50/30 overflow-hidden">
        <p className="text-center text-xs font-semibold text-gray-400 uppercase tracking-widest mb-6">
          Works with the platforms you already use
        </p>
        <div className="relative">
          {/* Fade edges */}
          <div className="absolute left-0 top-0 bottom-0 w-20 bg-gradient-to-r from-gray-50/90 to-transparent z-10 pointer-events-none" />
          <div className="absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-l from-gray-50/90 to-transparent z-10 pointer-events-none" />

          {/* Scrolling strip */}
          <div className="flex animate-scroll-x gap-16 w-max items-center">
            {[...platformLogos, ...platformLogos, ...platformLogos].map((Logo, i) => (
              <div
                key={i}
                className="shrink-0 opacity-40 hover:opacity-100 grayscale hover:grayscale-0 transition-all duration-300 cursor-default"
              >
                <Logo />
              </div>
            ))}
          </div>
        </div>

        <style>{`
          @keyframes scroll-x {
            0% { transform: translateX(0); }
            100% { transform: translateX(-33.33%); }
          }
          .animate-scroll-x {
            animation: scroll-x 25s linear infinite;
          }
          .animate-scroll-x:hover {
            animation-play-state: paused;
          }
        `}</style>
      </section>

      {/* ═══════ PRODUCT MOCKUP ═══════ */}
      <section className="px-6 py-16 relative z-10">
        <div className="max-w-5xl mx-auto">
          <div className="rounded-2xl border border-gray-200 bg-white shadow-2xl shadow-gray-200/50 overflow-hidden">
            {/* Browser chrome */}
            <div className="flex items-center gap-2 px-4 py-3 bg-gray-50 border-b border-gray-200">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-red-400" />
                <div className="w-3 h-3 rounded-full bg-yellow-400" />
                <div className="w-3 h-3 rounded-full bg-green-400" />
              </div>
              <div className="flex-1 flex justify-center">
                <div className="px-4 py-1 rounded-md bg-gray-100 text-gray-500 text-xs font-mono">
                  prorank.in/dashboard
                </div>
              </div>
            </div>
            {/* Dashboard preview content */}
            <div className="p-6 md:p-8">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                {[
                  { label: "Google Rating", value: "4.8★", change: "+0.3 this month", color: "text-emerald-400" },
                  { label: "Total Reviews", value: "127", change: "+14 this week", color: "text-emerald-600" },
                  { label: "Posts Created", value: "48", change: "AI-generated", color: "text-emerald-600" },
                  { label: "Map Rank", value: "#2", change: "Moving up ↑", color: "text-amber-400" },
                ].map((stat) => (
                  <div key={stat.label} className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <p className="text-gray-400 text-xs font-medium mb-1">{stat.label}</p>
                    <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
                    <p className="text-gray-400 text-[10px] mt-1">{stat.change}</p>
                  </div>
                ))}
              </div>
              <div className="grid md:grid-cols-3 gap-4">
                <div className="md:col-span-2 bg-gray-50 rounded-xl p-4 border border-gray-100 h-32 flex items-center justify-center">
                  <div className="flex items-end gap-1">
                    {[40, 55, 35, 70, 60, 85, 75, 90, 65, 80, 95, 88].map((h, i) => (
                      <div
                        key={i}
                        className="w-4 md:w-6 rounded-t bg-gradient-to-t from-emerald-500/60 to-emerald-400/80"
                        style={{ height: `${h}%` }}
                      />
                    ))}
                  </div>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100 h-32">
                  <p className="text-gray-400 text-xs font-medium mb-3">Recent Reviews</p>
                  {["Great service! ★★★★★", "Highly recommend ★★★★★", "Will visit again ★★★★☆"].map((r, i) => (
                    <p key={i} className="text-gray-500 text-[10px] mb-1.5 truncate">{r}</p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════ WHATSAPP SHOWCASE ═══════ */}
      <section className="py-6 px-6 relative overflow-hidden">
        <div className="max-w-4xl mx-auto relative">
          <div className="relative rounded-2xl p-6 md:p-8 border border-green-200 bg-green-50/50 overflow-hidden group hover:border-green-300 transition-all">
            <div
              className="absolute top-0 left-0 h-[2px] w-1/3 bg-gradient-to-r from-transparent via-green-400 to-transparent"
              style={{ animation: "shimmer 3s linear infinite" }}
            />

            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="relative shrink-0">
                <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-green-500/20">
                  <MessageCircle className="w-7 h-7 text-white" />
                </div>
              </div>

              <div className="text-center md:text-left flex-1">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-100 border border-green-200 mb-3">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                  </span>
                  <span className="text-xs font-bold text-green-700 uppercase tracking-wider">Live</span>
                </div>

                <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-1">
                  WhatsApp Business Agent
                </h3>
                <p className="text-gray-500 text-sm md:text-base">
                  Type <span className="text-green-600 font-semibold">&quot;show my reviews&quot;</span> on WhatsApp. Get an instant AI-powered report. No app download needed.
                </p>
              </div>

              <div className="shrink-0">
                <Link
                  href="/login"
                  className="px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-semibold text-sm whitespace-nowrap transition-colors shadow-sm"
                >
                  Try It Free →
                </Link>
              </div>
            </div>
          </div>
        </div>

        <style>{`
          @keyframes shimmer {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(400%); }
          }
        `}</style>
      </section>

      {/* ═══════ STATS ═══════ */}
      <section className="py-16 px-6 border-y border-gray-100 bg-gray-50/50">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat) => (
            <div key={stat.label} className="text-center">
              <div className="text-3xl md:text-4xl font-extrabold text-gray-900">{stat.value}</div>
              <div className="text-sm text-gray-500 mt-1 font-medium">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════ FEATURES ═══════ */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-sm font-semibold text-emerald-600 uppercase tracking-widest mb-3">Features</p>
            <h2 className="text-3xl md:text-5xl font-extrabold text-gray-900 mb-4 tracking-tight">
              Everything to Dominate Locally
            </h2>
            <p className="text-gray-500 text-lg max-w-2xl mx-auto">
              From AI-generated posts to a WhatsApp business agent — every tool your local business needs in one dashboard.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature) => (
              <div
                key={feature.title}
                className={`rounded-2xl border border-gray-100 bg-white p-7 hover:shadow-lg hover:shadow-gray-100 hover:border-gray-200 transition-all duration-300 group ${feature.badge ? "ring-2 ring-green-200 ring-offset-2" : ""}`}
              >
                <div className="flex items-center gap-3 mb-5">
                  <div className={`w-12 h-12 rounded-xl border flex items-center justify-center ${feature.color} transition-colors`}>
                    <feature.icon className="w-6 h-6" />
                  </div>
                  {feature.badge && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-green-600 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full">
                      {feature.badge}
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════ HOW IT WORKS ═══════ */}
      <section id="how-it-works" className="py-24 px-6 bg-gray-50 border-y border-gray-100">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-sm font-semibold text-emerald-600 uppercase tracking-widest mb-3">How It Works</p>
            <h2 className="text-3xl md:text-5xl font-extrabold text-gray-900 mb-4 tracking-tight">
              Three Steps to Growth
            </h2>
          </div>

          <div className="space-y-6">
            {steps.map((item) => (
              <div key={item.step} className="flex gap-6 items-start bg-white rounded-2xl p-7 border border-gray-100 shadow-sm hover:shadow-md transition-all">
                <div className="w-14 h-14 rounded-2xl bg-emerald-600 flex items-center justify-center shrink-0 shadow-lg shadow-emerald-600/20">
                  <item.icon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="text-xs font-bold text-emerald-600 uppercase tracking-widest mb-1">Step {item.step}</div>
                  <h3 className="text-xl font-bold text-gray-900 mb-1">{item.title}</h3>
                  <p className="text-gray-500">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════ CTA ═══════ */}
      <section className="py-24 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="bg-gradient-to-br from-emerald-600 to-emerald-700 rounded-3xl p-12 md:p-16 shadow-2xl shadow-emerald-900/20">
            <h2 className="text-3xl md:text-5xl font-extrabold text-white mb-4 tracking-tight">
              Ready to Own Your Local Market?
            </h2>
            <p className="text-emerald-100 text-lg mb-8 max-w-xl mx-auto">
              Start with 500 free AI coins. Generate posts, manage reviews, and grow — all on autopilot.
            </p>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 bg-white hover:bg-gray-50 text-emerald-700 font-bold px-10 py-4 rounded-xl text-lg transition-all shadow-lg hover:shadow-xl"
            >
              <Star className="w-5 h-5" />
              Start Free — 500 Coins
            </Link>
          </div>
        </div>
      </section>

      {/* ═══════ FOOTER ═══════ */}
      <footer className="border-t border-gray-100 py-12 px-6 bg-gray-50">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-gray-900">Pro<span className="text-emerald-600">Rank</span><span className="text-gray-400 font-semibold">.in</span></span>
          </div>
          <div className="flex items-center gap-6 text-sm text-gray-500">
            <Link href="#" className="hover:text-gray-900 transition-colors">Privacy</Link>
            <Link href="#" className="hover:text-gray-900 transition-colors">Terms</Link>
            <Link href="/franchise" className="hover:text-gray-900 transition-colors">Franchise</Link>
            <Link href="mailto:founder@prorank.in" className="hover:text-gray-900 transition-colors">Contact</Link>
          </div>
          <p className="text-gray-400 text-sm">© 2026 ProRank. A product by Provision.</p>
        </div>
      </footer>
    </div>
  );
}
