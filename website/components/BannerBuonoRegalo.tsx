import Link from 'next/link'

export default function BannerBuonoRegalo({ variant = 'gold' }: { variant?: 'gold' | 'dark' }) {
  const isDark = variant === 'dark'
  return (
    <section className={`py-10 px-6 md:px-14 ${isDark ? 'bg-surface-dark' : 'bg-brand'}`}>
      <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-start sm:items-center gap-5 justify-between">
        <div className="flex items-start gap-4">
          <span className="text-2xl leading-none mt-0.5 flex-shrink-0" aria-hidden="true">🎁</span>
          <div>
            <p className={`font-semibold leading-snug ${isDark ? 'text-white' : 'text-black'}`} style={{ fontSize: 'var(--text-lead)' }}>
              Regala una serata al Boogie Bistrot
            </p>
            <p className={`font-light mt-0.5 ${isDark ? 'text-white/50' : 'text-black/50'}`} style={{ fontSize: 'var(--text-meta)' }}>
              Buoni da 25 € o 50 € a persona — cena alla carta o serata pizza
            </p>
          </div>
        </div>
        <Link
          href="/buono-regalo"
          className={`flex-shrink-0 font-semibold px-5 py-3 rounded-btn transition-colors whitespace-nowrap ${isDark ? 'bg-brand hover:bg-brand-hover text-black' : 'bg-black hover:bg-black/80 text-white'}`}
          style={{ fontSize: 'var(--text-meta)' }}
        >
          Scopri i buoni regalo →
        </Link>
      </div>
    </section>
  )
}
