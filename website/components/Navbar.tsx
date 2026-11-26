'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Image from 'next/image'
import { AnimatePresence, motion } from 'framer-motion'
import type { EventoAgenda } from '@/lib/agenda'
import { usePageContext } from '@/lib/page-context'

const MESI_FULL  = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre']
const GIORNI_BREVI = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab']
const GIORNI_LABEL = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab']
const GIORNI_FULL  = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato']
const GIORNI_ESTESI = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato']
const ORDINE_SETTIMANA = [1, 2, 3, 4, 5, 6, 0]

function formatDataShort(dataStr: string): string {
  const d = new Date(dataStr + 'T00:00:00')
  return `${GIORNI_ESTESI[d.getDay()]} ${d.getDate()} ${MESI_FULL[d.getMonth()]}`
}

function formatGiorniSettimana(giorniStr: string): string {
  const nums = giorniStr.split(',').map(n => parseInt(n.trim())).filter(n => !isNaN(n))
  if (nums.length === 0) return ''
  const sorted = ORDINE_SETTIMANA.filter(g => nums.includes(g))
  // Build ranges
  const ranges: string[] = []
  let i = 0
  while (i < sorted.length) {
    let j = i
    while (j + 1 < sorted.length && ORDINE_SETTIMANA.indexOf(sorted[j + 1]) === ORDINE_SETTIMANA.indexOf(sorted[j]) + 1) j++
    const chunk = sorted.slice(i, j + 1)
    ranges.push(chunk.length === 1 ? GIORNI_LABEL[chunk[0]] : `${GIORNI_LABEL[chunk[0]]}–${GIORNI_LABEL[chunk[chunk.length - 1]]}`)
    i = j + 1
  }
  return ranges.join(', ')
}

function formatRicorrente(e: EventoAgenda, oggi: string, giorniChiusi: number[] = []): string {
  let label = 'ricorrente'
  if (e.ricorrenza === 'giornaliera') {
    const esclusiEvento = e.giorniEsclusione
      ? e.giorniEsclusione.split(',').map(Number).filter(n => !isNaN(n))
      : []
    // Range base = tutti i giorni meno quelli chiusi per orari ordinari
    const baseDays = ORDINE_SETTIMANA.filter(g => !(giorniChiusi ?? []).includes(g))
    label = formatGiorniSettimana(baseDays.join(','))
    // Aggiungi esclusioni specifiche dell'evento
    if (esclusiEvento.length > 0) {
      const nomi = esclusiEvento.map(n => GIORNI_FULL[n]).filter(Boolean)
      if (nomi.length > 0) label += ` (escluso il ${nomi.join(', ')})`
    }
  } else if (e.ricorrenza === 'settimanale' && e.giornoSettimana) {
    const nums = e.giornoSettimana.split(',').map(Number).filter(n => !isNaN(n))
    label = nums.length === 1 && GIORNI_FULL[nums[0]]
      ? `Ogni ${GIORNI_FULL[nums[0]]}`
      : `Ogni ${formatGiorniSettimana(e.giornoSettimana)}`
    if (!label.trim() || label === 'Ogni ') label = 'ricorrente'
  } else if (e.data) {
    const from = formatDataShort(e.data)
    const to = e.dataFine ? formatDataShort(e.dataFine) : ''
    label = from && to ? `da ${from} a ${to}` : `dal ${from}`
  }
  // Per settimanale aggiungi le esclusioni esplicite (per giornaliera sono già sottratte dai giorni attivi)
  if (e.ricorrenza !== 'giornaliera' && e.giorniEsclusione) {
    const esclusi = e.giorniEsclusione.split(',').map(Number).filter(n => !isNaN(n) && GIORNI_BREVI[n])
    if (esclusi.length > 0) label += ` (escluso ${esclusi.map(n => GIORNI_BREVI[n]).join(', ')})`
  }
  if (e.data && e.data > oggi && (e.ricorrenza === 'giornaliera' || e.ricorrenza === 'settimanale')) {
    const d = new Date(e.data + 'T00:00:00')
    label = `Dal ${d.getDate()} ${MESI_FULL[d.getMonth()]} · ${label}`
  }
  return label
}

const PHONE = '+39 039 9260568'
const MAPS_HREF = 'https://maps.google.com/?q=Via+Europa+2+Colle+Brianza'

const menuVoci = [
  { label: 'Specialità alla Carta', href: '/menu/specialita' },
  { label: 'La Pizza', href: '/menu/pizza' },
  { label: 'Carta dei Vini', href: '/menu/vini' },
  { label: 'Le Birre', href: '/menu/birre' },
  { label: 'Cocktails', href: '/menu/cocktails' },
]

/* eventiPrivatiVoci — computed inside component based on season (oggi prop) */



function ChevronDown() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
      <path d="M2 4L6 8L10 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function HamburgerIcon({ open }: { open: boolean }) {
  return (
    <svg width="26" height="26" viewBox="0 0 22 22" fill="none">
      {open ? (
        <>
          <line x1="4" y1="4" x2="18" y2="18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="18" y1="4" x2="4" y2="18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </>
      ) : (
        <>
          <line x1="3" y1="6" x2="19" y2="6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="3" y1="11" x2="19" y2="11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="3" y1="16" x2="19" y2="16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
    </svg>
  )
}

export default function Navbar({ oggi, orariDisplay, eventi = [] }: { oggi: string; orariDisplay?: { righe: string[]; avvisoSettimana: boolean; giorniChiusi?: number[] }; eventi?: EventoAgenda[] }) {
  const pathname = usePathname()
  const { eventoTitolo, eventoDormiente } = usePageContext()
  const isHome = pathname === '/'
  const isPrenotaPage = pathname === '/prenota'
  const isFidelityPage = pathname === '/fidelity'
  const isBuonoRegaloPage = pathname === '/buono-regalo'
  const isEventoPage = /^\/eventi-speciali\/.+/.test(pathname)
  const isCityServicePage = /^\/vicino-a\/.+\/.+/.test(pathname)
  const prenotaHref = (isEventoPage || isCityServicePage) ? '#prenota' : '/prenota'
  const prenotaLabel = (isEventoPage || isCityServicePage) && eventoTitolo
    ? (eventoDormiente ? `Rimani aggiornato su ${eventoTitolo}` : `Prenota ${eventoTitolo}`)
    : 'Prenota un tavolo'
  const showPrenotaBtn = !isPrenotaPage

  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [menuScrolled, setMenuScrolled] = useState(false)
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null)
  const [mobileExpanded, setMobileExpanded] = useState<string | null>(null)
  const [prenotaVisible, setPrenotaVisible] = useState(false)
  const [bottomMenuOpen, setBottomMenuOpen] = useState(false)

  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 80)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Blocca scroll body quando menu mobile è aperto
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [mobileOpen])

  // Chiudi menu e torna in cima quando si naviga
  useEffect(() => {
    requestAnimationFrame(() => {
      setMobileOpen(false)
      setMenuScrolled(false)
      setPrenotaVisible(false)
      setBottomMenuOpen(false)
    })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  // Nascondi bottom bar quando #prenota o #acquista sono visibili
  useEffect(() => {
    const visibili = new Set<string>()
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) visibili.add(entry.target.id)
          else visibili.delete(entry.target.id)
        })
        setPrenotaVisible(visibili.size > 0)
      },
      { threshold: 0.1 }
    )
    ;['prenota', 'acquista'].forEach(id => {
      const el = document.getElementById(id)
      if (el) obs.observe(el)
    })
    return () => obs.disconnect()
  }, [pathname])

  const isTopHome = isHome && !scrolled

  const appuntamenti = eventi.map(e => ({
    id: e.id,
    titolo: e.titolo,
    href: e.slug ? `/eventi-speciali/${e.slug}` : '/eventi-speciali',
    data: e.ricorrente ? formatRicorrente(e, oggi, orariDisplay?.giorniChiusi) : e.data ? formatDataShort(e.data) : '',
    fotoHero: e.fotoHero,
  }))

  // Seasonal: Sep–Dec → Cene di Natale Aziendali, Jan–Aug → Eventi Aziendali
  const meseCorrente = new Date(oggi + 'T00:00:00').getMonth() // 0-indexed
  const isNatale = meseCorrente >= 8 // Sep(8)–Dec(11)
  const eventiPrivatiVoci = [
    isNatale
      ? { label: 'Cene di Natale Aziendali', href: '/cene-aziendali-natale' }
      : { label: 'Eventi Aziendali', href: '/eventi-aziendali' },
    { label: 'Comunioni e Cresime', href: '/comunioni-e-cresime' },
  ]

  function openDropdown(name: string) {
    if (closeTimer.current) clearTimeout(closeTimer.current)
    setActiveDropdown(name)
  }

  function scheduleClose() {
    closeTimer.current = setTimeout(() => setActiveDropdown(null), 150)
  }

  // Voci nav desktop
  const desktopNav = (
    <>
      <li className="relative" onMouseEnter={() => openDropdown('menu')} onMouseLeave={scheduleClose}>
        <Link href="/menu/specialita" className="flex items-center gap-1 text-white/90 hover:text-white hover:bg-white/10 transition-colors text-body tracking-wide font-light cursor-pointer px-3 py-1.5 rounded-btn">
          I nostri menù <ChevronDown />
        </Link>
        <AnimatePresence>
          {activeDropdown === 'menu' && (
            <motion.div
              className="absolute top-full left-0 mt-3 bg-white rounded-card overflow-hidden min-w-52 shadow-xl"
              onMouseEnter={() => openDropdown('menu')}
              onMouseLeave={scheduleClose}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
            >
              {menuVoci.map((v) => (
                <Link key={v.href} href={v.href} onClick={() => setActiveDropdown(null)} className="block px-5 py-2.5 text-meta text-black/70 hover:text-black hover:bg-brand transition-colors">
                  {v.label}
                </Link>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </li>

      <li className="relative" onMouseEnter={() => openDropdown('eventi')} onMouseLeave={scheduleClose}>
        <Link href="/eventi-speciali" className="flex items-center gap-1 text-white/90 hover:text-white hover:bg-white/10 transition-colors text-body tracking-wide font-light cursor-pointer px-3 py-1.5 rounded-btn">
          Appuntamenti <ChevronDown />
        </Link>
        <AnimatePresence>
          {activeDropdown === 'eventi' && (
            <motion.div
              className="absolute top-full left-0 mt-3 bg-white rounded-card overflow-hidden min-w-72 shadow-xl"
              onMouseEnter={() => openDropdown('eventi')}
              onMouseLeave={scheduleClose}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
            >
              {appuntamenti.map(e => (
                <Link key={e.id} href={e.href} onClick={() => setActiveDropdown(null)} className="block px-5 py-3 hover:bg-brand transition-colors border-b border-black/5 last:border-b-0">
                  <span className="text-tiny text-black/40 uppercase tracking-wider block">
                    {e.data}
                  </span>
                  <span className="text-meta text-black/70">{e.titolo}</span>
                </Link>
              ))}
              <div className="border-t border-black/10" />
              <Link href="/eventi-speciali" onClick={() => setActiveDropdown(null)} className="block px-5 py-2.5 text-meta text-black/50 hover:text-black hover:bg-brand transition-colors">
                Tutti gli appuntamenti →
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </li>

      <li className="relative" onMouseEnter={() => openDropdown('privati')} onMouseLeave={scheduleClose}>
        <Link href="/eventi-aziendali" className="flex items-center gap-1 text-white/90 hover:text-white hover:bg-white/10 transition-colors text-body tracking-wide font-light cursor-pointer px-3 py-1.5 rounded-btn">
          Aziende e Eventi <ChevronDown />
        </Link>
        <AnimatePresence>
          {activeDropdown === 'privati' && (
            <motion.div
              className="absolute top-full left-0 mt-3 bg-white rounded-card overflow-hidden min-w-56 shadow-xl"
              onMouseEnter={() => openDropdown('privati')}
              onMouseLeave={scheduleClose}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
            >
              {eventiPrivatiVoci.map((v) => (
                <Link key={v.href} href={v.href} onClick={() => setActiveDropdown(null)} className="block px-5 py-2.5 text-meta text-black/70 hover:text-black hover:bg-brand transition-colors">
                  {v.label}
                </Link>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </li>

      {[
        { label: 'Gallery', href: '/galleria' },
        { label: 'Fidelity Card', href: '/fidelity' },
        { label: 'Buono Regalo', href: '/buono-regalo' },
        { label: 'Contattaci', href: '/contattaci' },
        { label: 'FAQ', href: '/faq' },
      ].map((item) => (
        <li key={item.href}>
          <Link href={item.href} className="text-white/90 hover:text-white hover:bg-white/10 transition-colors text-body tracking-wide font-light px-3 py-1.5 rounded-btn">
            {item.label}
          </Link>
        </li>
      ))}

    </>
  )

  return (
    <>
      {/* ── Navbar statica homepage — solo voci, scorre con la pagina ── */}
      {isTopHome && (
        <nav
          className="hidden lg:block absolute top-0 left-0 right-0 z-50"
          style={{
            opacity: 1,
            transform: 'translateY(0)',
            transition: 'opacity 1s ease 0.3s, transform 1.4s cubic-bezier(0.16, 1, 0.3, 1) 0.3s',
          }}
        >
          <div className="w-full px-14 pt-12 pb-4">
            <ul className="flex items-center gap-8">{desktopNav}</ul>
          </div>
        </nav>
      )}

      {/* ── Navbar statica pagine interne — logo + voci + prenota, scorre con la pagina ── */}
      {!isHome && !scrolled && (
        <nav className="hidden lg:block absolute top-0 left-0 right-0 z-50">
          <div className="max-w-7xl mx-auto px-14 w-full pt-12 pb-4 flex items-center justify-between">
            <Link href="/" className="flex-shrink-0 inline-block">
              <Image src="/logo-white.svg" alt="Boogie Bistrot" width={96} height={40} className="h-10 w-auto" priority />
            </Link>
            <ul className="flex items-center gap-8">{desktopNav}</ul>
            <Link href={prenotaHref} className={`flex-shrink-0 bg-brand hover:bg-brand-hover text-meta font-semibold text-black px-6 py-3 rounded-btn transition-colors whitespace-nowrap${!showPrenotaBtn ? ' invisible pointer-events-none' : ''}`} data-umami-event="prenota" data-umami-event-source="navbar">
              {prenotaLabel}
            </Link>
          </div>
        </nav>
      )}

      {/* ── Navbar scrollata — fixed, transizione su transform e opacity ── */}
      <nav
        className="hidden lg:block fixed top-0 left-0 right-0 z-[52] bg-black/55 backdrop-blur-md"
        style={{
          transform: scrolled ? 'translateY(0)' : 'translateY(-100%)',
          opacity: scrolled ? 1 : 0,
          transition: 'transform 0.4s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.4s ease',
          pointerEvents: scrolled ? 'auto' : 'none',
        }}
      >
        <div className="max-w-7xl mx-auto px-14 w-full h-20 flex items-center justify-between">
          <Link href="/" className="flex-shrink-0 inline-block">
            <Image src="/logo-white.svg" alt="Boogie Bistrot" width={96} height={40} className="h-10 w-auto" priority />
          </Link>
          <ul className="flex items-center gap-8">{desktopNav}</ul>
          <Link href={prenotaHref} className={`flex-shrink-0 bg-brand hover:bg-brand-hover text-meta font-semibold text-black px-6 py-3 rounded-btn transition-colors whitespace-nowrap${!showPrenotaBtn ? ' invisible pointer-events-none' : ''}`}>
            {prenotaLabel}
          </Link>
        </div>
      </nav>

      {/* ── Logo + hamburger mobile in alto ── */}
      {!isHome && (
        <Link
          href="/"
          className="lg:hidden fixed top-4 left-6 z-50"
          style={{
            transform: (!scrolled || mobileOpen) ? 'translateY(0)' : 'translateY(-250%)',
            opacity: mobileOpen && menuScrolled ? 0 : 1,
            pointerEvents: ((!scrolled || mobileOpen) && !(mobileOpen && menuScrolled)) ? 'auto' : 'none',
            transition: 'transform 0.4s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s ease',
          }}
        >
          <Image src="/logo-white.svg" alt="Boogie Bistrot" width={100} height={40} className="h-10 w-auto" />
        </Link>
      )}
      <button
        className="lg:hidden fixed top-4 right-6 z-50 text-white cursor-pointer"
        style={{
          transform: (!scrolled || mobileOpen) ? 'translateY(0)' : 'translateY(-250%)',
          opacity: mobileOpen && menuScrolled ? 0 : 1,
          pointerEvents: ((!scrolled || mobileOpen) && !(mobileOpen && menuScrolled)) ? 'auto' : 'none',
          transition: 'transform 0.4s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s ease',
        }}
        onClick={() => { setMobileOpen((v) => !v); setBottomMenuOpen(false) }}
        aria-label={mobileOpen ? 'Chiudi menu' : 'Apri menu'}
        aria-expanded={mobileOpen}
        aria-controls="mobile-menu-panel"
      >
        <HamburgerIcon open={mobileOpen} />
      </button>

      {/* ── Hamburger mobile scrollato — bollo bianco floating in basso (solo se menu chiuso) */}
      <AnimatePresence>
        {scrolled && !mobileOpen && (
          <motion.button
            key="fab-hamburger"
            className="lg:hidden fixed bottom-28 right-4 z-50 w-12 h-12 flex items-center justify-center rounded-pill bg-white text-black shadow-lg border border-black/10 cursor-pointer"
            initial={{ x: 80, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 80, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Apri menu"
            aria-expanded={false}
          >
            <HamburgerIcon open={false} />
          </motion.button>
        )}
      </AnimatePresence>


      {/* ── Menu mobile fullscreen ────────────────────────────────── */}
      <div
        className={`lg:hidden fixed inset-0 z-40 transition-opacity duration-300 ${
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        style={{ backgroundColor: 'var(--color-surface-dark)' }}
      >
        {/* Contenuto menu — padding top per non sovrapporsi alla navbar */}
        <div
          ref={menuRef}
          className="h-full overflow-y-auto pt-20 px-6 pb-32 flex flex-col"
          onScroll={(e) => setMenuScrolled((e.currentTarget as HTMLDivElement).scrollTop > 20)}
        >

          {/* Banner buono regalo */}
          <Link
            href="/buono-regalo"
            className="block mb-6 bg-brand rounded-card px-4 py-3.5"
          >
            <div className="flex items-center gap-3">
              <span className="text-xl flex-shrink-0" aria-hidden="true">🎁</span>
              <div>
                <p className="font-semibold text-black leading-snug" style={{ fontSize: 'var(--text-meta)' }}>Buoni regalo Boogie Bistrot</p>
                <p className="text-black/50 font-light mt-0.5" style={{ fontSize: 'var(--text-label)' }}>Scegli tra i nostri buoni o crea il tuo personalizzato</p>
              </div>
              <span className="ml-auto text-black/40 flex-shrink-0">→</span>
            </div>
          </Link>

          {/* Voci principali */}
          <ul className="flex flex-col flex-1">

            {/* I nostri menù */}
            <li className="border-b border-white/10">
              <button
                className="w-full flex items-center justify-between py-4 text-white text-body cursor-pointer"
                onClick={() => setMobileExpanded(mobileExpanded === 'menu' ? null : 'menu')}
              >
                I nostri menù
                <span className={`transition-transform duration-200 ${mobileExpanded === 'menu' ? 'rotate-180' : ''}`}>
                  <ChevronDown />
                </span>
              </button>
              {mobileExpanded === 'menu' && (
                <ul className="pl-4 pb-3">
                  {menuVoci.map((v) => (
                    <li key={v.href}>
                      <Link href={v.href} className="block py-2.5 text-meta text-white/60">
                        {v.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>

            {/* Appuntamenti */}
            <li className="border-b border-white/10">
              <button
                className="w-full flex items-center justify-between py-4 text-white text-body cursor-pointer"
                onClick={() => setMobileExpanded(mobileExpanded === 'eventi' ? null : 'eventi')}
              >
                Appuntamenti
                <span className={`transition-transform duration-200 ${mobileExpanded === 'eventi' ? 'rotate-180' : ''}`}>
                  <ChevronDown />
                </span>
              </button>
              {mobileExpanded === 'eventi' && (
                <div className="pb-4 flex flex-col gap-2">
                  {appuntamenti.map(e => (
                    <Link
                      key={e.id}
                      href={e.href}
                      className="flex items-center gap-3 rounded-card overflow-hidden bg-white/5 border border-white/10 hover:bg-white/10 active:bg-white/15 transition-colors"
                    >
                      {e.fotoHero ? (
                        <div className="relative w-16 h-16 flex-shrink-0">
                          <Image src={e.fotoHero} alt={e.titolo} fill className="object-cover" sizes="64px" />
                        </div>
                      ) : (
                        <div className="w-16 h-16 flex-shrink-0 bg-white/5 flex items-center justify-center">
                          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-white/20">
                            <rect x="2" y="5" width="16" height="11" rx="2" stroke="currentColor" strokeWidth="1.3" />
                            <path d="M2 9h16M7 2v4M13 2v4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                          </svg>
                        </div>
                      )}
                      <div className="flex-1 py-2 pr-3 min-w-0">
                        <span className="text-tiny text-white/40 uppercase tracking-wider block mb-0.5">
                          {e.data}
                        </span>
                        <span className="text-meta text-white font-medium leading-snug block truncate">{e.titolo}</span>
                      </div>
                    </Link>
                  ))}
                  <Link href="/eventi-speciali" className="text-label text-white/30 hover:text-white/60 transition-colors pt-1 text-right pr-1">
                    Tutti gli appuntamenti →
                  </Link>
                </div>
              )}
            </li>

            {/* Aziende e Eventi */}
            <li className="border-b border-white/10">
              <button
                className="w-full flex items-center justify-between py-4 text-white text-body cursor-pointer"
                onClick={() => setMobileExpanded(mobileExpanded === 'privati' ? null : 'privati')}
              >
                Aziende e Eventi
                <span className={`transition-transform duration-200 ${mobileExpanded === 'privati' ? 'rotate-180' : ''}`}>
                  <ChevronDown />
                </span>
              </button>
              {mobileExpanded === 'privati' && (
                <ul className="pl-4 pb-3">
                  {eventiPrivatiVoci.map((v) => (
                    <li key={v.href}>
                      <Link href={v.href} className="block py-2.5 text-meta text-white/60">
                        {v.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>

            {[
              { label: 'Gallery', href: '/galleria' },
              { label: 'Fidelity Card', href: '/fidelity' },
              { label: 'Buono Regalo', href: '/buono-regalo' },
              { label: 'Contattaci', href: '/contattaci' },
              { label: 'FAQ', href: '/faq' },
            ].map((item) => (
              <li key={item.href} className="border-b border-white/10">
                <Link href={item.href} className="block py-4 text-white text-body">
                  {item.label}
                </Link>
              </li>
            ))}

          </ul>

          {/* Orari */}
          {orariDisplay && (
            <div className="mt-8 flex items-start gap-2.5 text-white/50" style={{ fontSize: '0.875rem' }}>
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="flex-shrink-0 mt-0.5">
                <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.3" />
                <path d="M8 4.5V8l2.5 2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <div className="flex flex-col gap-0.5">
                {orariDisplay.righe.map((r, i) => <span key={i}>{r}</span>)}
                {orariDisplay.avvisoSettimana && (
                  <Link href="/#calendario" className="text-brand/80 text-label mt-1 hover:underline underline-offset-2">⚠ Orari cambiati questa settimana — controlla il calendario</Link>
                )}
              </div>
            </div>
          )}

          {/* Prenota in fondo al menu */}
          <div className="mt-4">
            <Link
              href="/prenota"
              className="block text-center text-meta font-semibold text-black bg-brand hover:bg-brand-hover px-5 py-4 rounded-btn transition-colors"
            >
              Prenota un tavolo
            </Link>
          </div>
        </div>
      </div>

      {/* ── Bottom bar mobile ─────────────────────────────────────── */}
      <div className={`lg:hidden fixed bottom-0 left-0 right-0 z-50 backdrop-blur-md border-t border-black/10 transition-transform duration-300 ${mobileOpen || prenotaVisible ? 'translate-y-full' : 'translate-y-0'}`} style={{ backgroundColor: 'var(--color-surface-dark)' }}>
        {isFidelityPage ? (
          <div className="flex items-stretch h-16">
            <a
              href="#iscriviti"
              className="flex-1 flex items-center justify-center font-semibold text-black bg-brand hover:bg-brand-hover active:bg-brand-hover transition-colors"
              style={{ fontSize: 'var(--text-meta)' }}
            >
              Iscriviti alla Fidelity
            </a>
          </div>
        ) : isBuonoRegaloPage ? (
          <div className="flex items-stretch h-16">
            <a
              href="#acquista"
              className="flex-1 flex items-center justify-center font-semibold text-black bg-brand hover:bg-brand-hover active:bg-brand-hover transition-colors"
              style={{ fontSize: 'var(--text-meta)' }}
            >
              Come acquistarlo
            </a>
          </div>
        ) : (
          <div className="flex items-stretch h-16">

            {/* Contattaci → chiama */}
            <a
              href={`tel:${PHONE.replace(/\s/g, '')}`}
              className="flex-1 flex flex-col items-center justify-center gap-1 text-white/70 active:bg-white/5"
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M2.5 4.5C2.5 3.4 3.4 2.5 4.5 2.5h1.75a1 1 0 0 1 .95.68l.9 2.7a1 1 0 0 1-.23 1.02L6.6 8.18a10.5 10.5 0 0 0 5.22 5.22l1.28-1.27a1 1 0 0 1 1.02-.23l2.7.9a1 1 0 0 1 .68.95V15.5A2 2 0 0 1 15.5 17.5C8.32 17.5 2.5 11.68 2.5 4.5Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
              </svg>
              <span className="text-tiny tracking-wide">Contattaci</span>
            </a>

            {/* Divisore */}
            <div className="w-px bg-white/10 my-3" />

            {/* Come raggiungerci → Maps */}
            <a
              href={MAPS_HREF}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex flex-col items-center justify-center gap-1 text-white/70 active:bg-white/5"
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M10 2a6 6 0 0 1 6 6c0 4-6 10-6 10S4 12 4 8a6 6 0 0 1 6-6Z" stroke="currentColor" strokeWidth="1.4" />
                <circle cx="10" cy="8" r="2" stroke="currentColor" strokeWidth="1.4" />
              </svg>
              <span className="text-tiny tracking-wide">Come raggiungerci</span>
            </a>

            {/* Divisore + Menù dropdown */}
            <div className="w-px bg-white/10 my-3" />
            <button
              onClick={() => setBottomMenuOpen(v => !v)}
              className={`flex-1 flex flex-col items-center justify-center gap-1 active:bg-white/5 ${bottomMenuOpen ? 'text-brand' : 'text-white/70'}`}
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M6 2v6c0 1.66 1.34 3 3 3v7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M9 2v4M6 6h6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                <path d="M14 2c0 0 1 2 1 4.5S14 11 14 11v7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="text-tiny tracking-wide">Menù</span>
            </button>

            {/* Divisore */}
            {showPrenotaBtn && <div className="w-px bg-white/10 my-3" />}

            {/* Prenota */}
            {showPrenotaBtn && (
              <Link
                href={prenotaHref}
                className="flex-1 flex flex-col items-center justify-center gap-1 text-black bg-brand hover:bg-brand-hover active:bg-brand-hover px-2 transition-colors"
              >
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <rect x="3" y="4" width="14" height="13" rx="2" stroke="currentColor" strokeWidth="1.4" />
                  <path d="M3 8h14M7 2v3M13 2v3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
                <span className="text-tiny tracking-wide text-center leading-tight line-clamp-1">{prenotaLabel}</span>
              </Link>
            )}

          </div>
        )}
      </div>

      {/* ── Bottom bar menu dropdown ── */}
      <AnimatePresence>
        {bottomMenuOpen && (
          <>
            <motion.div
              className="lg:hidden fixed inset-0 z-[45]"
              style={{ backgroundColor: 'rgba(0,0,0,0.4)' }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => setBottomMenuOpen(false)}
            />
            <motion.div
              className="lg:hidden fixed bottom-[72px] left-3 right-3 z-50 rounded-card border border-white/10 overflow-hidden backdrop-blur-md"
              style={{ backgroundColor: 'var(--color-surface-dark)' }}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              <div className="py-2">
                <p className="px-4 py-2 text-label text-white/30 uppercase tracking-widest">I nostri menù</p>
                {menuVoci.map(v => (
                  <Link
                    key={v.href}
                    href={v.href}
                    onClick={() => setBottomMenuOpen(false)}
                    className="block px-4 py-2.5 text-meta text-white/70 active:bg-white/10 transition-colors"
                  >
                    {v.label}
                  </Link>
                ))}
                <div className="h-px bg-white/10 mx-4 my-2" />
                <p className="px-4 py-2 text-label text-white/30 uppercase tracking-widest">Aziende e Eventi</p>
                {eventiPrivatiVoci.map(v => (
                  <Link
                    key={v.href}
                    href={v.href}
                    onClick={() => setBottomMenuOpen(false)}
                    className="block px-4 py-2.5 text-meta text-white/70 active:bg-white/10 transition-colors"
                  >
                    {v.label}
                  </Link>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </>
  )
}
