import type { Metadata } from 'next'
import PaginaHero from '@/components/PaginaHero'
import Footer from '@/components/Footer'
import FadeIn from '@/components/FadeIn'
import FormBuonoRegalo from '@/components/FormBuonoRegalo'
import { fetchMedia } from '@/lib/media'

export const metadata: Metadata = {
  title: 'Buono Regalo | Boogie Bistrot Colle Brianza',
  description: 'Buoni regalo al Boogie Bistrot di Colle Brianza: cena alla carta a 50 € o serata pizza a 25 € a persona. Comprende portate, dolce, bevande e caffè. Si acquista al ristorante o per telefono.',
  openGraph: {
    title: 'Buono Regalo | Boogie Bistrot Colle Brianza',
    description: 'Buoni regalo al Boogie Bistrot di Colle Brianza: cena alla carta a 50 € o serata pizza a 25 € a persona. Comprende portate, dolce, bevande e caffè. Si acquista al ristorante o per telefono.',
    locale: 'it_IT',
    siteName: 'Boogie Bistrot',
  },
}
export const revalidate = 259200

const BUONI = [
  {
    importo: 50,
    titolo: 'Cena alla carta',
    descrizione: 'Due portate a scelta dalla carta, poi dolce, vino e caffè — una cena completa.',
    include: [
      '2 portate a scelta dalla nostra carta',
      'Dolce del giorno',
      'Acqua',
      'Un calice di vino',
      'Caffè',
    ],
    icona: '🍽️',
  },
  {
    importo: 25,
    titolo: 'Serata pizza',
    descrizione: 'Pizza a scelta dal forno a legna, dolce del giorno e bibita inclusi.',
    include: [
      'Pizza a scelta',
      'Dolce del giorno',
      'Bibita',
      'Caffè',
    ],
    icona: '🍕',
  },
]

const BUONO_PERSONALIZZATO = {
  titolo: 'Formula personalizzata',
  descrizione: 'Scegli tu l\'importo e il contenuto — lo costruiamo insieme in base all\'occasione.',
  icona: '🎁',
}

export default async function BuonoRegaloPage() {
  const [mediaCarta, mediaPizza] = await Promise.all([
    fetchMedia('carta'),
    fetchMedia('pizza'),
  ])
  const heroImage = mediaCarta[0]?.url ?? mediaPizza[0]?.url ?? '/images/hero/giardino-boogie-bistrot-colle-brianza.avif'

  return (
    <main>
      <PaginaHero
        titolo="Buono Regalo"
        sottotitolo="Cena alla carta o serata pizza"
        tagline="Da 25 € a persona — si ritira direttamente al ristorante"
        image={heroImage}
      />

      {/* ── Introduzione ── */}
      <section className="py-20 px-6 md:px-14 bg-white">
        <div className="max-w-3xl mx-auto">
          <FadeIn>
            <span
              className="uppercase text-black/40 font-medium"
              style={{ fontSize: 'var(--text-label)', letterSpacing: 'var(--tracking-label)' }}
            >
              Buoni regalo
            </span>
            <h2 className="font-semibold text-neutral-900 mt-4 mb-5 leading-tight" style={{ fontSize: 'var(--text-section)' }}>
              Regala una serata al Boogie Bistrot
            </h2>
            <p className="text-neutral-500 font-light leading-relaxed" style={{ fontSize: 'var(--text-body)' }}>
              Un compleanno, un anniversario, un pensiero per chi vuoi bene — a volte il regalo più bello è
              {' '}<strong className="text-neutral-700 font-medium">una serata fuori a tavola</strong>.
              I nostri buoni regalo si acquistano direttamente al ristorante oppure contattandoci per telefono o email.
            </p>
          </FadeIn>
        </div>
      </section>

      {/* ── Buoni disponibili ── */}
      <section className="py-20 px-6 md:px-14 bg-surface-dark">
        <div className="max-w-3xl mx-auto">
          <FadeIn>
            <span
              className="uppercase text-white/40 font-medium"
              style={{ fontSize: 'var(--text-label)', letterSpacing: 'var(--tracking-label)' }}
            >
              I nostri buoni
            </span>
            <h2 className="font-semibold text-white mt-4 mb-10 leading-tight" style={{ fontSize: 'var(--text-section)' }}>
              Cena alla carta o serata pizza
            </h2>
          </FadeIn>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {BUONI.map((buono, i) => (
              <FadeIn key={buono.importo} delay={i * 0.1}>
                <div className="rounded-card border border-white/10 bg-white/5 overflow-hidden flex flex-col h-full">

                  {/* Header */}
                  <div className="border-b border-white/10 px-6 py-5 flex items-center gap-4">
                    <span style={{ fontSize: '1.75rem' }} aria-hidden="true">{buono.icona}</span>
                    <div>
                      <span
                        className="text-white/40 uppercase font-medium block"
                        style={{ fontSize: 'var(--text-label)', letterSpacing: 'var(--tracking-label)' }}
                      >
                        Buono Regalo
                      </span>
                      <span className="text-white font-semibold block leading-tight" style={{ fontSize: 'var(--text-lead)' }}>
                        {buono.titolo}
                      </span>
                    </div>
                  </div>

                  {/* Prezzo */}
                  <div className="px-6 pt-6 pb-2">
                    <div className="flex items-baseline gap-1">
                      <span className="font-bold text-brand leading-none" style={{ fontSize: 'var(--text-display)' }}>
                        {buono.importo} €
                      </span>
                      <span className="text-brand/60 font-medium" style={{ fontSize: 'var(--text-meta)' }}>
                        a persona
                      </span>
                    </div>
                    <p className="text-white/50 font-light mt-2 leading-snug" style={{ fontSize: 'var(--text-meta)' }}>
                      {buono.descrizione}
                    </p>
                  </div>

                  {/* Comprende */}
                  <div className="px-6 pb-6 flex-1">
                    <span
                      className="text-white/30 uppercase font-medium block mt-4 mb-3"
                      style={{ fontSize: 'var(--text-label)', letterSpacing: 'var(--tracking-label)' }}
                    >
                      Comprende
                    </span>
                    <ul className="flex flex-col gap-2">
                      {buono.include.map((voce) => (
                        <li key={voce} className="flex items-center gap-2.5 text-white/70 font-light" style={{ fontSize: 'var(--text-meta)' }}>
                          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="flex-shrink-0 text-brand/60" aria-hidden="true">
                            <path d="M2.5 7l3 3 6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                          {voce}
                        </li>
                      ))}
                    </ul>
                  </div>

                </div>
              </FadeIn>
            ))}

            {/* Card buono personalizzato */}
            <FadeIn delay={0.2}>
              <div className="rounded-card border border-white/10 bg-white/5 overflow-hidden flex flex-col h-full border-dashed">

                {/* Header */}
                <div className="border-b border-white/10 px-6 py-5 flex items-center gap-4">
                  <span style={{ fontSize: '1.75rem' }} aria-hidden="true">{BUONO_PERSONALIZZATO.icona}</span>
                  <div>
                    <span
                      className="text-white/40 uppercase font-medium block"
                      style={{ fontSize: 'var(--text-label)', letterSpacing: 'var(--tracking-label)' }}
                    >
                      Buono Regalo
                    </span>
                    <span className="text-white font-semibold block leading-tight" style={{ fontSize: 'var(--text-lead)' }}>
                      {BUONO_PERSONALIZZATO.titolo}
                    </span>
                  </div>
                </div>

                {/* Prezzo */}
                <div className="px-6 pt-6 pb-2">
                  <div className="flex items-baseline gap-1">
                    <span className="font-bold text-brand/60 leading-none" style={{ fontSize: 'var(--text-display)' }}>
                      ? €
                    </span>
                  </div>
                  <p className="text-white/50 font-light mt-2 leading-snug" style={{ fontSize: 'var(--text-meta)' }}>
                    {BUONO_PERSONALIZZATO.descrizione}
                  </p>
                </div>

                {/* CTA */}
                <div className="px-6 pb-6 flex-1 flex flex-col justify-end">
                  <a
                    href="#acquista"
                    className="mt-6 inline-flex items-center justify-center gap-2 border border-white/20 hover:border-brand/50 hover:bg-brand/5 text-white/70 hover:text-white font-medium px-5 py-3 rounded-btn transition-colors"
                    style={{ fontSize: 'var(--text-meta)' }}
                  >
                    Contattaci per la tua formula →
                  </a>
                </div>

              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* ── Form richiesta buono ── */}
      <section id="acquista" className="py-20 px-6 md:px-14 bg-white">
        <div className="max-w-2xl mx-auto">
          <FadeIn>
            <span
              className="uppercase text-black/40 font-medium"
              style={{ fontSize: 'var(--text-label)', letterSpacing: 'var(--tracking-label)' }}
            >
              Richiedilo subito
            </span>
            <h2 className="font-semibold text-neutral-900 mt-4 mb-4 leading-tight" style={{ fontSize: 'var(--text-section)' }}>
              Come avere il tuo buono
            </h2>
            <p className="text-neutral-500 font-light leading-relaxed mb-2" style={{ fontSize: 'var(--text-body)' }}>
              Compila il modulo e ti contatteremo entro la giornata per confermare il buono.
              Puoi anche chiamarci o passare direttamente in cassa al ristorante.
            </p>
            <div className="flex flex-wrap gap-4 mb-10">
              <a
                href="tel:+390399260568"
                className="inline-flex items-center gap-2 text-neutral-700 font-medium hover:text-black transition-colors"
                style={{ fontSize: 'var(--text-meta)' }}
              >
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M2 3.6C2 2.72 2.72 2 3.6 2h1.4a.8.8 0 0 1 .76.54l.72 2.16a.8.8 0 0 1-.18.82L5.28 6.54a8.4 8.4 0 0 0 4.18 4.18l1.02-1.02a.8.8 0 0 1 .82-.18l2.16.72a.8.8 0 0 1 .54.76V12.4A1.6 1.6 0 0 1 12.4 14C6.43 14 2 9.57 2 3.6Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
                </svg>
                039 9260568
              </a>
              <span className="text-neutral-300" aria-hidden="true">·</span>
              <a
                href="tel:+393465813309"
                className="inline-flex items-center gap-2 text-neutral-700 font-medium hover:text-black transition-colors"
                style={{ fontSize: 'var(--text-meta)' }}
              >
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M2 3.6C2 2.72 2.72 2 3.6 2h1.4a.8.8 0 0 1 .76.54l.72 2.16a.8.8 0 0 1-.18.82L5.28 6.54a8.4 8.4 0 0 0 4.18 4.18l1.02-1.02a.8.8 0 0 1 .82-.18l2.16.72a.8.8 0 0 1 .54.76V12.4A1.6 1.6 0 0 1 12.4 14C6.43 14 2 9.57 2 3.6Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
                </svg>
                346 5813309
              </a>
            </div>
            <FormBuonoRegalo />
          </FadeIn>
        </div>
      </section>

      <Footer />
    </main>
  )
}
