'use client'

import { useState } from 'react'
import { inputClass, labelClass } from '@/lib/form-classes'

const OPZIONI_BUONO = [
  { value: 'cena',         label: 'Cena alla carta — 50 € a persona' },
  { value: 'pizza',        label: 'Serata pizza — 25 € a persona' },
  { value: 'personalizzato', label: 'Formula personalizzata' },
] as const

type OpzioneBuono = typeof OPZIONI_BUONO[number]['value'] | ''

export default function FormBuonoRegalo() {
  const [stato, setStato] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle')
  const [loadedAt] = useState(() => Date.now())
  const [tipoBuono, setTipoBuono] = useState<OpzioneBuono>('')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setStato('loading')

    const fd = new FormData(e.currentTarget)

    // Anti-spam: honeypot + timing
    if (fd.get('website') || Date.now() - loadedAt < 3000) {
      setStato('ok')
      return
    }

    const tipo = fd.get('tipo_buono') as OpzioneBuono
    const importo = fd.get('importo_personalizzato') as string
    const note = (fd.get('note') as string)?.trim()

    const parti: string[] = []
    if (tipo === 'cena')    parti.push('Richiesta buono regalo: Cena alla carta — 50 € a persona.')
    if (tipo === 'pizza')   parti.push('Richiesta buono regalo: Serata pizza — 25 € a persona.')
    if (tipo === 'personalizzato') {
      parti.push(`Richiesta buono regalo: Formula personalizzata${importo ? ` — importo richiesto: ${importo} €` : ''}.`)
    }
    if (note) parti.push(`Note: ${note}`)

    const payload = {
      nome:               fd.get('nome'),
      cognome:            '',
      telefono:           fd.get('telefono'),
      email:              fd.get('email'),
      messaggio:          parti.join(' '),
      data_nascita:       null,
      consenso_privacy:   fd.get('consenso_privacy') === 'on',
      consenso_marketing: fd.get('consenso_marketing') === 'on',
      website:            fd.get('website'),
    }

    try {
      const res = await fetch('/.netlify/functions/contatta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) throw new Error()
      setStato('ok')
    } catch {
      setStato('error')
    }
  }

  if (stato === 'ok') {
    return (
      <div className="rounded-card border border-brand/30 bg-brand/5 px-8 py-10 text-center">
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none" className="text-brand mx-auto mb-4">
          <circle cx="16" cy="16" r="15" stroke="currentColor" strokeWidth="1.5" />
          <path d="M10 16.5l4.5 4.5 7.5-8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <p className="font-semibold text-neutral-800 mb-2" style={{ fontSize: 'var(--text-lead)' }}>
          Richiesta inviata
        </p>
        <p className="text-neutral-500 font-light" style={{ fontSize: 'var(--text-body)' }}>
          Ti contatteremo a breve per confermare il tuo buono regalo.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">

      {/* Honeypot anti-spam */}
      <div aria-hidden="true" tabIndex={-1} style={{ position: 'absolute', left: '-9999px', opacity: 0, pointerEvents: 'none' }}>
        <label>Non compilare questo campo</label>
        <input name="website" type="text" autoComplete="off" tabIndex={-1} />
      </div>

      {/* Nome + Telefono */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="flex flex-col gap-2">
          <label className={labelClass} style={{ fontSize: 'var(--text-meta)' }}>Nome *</label>
          <input name="nome" type="text" required placeholder="Mario"
            className={inputClass} style={{ fontSize: 'var(--text-meta)' }} />
        </div>
        <div className="flex flex-col gap-2">
          <label className={labelClass} style={{ fontSize: 'var(--text-meta)' }}>Telefono *</label>
          <input name="telefono" type="tel" required placeholder="+39 333 000 0000"
            className={inputClass} style={{ fontSize: 'var(--text-meta)' }} />
        </div>
      </div>

      {/* Email */}
      <div className="flex flex-col gap-2">
        <label className={labelClass} style={{ fontSize: 'var(--text-meta)' }}>Email *</label>
        <input name="email" type="email" required placeholder="mario@email.it"
          className={inputClass} style={{ fontSize: 'var(--text-meta)' }} />
      </div>

      {/* Tipo buono — radio cards */}
      <div className="flex flex-col gap-2">
        <label className={labelClass} style={{ fontSize: 'var(--text-meta)' }}>Quale buono ti interessa? *</label>
        <div className="flex flex-col gap-2 mt-1">
          {OPZIONI_BUONO.map((opzione) => (
            <label
              key={opzione.value}
              className={`flex items-center gap-3 px-4 py-3 rounded-btn border cursor-pointer transition-colors ${
                tipoBuono === opzione.value
                  ? 'border-brand/60 bg-brand/5'
                  : 'border-neutral-200 hover:border-brand/30 hover:bg-neutral-50'
              }`}
            >
              <input
                type="radio"
                name="tipo_buono"
                value={opzione.value}
                required
                checked={tipoBuono === opzione.value}
                onChange={() => setTipoBuono(opzione.value)}
                className="accent-black w-4 h-4 cursor-pointer flex-shrink-0"
              />
              <span className="text-neutral-700 font-light" style={{ fontSize: 'var(--text-meta)' }}>
                {opzione.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Importo personalizzato — appare solo se Formula personalizzata */}
      {tipoBuono === 'personalizzato' && (
        <div className="flex flex-col gap-2">
          <label className={labelClass} style={{ fontSize: 'var(--text-meta)' }}>
            Importo desiderato (€) <span className="text-neutral-400 font-light">(opzionale)</span>
          </label>
          <input name="importo_personalizzato" type="number" min="1" placeholder="Es. 75"
            className={inputClass} style={{ fontSize: 'var(--text-meta)' }} />
        </div>
      )}

      {/* Note */}
      <div className="flex flex-col gap-2">
        <label className={labelClass} style={{ fontSize: 'var(--text-meta)' }}>
          Note <span className="text-neutral-400 font-light">(opzionale)</span>
        </label>
        <textarea name="note" rows={3} placeholder="Es. quanti buoni, per quale occasione…"
          className={`${inputClass} resize-none`} style={{ fontSize: 'var(--text-meta)' }} />
      </div>

      {/* Consensi */}
      <div className="flex flex-col gap-3 pt-1">
        <label className="flex items-start gap-3 cursor-pointer">
          <input name="consenso_privacy" type="checkbox" required
            className="mt-0.5 flex-shrink-0 accent-black w-4 h-4 cursor-pointer" />
          <span className="text-neutral-500 font-light leading-relaxed" style={{ fontSize: 'var(--text-meta)' }}>
            Ho letto e accetto la{' '}
            <a href="/privacy" className="underline underline-offset-2 hover:text-black transition-colors">Privacy Policy</a>. *
          </span>
        </label>
        <label className="flex items-start gap-3 cursor-pointer">
          <input name="consenso_marketing" type="checkbox"
            className="mt-0.5 flex-shrink-0 accent-black w-4 h-4 cursor-pointer" />
          <span className="text-neutral-500 font-light leading-relaxed" style={{ fontSize: 'var(--text-meta)' }}>
            Acconsento a ricevere comunicazioni promozionali da Boogie Bistrot.
          </span>
        </label>
      </div>

      {stato === 'error' && (
        <p className="text-red-500 font-light" style={{ fontSize: 'var(--text-meta)' }}>
          Si è verificato un errore. Riprova o contattaci al <a href="tel:+390399260568" className="underline">039 9260568</a>.
        </p>
      )}

      <button
        type="submit"
        disabled={stato === 'loading'}
        className="self-start border border-black text-black hover:bg-black hover:text-white font-semibold px-8 py-3 rounded-btn transition-colors mt-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        style={{ fontSize: 'var(--text-meta)' }}
      >
        {stato === 'loading' ? 'Invio in corso…' : 'Richiedi il buono'}
      </button>

    </form>
  )
}
