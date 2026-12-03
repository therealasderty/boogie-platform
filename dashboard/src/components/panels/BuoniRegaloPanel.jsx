import { useState, useRef, useEffect } from 'react'
import { flushSync } from 'react-dom'
import { toPng } from 'html-to-image'
import { jsPDF } from 'jspdf'
import { authFetch } from '../../lib/authFetch.js'
import { IconGift } from '../../icons/index.jsx'
import styles from './BuoniRegaloPanel.module.css'

const API_BASE = import.meta.env.VITE_API_BASE ?? '/.netlify/functions'

const TEMPLATES = [
  {
    id: 'cena',
    titolo: 'Cena alla carta',
    importo: '50',
    incluso: '2 portate · dolce · vino · acqua · caffè',
  },
  {
    id: 'cena-due',
    titolo: 'Cena alla carta per due',
    importo: '100',
    incluso: '2 portate a testa · dolce · vino · acqua · caffè',
  },
  {
    id: 'pizza',
    titolo: 'Serata pizza',
    importo: '25',
    incluso: 'pizza · dolce · bibita · caffè',
  },
  {
    id: 'personalizzato',
    titolo: 'Formula personalizzata',
    importo: null,
    incluso: null,
  },
]

export default function BuoniRegaloPanel() {
  const [tipo, setTipo] = useState('cena')
  const [importoCustom, setImportoCustom] = useState('')
  const [titoloCustom, setTitoloCustom] = useState(TEMPLATES[0].titolo)
  const [inclusoCustom, setInclusoCustom] = useState(TEMPLATES[0].incluso ?? '')
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [dedica, setDedica] = useState('')
  const [tipoEmissione, setTipoEmissione] = useState('Elettronico')
  const [codice, setCodice] = useState('')
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState(null)

  // Registro
  const [registro, setRegistro] = useState([])
  const [loadingRegistro, setLoadingRegistro] = useState(false)
  const [showRegistro, setShowRegistro] = useState(false)

  const a4Ref = useRef(null)

  useEffect(() => { loadRegistro() }, [])

  async function loadRegistro() {
    setLoadingRegistro(true)
    try {
      const res = await authFetch(`${API_BASE}/gestisci-buoni-regalo`)
      if (res.ok) {
        const data = await res.json()
        setRegistro(data)
      }
    } catch (e) {
      console.error('Registro:', e)
    } finally {
      setLoadingRegistro(false)
    }
  }

  function handleSetTipo(id) {
    const t = TEMPLATES.find(x => x.id === id)
    setTipo(id)
    setTitoloCustom(t.titolo)
    setInclusoCustom(t.incluso ?? '')
  }

  const scadenza = (() => {
    const d = new Date()
    d.setFullYear(d.getFullYear() + 1)
    return d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })
  })()

  const tmpl = TEMPLATES.find(t => t.id === tipo)
  const importo = tipo === 'personalizzato' ? importoCustom : tmpl.importo
  const titolo = titoloCustom
  const incluso = inclusoCustom

  async function saveBuono() {
    const res = await authFetch(`${API_BASE}/gestisci-buoni-regalo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tipoEmissione,
        tipoContenuto: titolo,
        incluso: incluso || null,
        importo: importo || null,
        nomeDestinatario: nome || null,
        emailDestinatario: email || null,
      }),
    })
    if (!res.ok) throw new Error('Errore salvataggio buono')
    const data = await res.json()
    return data.codice
  }

  function pdfFilename() {
    const slug = nome
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    return slug ? `buono-regalo-${slug}.pdf` : 'buono-regalo-boogie.pdf'
  }

  async function buildPdf(codiceBuono) {
    flushSync(() => setCodice(codiceBuono))
    await document.fonts.ready
    const png = await toPng(a4Ref.current, { pixelRatio: 2 })
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true })
    pdf.addImage(png, 'PNG', 0, 0, 210, 297)
    return pdf
  }

  async function handleDownload() {
    if (tipo === 'personalizzato' && !importoCustom) {
      return setMsg({ type: 'err', text: 'Inserisci un importo prima di scaricare.' })
    }
    setLoading(true)
    setMsg(null)
    try {
      const nuovoCodice = await saveBuono()
      const pdf = await buildPdf(nuovoCodice)
      pdf.save(pdfFilename())
      setMsg({ type: 'ok', text: `Buono ${nuovoCodice} scaricato ✓` })
      loadRegistro()
    } catch (err) {
      console.error(err)
      setMsg({ type: 'err', text: 'Errore nella generazione del PDF.' })
    } finally {
      setLoading(false)
    }
  }

  async function handleInvia() {
    if (!email) return setMsg({ type: 'err', text: "Inserisci l'indirizzo email del destinatario." })
    if (tipo === 'personalizzato' && !importoCustom) {
      return setMsg({ type: 'err', text: "Inserisci l'importo del buono." })
    }
    setLoading(true)
    setMsg(null)
    try {
      const nuovoCodice = await saveBuono()
      const pdf = await buildPdf(nuovoCodice)
      const dataUri = pdf.output('datauristring')
      const pdfBase64 = dataUri.slice(dataUri.indexOf(',') + 1)
      const res = await authFetch(`${API_BASE}/invia-buono-regalo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emailDestinatario: email,
          nomeDestinatario: nome || null,
          importo,
          tipo,
          titolo,
          incluso: incluso || null,
          nota: dedica || null,
          codice: nuovoCodice,
          filename: pdfFilename(),
          pdfBase64,
        }),
      })
      if (!res.ok) throw new Error()
      setMsg({ type: 'ok', text: `Buono ${nuovoCodice} inviato a ${email} con PDF allegato ✓` })
      loadRegistro()
    } catch {
      setMsg({ type: 'err', text: "Errore nell'invio. Riprova." })
    } finally {
      setLoading(false)
    }
  }

  async function handleSegnaComeUsato(id, cod) {
    try {
      await authFetch(`${API_BASE}/gestisci-buoni-regalo`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, stato: 'Utilizzato' }),
      })
      loadRegistro()
    } catch (e) {
      console.error(e)
    }
  }

  return (
    <div className={styles.panel}>
      <div className={styles.panelHeader}>
        <div className={styles.panelTitle}>
          <IconGift />
          Buoni Regalo
        </div>
        <button
          className={`btn-secondary btn-sm ${showRegistro ? styles.registroToggleActive : ''}`}
          onClick={() => setShowRegistro(v => !v)}
        >
          {showRegistro ? 'Nascondi registro' : `Registro emessi${registro.length ? ` (${registro.length})` : ''}`}
        </button>
      </div>

      {/* ── Registro ── */}
      {showRegistro && (
        <div className={styles.registroSection}>
          <div className={styles.sectionLabel}>Buoni emessi</div>
          {loadingRegistro ? (
            <div className={styles.registroEmpty}>Caricamento…</div>
          ) : registro.length === 0 ? (
            <div className={styles.registroEmpty}>Nessun buono emesso ancora.</div>
          ) : (
            <div className={styles.registroTableWrap}>
              <table className={styles.registroTable}>
                <thead>
                  <tr>
                    <th>Codice</th>
                    <th>Tipo</th>
                    <th>Contenuto</th>
                    <th>Destinatario</th>
                    <th>Emissione</th>
                    <th>Scadenza</th>
                    <th>Stato</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {registro.map(r => {
                    const f = r.fields
                    const isUsato = f.Stato === 'Utilizzato'
                    return (
                      <tr key={r.id} className={isUsato ? styles.rowUsato : ''}>
                        <td><strong>{f.Codice || '—'}</strong></td>
                        <td>
                          <span className={`${styles.badge} ${f.TipoEmissione === 'Cartaceo' ? styles.badgeCartaceo : styles.badgeElettronico}`}>
                            {f.TipoEmissione || '—'}
                          </span>
                        </td>
                        <td>{f.TipoContenuto || '—'}</td>
                        <td>{f.NomeDestinatario || f.EmailDestinatario || '—'}</td>
                        <td>{f.DataEmissione ? new Date(f.DataEmissione).toLocaleDateString('it-IT') : '—'}</td>
                        <td>{f.DataScadenza || '—'}</td>
                        <td>
                          <span className={`${styles.badge} ${isUsato ? styles.badgeUsato : styles.badgeEmesso}`}>
                            {f.Stato || 'Emesso'}
                          </span>
                        </td>
                        <td>
                          {!isUsato && (
                            <button
                              className="btn-secondary btn-sm"
                              onClick={() => handleSegnaComeUsato(r.id, f.Codice)}
                            >
                              Segna usato
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <div className={styles.layout}>
        {/* ── Form ── */}
        <div className={styles.form}>
          <div className={styles.sectionLabel}>Tipo di buono</div>
          <div className={styles.templateGrid}>
            {TEMPLATES.map(t => (
              <button
                key={t.id}
                className={`${styles.templateCard} ${tipo === t.id ? styles.templateActive : ''}`}
                onClick={() => handleSetTipo(t.id)}
              >
                <div className={styles.templateTitolo}>{t.titolo}</div>
                <div className={styles.templateImporto}>{t.importo ? `${t.importo} €` : '? €'}</div>
              </button>
            ))}
          </div>

          {tipo === 'personalizzato' && (
            <div className={styles.field}>
              <label>Importo (€) <span className={styles.optional}>— uso interno, non visibile sul buono</span></label>
              <input
                type="number"
                min="1"
                step="1"
                placeholder="es. 75"
                value={importoCustom}
                onChange={e => setImportoCustom(e.target.value)}
              />
            </div>
          )}

          <div className={styles.field}>
            <label>Titolo sulla card</label>
            <input
              type="text"
              value={titoloCustom}
              onChange={e => setTitoloCustom(e.target.value)}
            />
          </div>

          <div className={styles.field}>
            <label>Contenuto incluso</label>
            <input
              type="text"
              placeholder="es. pizza · dolce · bibita · caffè"
              value={inclusoCustom}
              onChange={e => setInclusoCustom(e.target.value)}
            />
          </div>

          <div className={styles.row}>
            <div className={styles.field}>
              <label>Nome destinatario <span className={styles.optional}>(facoltativo)</span></label>
              <input
                type="text"
                placeholder="Mario Rossi"
                value={nome}
                onChange={e => setNome(e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label>Email destinatario <span className={styles.optional}>(per invio)</span></label>
              <input
                type="email"
                placeholder="mario@esempio.it"
                value={email}
                onChange={e => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label>Dedica <span className={styles.optional}>(facoltativa)</span></label>
            <textarea
              placeholder='Es. Con affetto, per il tuo compleanno'
              value={dedica}
              onChange={e => setDedica(e.target.value)}
              rows={2}
            />
          </div>

          {/* Tipo emissione */}
          <div className={styles.field}>
            <label>Modalità emissione</label>
            <div className={styles.emissioneRow}>
              {['Elettronico', 'Cartaceo'].map(t => (
                <button
                  key={t}
                  className={`btn-toggle btn-sm ${tipoEmissione === t ? 'active' : ''}`}
                  onClick={() => setTipoEmissione(t)}
                >
                  {t === 'Elettronico' ? '✉ Elettronico' : '🖨 Cartaceo'}
                </button>
              ))}
            </div>
          </div>

          {msg && (
            <div className={`${styles.msg} ${msg.type === 'ok' ? styles.ok : styles.err}`}>
              {msg.text}
            </div>
          )}

          <div className={styles.actions}>
            <button className="btn-secondary btn-sm" onClick={handleDownload} disabled={loading}>
              {loading ? 'Generazione…' : 'Scarica PDF'}
            </button>
            <button className="btn-accent btn-sm" onClick={handleInvia} disabled={loading || !email}>
              {loading ? 'Invio…' : 'Invia per email →'}
            </button>
          </div>
        </div>

        {/* ── Anteprima A4 (quello che vedi = quello che scarichi) ── */}
        <div className={styles.preview}>
          <div className={styles.sectionLabel}>Anteprima A4</div>
          <div className={styles.a4Wrapper}>
            <div className={styles.a4Scaler}>
              {/* ── Pagina A4 reale: 794×1123px ── */}
              <div
                ref={a4Ref}
                style={{
                  width: 794,
                  height: 1123,
                  background: '#faf8f4',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  padding: '0 76px',
                  boxSizing: 'border-box',
                  justifyContent: 'center',
                  fontFamily: "'Raleway', sans-serif",
                }}
              >
                {/* Titolo */}
                <div style={{ fontFamily: "'Loverine', cursive", fontSize: 68, color: '#1A1208', textAlign: 'center', lineHeight: 1.1, marginBottom: 36 }}>
                  Un regalo per te
                </div>

                {/* Card 642×344 — senza importo, layout full-width */}
                <div style={{
                  position: 'relative',
                  width: 642,
                  height: 344,
                  background: '#1A1208',
                  borderRadius: 14,
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  fontFamily: "'Raleway', sans-serif",
                  flexShrink: 0,
                }}>
                  {/* Decorativo */}
                  <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0 }}>
                    <img src="/Logo-Gold.svg" alt="" aria-hidden="true" style={{ position: 'absolute', right: 34, top: 69, width: 170, opacity: 0.055 }} />
                    <svg viewBox="0 0 560 300" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
                      <rect x="10" y="10" width="540" height="280" rx="6" fill="none" stroke="#B8820A" strokeWidth="1" strokeOpacity="0.45"/>
                      <circle cx="452" cy="152" r="92" fill="none" stroke="#B8820A" strokeWidth="0.5" strokeOpacity="0.08"/>
                      <circle cx="452" cy="152" r="66" fill="none" stroke="#B8820A" strokeWidth="0.5" strokeOpacity="0.1"/>
                      <circle cx="452" cy="152" r="40" fill="none" stroke="#B8820A" strokeWidth="0.4" strokeOpacity="0.09"/>
                    </svg>
                  </div>

                  {/* Top bar */}
                  <div style={{ height: 5, background: '#B8820A', flexShrink: 0, position: 'relative', zIndex: 1 }} />

                  {/* Contenuto full-width */}
                  <div style={{ position: 'relative', zIndex: 1, flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '28px 42px' }}>
                    {/* Header: logo + codice */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <img src="/Logo-Gold.svg" style={{ height: 38, display: 'block' }} alt="Boogie Bistrot" />
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 10, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#C8980A', marginBottom: 3 }}>Codice</div>
                        <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: '0.12em', color: '#fff', fontFamily: "'Raleway', sans-serif" }}>{codice || '—'}</div>
                      </div>
                    </div>

                    {/* Titolo + incluso + nome + dedica */}
                    <div>
                      <div style={{ fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.32)', marginBottom: 9 }}>Cosa comprende</div>
                      <div style={{ fontSize: 25, fontWeight: 600, color: '#fff', marginBottom: incluso ? 8 : 0, lineHeight: 1.2 }}>{titolo}</div>
                      {incluso && <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)', lineHeight: 1.65 }}>{incluso}</div>}
                      {(nome || dedica) && (
                        <div style={{ marginTop: 10 }}>
                          {nome && (
                            <div>
                              <div style={{ fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.32)', marginBottom: 3 }}>Per</div>
                              <div style={{ fontSize: 15, color: '#fff', fontWeight: 500 }}>{nome}</div>
                            </div>
                          )}
                          {dedica && <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)', fontStyle: 'italic', marginTop: nome ? 4 : 0 }}>"{dedica}"</div>}
                        </div>
                      )}
                    </div>

                    {/* Footer: scadenza */}
                    <div style={{ paddingTop: 9, borderTop: '1px solid rgba(184,130,10,0.28)' }}>
                      <span style={{ fontSize: 12, color: '#C8980A', fontWeight: 600 }}>Valido fino al {scadenza}</span>
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: 22, width: 642, textAlign: 'center' }}>
                  <div style={{ fontSize: 12, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#8B6F47' }}>Codice buono</div>
                  <div style={{ fontSize: 42, fontWeight: 700, letterSpacing: '0.16em', color: '#1A1208', marginTop: 4, fontFamily: "'Raleway', sans-serif" }}>{codice || '—'}</div>
                  <div style={{ fontSize: 13, color: '#4A4030', marginTop: 6 }}>Da comunicare in cassa.</div>
                </div>

                {/* Spazio note (per compilazioni manuali) */}
                <div style={{ marginTop: 24, width: 642, padding: '14px 20px', border: '1px dashed rgba(26,18,8,0.2)', borderRadius: 6 }}>
                  <div style={{ fontSize: 9, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#8B6F47', marginBottom: 12 }}>Note</div>
                  <div style={{ height: 1, background: 'rgba(26,18,8,0.12)', marginBottom: 16 }} />
                  <div style={{ height: 1, background: 'rgba(26,18,8,0.12)', marginBottom: 16 }} />
                  <div style={{ height: 1, background: 'rgba(26,18,8,0.12)' }} />
                </div>

                {/* Info sotto card */}
                <div style={{ marginTop: 28, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontSize: 13, color: '#4A4030' }}>Mostra questo voucher in cassa e comunica il codice.</div>
                  <div style={{ fontSize: 11, color: '#8B6F47' }}>Per prenotare il tuo tavolo: 039 9260568 · 346 5813309</div>
                  <div style={{ fontSize: 11, color: '#B8820A' }}>boogiebistrot.com</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  )
}
