'use client'

import { useState, useRef, useCallback } from 'react'
import { inputClass, labelClass } from '@/lib/form-classes'

// ─── Tipi ─────────────────────────────────────────────────────────────────────

const OPZIONI_BUONO = [
  { value: 'cena',         label: 'Cena alla carta',       prezzo: '50 € a persona', desc: '2 portate · dolce · vino · acqua · caffè' },
  { value: 'cena-due',     label: 'Cena alla carta per due', prezzo: '100 €',        desc: '2 portate a testa · dolce · vino · acqua · caffè' },
  { value: 'pizza',        label: 'Serata pizza',          prezzo: '25 € a persona', desc: 'pizza · dolce · bibita · caffè' },
  { value: 'personalizzato', label: 'Formula personalizzata', prezzo: '? €',         desc: 'Scegli tu importo e contenuto' },
] as const

type OpzioneBuono = typeof OPZIONI_BUONO[number]['value'] | ''

const STEP_NAMES = ['Tipo di buono', 'Destinatario', 'Contatti']
const TOTAL_STEPS = 3

// ─── Barra di progresso ─────────────────────────────────────────────────────

function ProgressBar({ step, total }: { step: number; total: number }) {
  const base = 20
  const perStep = (100 - base) / total
  const percent = Math.min(base + (step - 1) * perStep, 100)

  return (
    <div className="w-full mb-8">
      <div className="flex justify-between items-center mb-2">
        <span className="text-neutral-400 font-light" style={{ fontSize: 'var(--text-meta)' }}>
          Step {step} di {total}
        </span>
        <span className="text-neutral-400 font-light" style={{ fontSize: 'var(--text-meta)' }}>
          {Math.round(percent)}%
        </span>
      </div>
      <div className="w-full h-1.5 bg-neutral-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-brand rounded-full transition-all duration-500 ease-out"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}

// ─── Bottone navigazione ─────────────────────────────────────────────────────

function NavButton({
  onClick, disabled, variant = 'primary', children,
}: {
  onClick?: () => void
  disabled?: boolean
  variant?: 'primary' | 'ghost'
  children: React.ReactNode
}) {
  const base = 'font-semibold rounded-btn transition-colors cursor-pointer'
  const styles =
    variant === 'primary'
      ? `${base} bg-brand hover:bg-brand-hover disabled:opacity-40 disabled:cursor-not-allowed text-black px-8`
      : `${base} bg-transparent text-neutral-400 hover:text-neutral-600 px-4`

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={styles}
      style={{ fontSize: 'var(--text-body)', minHeight: '48px' }}
    >
      {children}
    </button>
  )
}

// ─── Componente principale ──────────────────────────────────────────────────

export default function FormBuonoRegalo() {
  const [step, setStep] = useState(1)
  const [stato, setStato] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle')
  const [loadedAt] = useState(() => Date.now())
  const topRef = useRef<HTMLDivElement>(null)
  const successRef = useRef<HTMLDivElement>(null)

  // Step 1 — Tipo buono
  const [tipoBuono, setTipoBuono] = useState<OpzioneBuono>('')
  const [importoCustom, setImportoCustom] = useState('')
  const [dedica, setDedica] = useState('')

  // Step 2 — Destinatario
  const [nomeDestinatario, setNomeDestinatario] = useState('')
  const [occasione, setOccasione] = useState('')

  // Step 3 — Contatti (chi acquista)
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [telefono, setTelefono] = useState('')
  const [note, setNote] = useState('')
  const [consensoPrivacy, setConsensoPrivacy] = useState(false)
  const [consensoMarketing, setConsensoMarketing] = useState(false)
  const [website, setWebsite] = useState('') // honeypot

  // ── Navigazione ─────────────────────────────────────────────────────────

  const scrollTop = useCallback(() => {
    setTimeout(() => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }, [])

  function goToStep(n: number) {
    setStep(n)
    scrollTop()
  }

  function nextStep() { goToStep(step + 1) }
  function prevStep() { goToStep(step - 1) }

  // ── Validazione ─────────────────────────────────────────────────────────

  const step1Valid = tipoBuono !== '' && (tipoBuono !== 'personalizzato' || importoCustom.trim() !== '')
  const step2Valid = true // destinatario è opzionale
  const step3Valid = nome.trim() !== '' && email.trim() !== '' && telefono.trim() !== '' && consensoPrivacy

  // ── Submit ──────────────────────────────────────────────────────────────

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!step3Valid) return

    // Anti-spam: honeypot + timing
    if (website || Date.now() - loadedAt < 3000) {
      setStato('ok')
      return
    }

    setStato('loading')

    const opzione = OPZIONI_BUONO.find(o => o.value === tipoBuono)
    const parti: string[] = []

    if (tipoBuono === 'personalizzato') {
      parti.push(`Richiesta buono regalo: Formula personalizzata — importo richiesto: ${importoCustom} €.`)
    } else if (opzione) {
      parti.push(`Richiesta buono regalo: ${opzione.label} — ${opzione.prezzo}.`)
    }
    if (nomeDestinatario) parti.push(`Destinatario: ${nomeDestinatario}.`)
    if (occasione) parti.push(`Occasione: ${occasione}.`)
    if (dedica) parti.push(`Dedica: "${dedica}".`)
    if (note) parti.push(`Note: ${note}`)

    const payload = {
      nome,
      cognome: '',
      telefono,
      email,
      messaggio: parti.join(' '),
      data_nascita: null,
      consenso_privacy: consensoPrivacy,
      consenso_marketing: consensoMarketing,
      website,
    }

    try {
      const res = await fetch('/.netlify/functions/contatta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) throw new Error()
      setStato('ok')
      setTimeout(() => successRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50)
    } catch {
      setStato('error')
    }
  }

  // ── Successo ────────────────────────────────────────────────────────────

  if (stato === 'ok') {
    return (
      <div ref={successRef} className="rounded-card border border-brand/30 bg-brand/10 p-10 text-center">
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none" className="text-brand mx-auto mb-4">
          <circle cx="16" cy="16" r="15" stroke="currentColor" strokeWidth="1.5" />
          <path d="M10 16.5l4.5 4.5 7.5-8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <p className="font-semibold text-neutral-800 mb-2" style={{ fontSize: 'var(--text-section)' }}>
          Richiesta inviata
        </p>
        <p className="text-neutral-500 font-light" style={{ fontSize: 'var(--text-body)' }}>
          Ti contatteremo a breve per confermare il tuo buono regalo.
        </p>
      </div>
    )
  }

  // ── Render ──────────────────────────────────────────────────────────────

  return (
    <div ref={topRef}>
      <ProgressBar step={step} total={TOTAL_STEPS} />

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">

        {/* Honeypot anti-spam */}
        <div aria-hidden="true" tabIndex={-1} style={{ position: 'absolute', left: '-9999px', opacity: 0, pointerEvents: 'none' }}>
          <label>Non compilare questo campo</label>
          <input name="website" type="text" autoComplete="off" tabIndex={-1}
            value={website} onChange={e => setWebsite(e.target.value)} />
        </div>

        {/* ── STEP 1: Tipo di buono ─────────────────────────────────────── */}
        {step === 1 && (
          <div>
            <p className="text-black font-medium mb-6" style={{ fontSize: 'var(--text-section)' }}>
              Quale buono ti interessa?
            </p>

            <div className="flex flex-col gap-3">
              {OPZIONI_BUONO.map((opzione) => (
                <button
                  key={opzione.value}
                  type="button"
                  onClick={() => setTipoBuono(opzione.value)}
                  className={`text-left px-5 py-4 rounded-btn border transition-colors ${
                    tipoBuono === opzione.value
                      ? 'border-brand bg-brand/10'
                      : 'border-neutral-200 bg-neutral-50 hover:border-neutral-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <span className={`font-medium block ${tipoBuono === opzione.value ? 'text-brand' : 'text-neutral-700'}`} style={{ fontSize: 'var(--text-body)' }}>
                        {opzione.label}
                      </span>
                      <span className="text-neutral-400 font-light block mt-0.5" style={{ fontSize: 'var(--text-meta)' }}>
                        {opzione.desc}
                      </span>
                    </div>
                    <span className={`font-bold flex-shrink-0 ${tipoBuono === opzione.value ? 'text-brand' : 'text-neutral-500'}`} style={{ fontSize: 'var(--text-lead)' }}>
                      {opzione.prezzo}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            {/* Importo personalizzato */}
            {tipoBuono === 'personalizzato' && (
              <div className="mt-5">
                <label className={labelClass} style={{ fontSize: 'var(--text-meta)' }}>Importo desiderato (€) *</label>
                <input
                  type="number"
                  min="1"
                  placeholder="Es. 75"
                  value={importoCustom}
                  onChange={e => setImportoCustom(e.target.value)}
                  className={inputClass}
                  style={{ fontSize: 'var(--text-body)', minHeight: '48px' }}
                />
              </div>
            )}

            <div className="mt-8 flex justify-end">
              <NavButton onClick={nextStep} disabled={!step1Valid}>Avanti →</NavButton>
            </div>
          </div>
        )}

        {/* ── STEP 2: Destinatario ──────────────────────────────────────── */}
        {step === 2 && (
          <div>
            <p className="text-black font-medium mb-2" style={{ fontSize: 'var(--text-section)' }}>
              Per chi è il regalo?
            </p>
            <p className="text-neutral-500 font-light mb-6" style={{ fontSize: 'var(--text-body)' }}>
              Questi campi sono opzionali — se preferisci puoi compilarli dopo.
            </p>

            <div className="flex flex-col gap-5">
              <div>
                <label className={labelClass} style={{ fontSize: 'var(--text-meta)' }}>
                  Nome del destinatario <span className="text-neutral-400 font-light">(opzionale)</span>
                </label>
                <input
                  type="text"
                  value={nomeDestinatario}
                  onChange={e => setNomeDestinatario(e.target.value)}
                  className={inputClass}
                  style={{ fontSize: 'var(--text-body)', minHeight: '48px' }}
                  placeholder="Mario Rossi"
                />
              </div>

              <div>
                <label className={labelClass} style={{ fontSize: 'var(--text-meta)' }}>
                  Occasione <span className="text-neutral-400 font-light">(opzionale)</span>
                </label>
                <div className="flex flex-wrap gap-2 mt-1">
                  {['Compleanno', 'Anniversario', 'Natale', 'Ringraziamento', 'Altro'].map(occ => (
                    <button
                      key={occ}
                      type="button"
                      onClick={() => setOccasione(prev => prev === occ ? '' : occ)}
                      className={`px-4 rounded-btn border font-light transition-colors ${
                        occasione === occ
                          ? 'border-brand bg-brand/10 text-brand'
                          : 'border-neutral-200 bg-neutral-50 text-neutral-500 hover:border-neutral-300'
                      }`}
                      style={{ fontSize: 'var(--text-meta)', minHeight: '44px' }}
                    >
                      {occ}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className={labelClass} style={{ fontSize: 'var(--text-meta)' }}>
                  Dedica <span className="text-neutral-400 font-light">(opzionale)</span>
                </label>
                <textarea
                  rows={2}
                  value={dedica}
                  onChange={e => setDedica(e.target.value)}
                  className={`${inputClass} resize-none`}
                  style={{ fontSize: 'var(--text-body)' }}
                  placeholder="Es. Con affetto, per il tuo compleanno!"
                />
              </div>
            </div>

            <div className="mt-8 flex justify-between items-center">
              <NavButton variant="ghost" onClick={prevStep}>← Indietro</NavButton>
              <NavButton onClick={nextStep}>Avanti →</NavButton>
            </div>
          </div>
        )}

        {/* ── STEP 3: Contatti + Consensi + Submit ──────────────────────── */}
        {step === 3 && (
          <div>
            <p className="text-black font-medium mb-2" style={{ fontSize: 'var(--text-section)' }}>
              Quasi fatto!
            </p>
            <p className="text-neutral-500 font-light mb-6" style={{ fontSize: 'var(--text-body)' }}>
              Lasciaci i tuoi dati e ti contatteremo per confermare il buono.
            </p>

            <div className="flex flex-col gap-5">
              {/* Riepilogo */}
              <div className="rounded-card border border-black/8 bg-black/2 p-4 flex flex-col gap-1">
                <p className="text-neutral-500 font-medium mb-1" style={{ fontSize: 'var(--text-meta)' }}>Riepilogo</p>
                <p className="text-neutral-700" style={{ fontSize: 'var(--text-meta)' }}>
                  🎁 {OPZIONI_BUONO.find(o => o.value === tipoBuono)?.label}
                  {tipoBuono === 'personalizzato' && importoCustom ? ` — ${importoCustom} €` : tipoBuono !== 'personalizzato' ? ` — ${OPZIONI_BUONO.find(o => o.value === tipoBuono)?.prezzo}` : ''}
                </p>
                {nomeDestinatario && (
                  <p className="text-neutral-700" style={{ fontSize: 'var(--text-meta)' }}>👤 Per: {nomeDestinatario}</p>
                )}
                {occasione && (
                  <p className="text-neutral-700" style={{ fontSize: 'var(--text-meta)' }}>🎉 {occasione}</p>
                )}
              </div>

              <div>
                <label className={labelClass} style={{ fontSize: 'var(--text-meta)' }}>Il tuo nome *</label>
                <input
                  type="text"
                  required
                  value={nome}
                  onChange={e => setNome(e.target.value)}
                  className={inputClass}
                  style={{ fontSize: 'var(--text-body)', minHeight: '48px' }}
                  placeholder="Il tuo nome"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass} style={{ fontSize: 'var(--text-meta)' }}>Email *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className={inputClass}
                    style={{ fontSize: 'var(--text-body)', minHeight: '48px' }}
                    placeholder="mario@email.it"
                  />
                </div>
                <div>
                  <label className={labelClass} style={{ fontSize: 'var(--text-meta)' }}>Telefono *</label>
                  <input
                    type="tel"
                    required
                    value={telefono}
                    onChange={e => setTelefono(e.target.value)}
                    className={inputClass}
                    style={{ fontSize: 'var(--text-body)', minHeight: '48px' }}
                    placeholder="+39 333 000 0000"
                  />
                </div>
              </div>

              <div>
                <label className={labelClass} style={{ fontSize: 'var(--text-meta)' }}>
                  Note <span className="text-neutral-400 font-light">(opzionale)</span>
                </label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  className={`${inputClass} resize-none`}
                  style={{ fontSize: 'var(--text-body)' }}
                  placeholder="Es. quanti buoni, consegna a mano o spedizione…"
                />
              </div>

              <div className="flex flex-col gap-3">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consensoPrivacy}
                    onChange={e => setConsensoPrivacy(e.target.checked)}
                    className="mt-0.5 flex-shrink-0 accent-brand cursor-pointer"
                    style={{ width: '18px', height: '18px' }}
                    required
                  />
                  <span className="text-neutral-500 font-light leading-relaxed" style={{ fontSize: 'var(--text-meta)' }}>
                    Ho letto e accetto la{' '}
                    <a href="/privacy" className="text-brand underline underline-offset-2 hover:text-brand-hover">
                      Privacy Policy
                    </a> *
                  </span>
                </label>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consensoMarketing}
                    onChange={e => setConsensoMarketing(e.target.checked)}
                    className="mt-0.5 flex-shrink-0 accent-brand cursor-pointer"
                    style={{ width: '18px', height: '18px' }}
                  />
                  <span className="text-neutral-500 font-light leading-relaxed" style={{ fontSize: 'var(--text-meta)' }}>
                    Acconsento a ricevere comunicazioni promozionali da Boogie Bistrot
                  </span>
                </label>
              </div>

              {stato === 'error' && (
                <p role="alert" className="text-red-600" style={{ fontSize: 'var(--text-meta)' }}>
                  Si è verificato un errore. Riprova o contattaci al <a href="tel:+390399260568" className="underline">039 9260568</a>.
                </p>
              )}
            </div>

            <div className="mt-8 flex justify-between items-center">
              <NavButton variant="ghost" onClick={prevStep}>← Indietro</NavButton>
              <button
                type="submit"
                disabled={stato === 'loading' || !step3Valid}
                className="bg-brand hover:bg-brand-hover disabled:opacity-40 disabled:cursor-not-allowed text-black font-semibold px-8 rounded-btn transition-colors cursor-pointer"
                style={{ fontSize: 'var(--text-body)', minHeight: '48px' }}
              >
                {stato === 'loading' ? 'Invio in corso…' : 'Richiedi il buono'}
              </button>
            </div>
          </div>
        )}

      </form>
    </div>
  )
}
