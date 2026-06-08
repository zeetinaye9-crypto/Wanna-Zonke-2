import Link from 'next/link'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { ROLE_DASHBOARD } from '@/lib/auth.shared'
import type { UserRole } from '@prisma/client'
import prisma from '@/lib/prisma'

export const metadata: Metadata = {
  title: 'Wanna Zonke — Student Economy Platform',
}

export default async function HomePage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user) {
    const dbUser = await prisma.user.findUnique({ where: { id: user.id }, select: { role: true } })
    if (dbUser) redirect(ROLE_DASHBOARD[dbUser.role as UserRole])
  }

  return (
    <div className="min-h-screen">
      {/* Nav */}
      <header className="glass-nav sticky top-0 z-50 px-4 md:px-8">
        <div className="max-w-6xl mx-auto flex items-center justify-between h-16">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sac-green flex items-center justify-center shadow-green-glow">
              <span className="text-white font-bold text-sm">W</span>
            </div>
            <p className="font-bold text-text-primary text-sm">Wanna Zonke</p>
          </div>
          <nav className="flex items-center gap-2">
            <Link href="/housing" className="btn-ghost text-sm px-3 hidden sm:flex">Browse housing</Link>
            <Link href="/login" className="btn-secondary text-sm px-4">Log in</Link>
            <Link href="/signup" className="btn-primary text-sm px-4">Sign up</Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="gradient-hero text-white px-4 pt-20 pb-28 md:pt-28 md:pb-36 relative overflow-hidden">
        <div className="absolute top-[-10%] right-[-5%] w-96 h-96 rounded-full bg-white/5 blur-3xl pointer-events-none" />
        <div className="absolute bottom-[-15%] left-[-5%] w-80 h-80 rounded-full bg-sac-gold/10 blur-3xl pointer-events-none" />
        <div className="max-w-3xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-1.5 text-xs font-semibold text-sac-gold mb-6 backdrop-blur-sm">
            🇿🇼 Built for Zimbabwean university students
          </div>
          <h1 className="text-4xl md:text-6xl font-extrabold leading-[1.1] text-balance mb-6 tracking-tight">
            Your student life,<br /><span className="text-sac-gold">sorted.</span>
          </h1>
          <p className="text-lg md:text-xl text-white/75 mb-10 max-w-xl mx-auto leading-relaxed text-balance">
            Verified housing, collective buying, grooming services — all secured by cryptographic payments.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/signup" className="btn-primary text-base px-8 py-4" style={{background:'#C4B581',color:'#1a1a1a'}}>
              Get started — it&#39;s free
            </Link>
            <Link href="/housing" className="btn-ghost text-base px-8 py-4" style={{color:'rgba(255,255,255,0.85)',border:'1.5px solid rgba(255,255,255,0.25)'}}>
              Browse housing →
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-white border-y border-sac-green/8">
        <div className="max-w-4xl mx-auto grid grid-cols-3 divide-x divide-sac-green/8">
          {[['47+','Verified rooms'],['230+','Active students'],['$0','Signup cost']].map(([v,l]) => (
            <div key={l} className="py-5 text-center">
              <p className="text-2xl font-extrabold text-sac-green">{v}</p>
              <p className="text-xs text-text-secondary mt-0.5">{l}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="px-4 py-16 md:py-24 max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <p className="text-xs font-bold uppercase tracking-widest text-sac-green mb-3">Everything you need</p>
          <h2 className="text-3xl md:text-4xl font-bold text-text-primary text-balance">One platform for your student life</h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {emoji:'🏠',title:'Verified Housing',desc:'Admin-checked rooms near campus. Address only reveals after booking — fraud-proof by design.',href:'/housing',cta:'Browse rooms'},
            {emoji:'💄',title:'Cosmetics Group Buy',desc:'Pool orders with other students to unlock wholesale prices on hair, skincare and nail supplies.',href:'/signup',cta:'Join an order'},
            {emoji:'✂️',title:'Grooming Services',desc:'Book verified braiders, nail techs and lash artists. All pass a multi-layer quality test.',href:'/signup',cta:'Find a provider'},
            {emoji:'🔐',title:'Shereni Wallet',desc:'EcoCash, InnBucks, OneMoney. Every payment needs a cryptographic code — zero fraud.',href:'/signup',cta:'Set up wallet'},
          ].map(f => (
            <div key={f.title} className="glass-card p-6 flex flex-col gap-4 hover:shadow-glass-panel hover:-translate-y-0.5 transition-all duration-200">
              <span className="text-4xl">{f.emoji}</span>
              <div>
                <h3 className="font-bold text-text-primary mb-1.5">{f.title}</h3>
                <p className="text-sm text-text-secondary leading-relaxed">{f.desc}</p>
              </div>
              <Link href={f.href} className="mt-auto text-sm text-sac-green font-semibold hover:underline">{f.cta} →</Link>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-sac-green/5 border-y border-sac-green/10 px-4 py-16 md:py-24">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-xs font-bold uppercase tracking-widest text-sac-green mb-3">The process</p>
            <h2 className="text-3xl font-bold text-text-primary">How housing works</h2>
          </div>
          <div className="grid md:grid-cols-4 gap-5">
            {[
              {step:'01',title:'Browse',desc:'View verified properties. Prices, photos, amenities are public.'},
              {step:'02',title:'Book',desc:'Pay a small platform fee — as low as $7. Duration capped at 12 months.'},
              {step:'03',title:'Unlock',desc:'Exact address, GPS and landlord contact revealed instantly after payment.'},
              {step:'04',title:'Move in',desc:'Contact your landlord directly. 24-hour refund window always applies.'},
            ].map(item => (
              <div key={item.step} className="glass-card p-5">
                <div className="w-10 h-10 rounded-xl bg-sac-green text-white flex items-center justify-center text-sm font-bold mb-4 shadow-green-glow">
                  {item.step}
                </div>
                <h3 className="font-semibold text-text-primary mb-1">{item.title}</h3>
                <p className="text-sm text-text-secondary leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Investment teaser */}
      <section className="px-4 py-12 max-w-4xl mx-auto">
        <div className="glass-card p-8 border border-sac-gold/30 bg-gradient-to-br from-white/80 to-sac-gold/5">
          <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
            <div className="w-14 h-14 rounded-2xl bg-sac-green flex items-center justify-center shrink-0 shadow-green-glow">
              <span className="text-2xl">📈</span>
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-bold text-text-primary mb-1">Investors — earn ROI on student housing</h3>
              <p className="text-text-secondary text-sm leading-relaxed">
                Wanna Zonke acts as the first depositor on every project. Fund verified property upgrades and earn from the revenue share — tracked real-time on your dashboard.
              </p>
            </div>
            <Link href="/signup" className="btn-secondary text-sm shrink-0 whitespace-nowrap">Learn more →</Link>
          </div>
        </div>
      </section>

      {/* Role CTAs */}
      <section className="px-4 pb-16 max-w-6xl mx-auto">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {emoji:'🏠',title:'List your property',desc:'Reach verified students. Get investment for upgrades.'},
            {emoji:'✂️',title:'Offer your services',desc:'Pass our quality test and get booked by student groups.'},
            {emoji:'📦',title:'Sell in bulk',desc:'Receive consolidated orders from student collectives.'},
          ].map(c => (
            <Link key={c.title} href="/signup" className="glass-card p-5 flex items-start gap-4 hover:shadow-glass-panel hover:-translate-y-0.5 transition-all">
              <span className="text-3xl shrink-0">{c.emoji}</span>
              <div>
                <h3 className="font-semibold text-text-primary text-sm">{c.title}</h3>
                <p className="text-xs text-text-secondary mt-1 leading-relaxed">{c.desc}</p>
                <p className="text-xs text-sac-green font-semibold mt-2">Get started →</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="glass-nav border-t border-sac-green/10 px-4 py-8">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-sac-green flex items-center justify-center">
              <span className="text-white font-bold text-xs">W</span>
            </div>
            <p className="text-sm font-semibold text-text-primary">Wanna Zonke</p>
          </div>
          <div className="flex gap-6 text-xs text-text-secondary">
            <Link href="/housing" className="hover:text-sac-green transition-colors">Housing</Link>
            <Link href="/signup" className="hover:text-sac-green transition-colors">Sign up</Link>
            <Link href="/login" className="hover:text-sac-green transition-colors">Log in</Link>
          </div>
          <p className="text-xs text-text-secondary">© 2026 Wanna Zonke. Zimbabwe.</p>
        </div>
      </footer>
    </div>
  )
}
