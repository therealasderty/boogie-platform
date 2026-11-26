import { useState, useRef } from 'react'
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
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState(null)

  const a4Ref = useRef(null)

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

  async function handleDownload() {
    if (!importo) return setMsg({ type: 'err', text: 'Inserisci un importo prima di scaricare.' })
    setLoading(true)
    setMsg(null)
    try {
      await document.fonts.ready
      const png = await toPng(a4Ref.current, { pixelRatio: 2 })
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true })
      pdf.addImage(png, 'PNG', 0, 0, 210, 297)

      // Link cliccabili sopra l'immagine
      const contentH = 551
      const topPx = (1123 - contentH) / 2
      const s = 297 / 1123
      const phoneY = (topPx + 75 + 36 + 344 + 32 + 18 + 8) * s
      const webY = phoneY + 23 * s
      pdf.link(55, phoneY - 1, 48, 7, { url: 'tel:+390399260568' })
      pdf.link(108, phoneY - 1, 48, 7, { url: 'tel:+393465813309' })
      pdf.link(70, webY - 1, 70, 7, { url: 'https://boogiebistrot.com' })
      const filename = nome
        ? `buono-regalo-${nome.toLowerCase().replace(/\s+/g, '-')}.pdf`
        : 'buono-regalo-boogie.pdf'
      pdf.save(filename)
    } catch (err) {
      console.error(err)
      setMsg({ type: 'err', text: 'Errore nella generazione del PDF.' })
    } finally {
      setLoading(false)
    }
  }

  async function handleInvia() {
    if (!email) return setMsg({ type: 'err', text: "Inserisci l'indirizzo email del destinatario." })
    if (!importo) return setMsg({ type: 'err', text: "Inserisci l'importo del buono." })
    setLoading(true)
    setMsg(null)
    try {
      const res = await authFetch(`${API_BASE}/invia-buono-regalo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emailDestinatario: email,
          nomeDestinatario: nome || null,
          importo,
          tipo,
          incluso: incluso || null,
          nota: dedica || null,
        }),
      })
      if (!res.ok) throw new Error()
      setMsg({ type: 'ok', text: `Buono inviato a ${email} ✓` })
    } catch {
      setMsg({ type: 'err', text: "Errore nell'invio. Riprova." })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.panel}>
      <div className={styles.panelHeader}>
        <div className={styles.panelTitle}>
          <IconGift />
          Buoni Regalo
        </div>
      </div>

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
              <label>Importo (€)</label>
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
              <label>Email destinatario</label>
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

          {msg && (
            <div className={`${styles.msg} ${msg.type === 'ok' ? styles.ok : styles.err}`}>
              {msg.text}
            </div>
          )}

          <div className={styles.actions}>
            <button className="btn-secondary btn-sm" onClick={handleDownload} disabled={loading}>
              Scarica PDF
            </button>
            <button className="btn-accent btn-sm" onClick={handleInvia} disabled={loading}>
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

                {/* Card 642×344 */}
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

                  {/* Contenuto */}
                  <div style={{ position: 'relative', zIndex: 1, flex: 1, display: 'flex', padding: '32px 42px', gap: 32, overflow: 'hidden' }}>
                    {/* Colonna valore */}
                    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', borderRight: '1px solid rgba(184,130,10,0.25)', paddingRight: 32, minWidth: 154, flexShrink: 0 }}>
                      <img src="/Logo-Gold.svg" style={{ height: 46, display: 'block' }} alt="Boogie Bistrot" />
                      <div>
                        <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', lineHeight: 1.5, marginBottom: 7 }}>
                          Questa gift card<br />ha un valore di
                        </div>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
                          <span style={{ fontSize: 55, fontWeight: 700, color: '#B8820A', lineHeight: 1 }}>{importo || '—'}</span>
                          {importo && <span style={{ fontSize: 25, fontWeight: 600, color: '#B8820A', lineHeight: 1 }}>€</span>}
                        </div>
                      </div>
                    </div>

                    {/* Colonna info */}
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', overflow: 'hidden' }}>
                      <div>
                        <div style={{ fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.32)', marginBottom: 9 }}>Cosa comprende</div>
                        <div style={{ fontSize: 25, fontWeight: 600, color: '#fff', marginBottom: 8, lineHeight: 1.2 }}>{titolo}</div>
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
                      <div style={{ paddingTop: 9, borderTop: '1px solid rgba(184,130,10,0.28)' }}>
                        <span style={{ fontSize: 12, color: '#C8980A', fontWeight: 600 }}>Valido fino al {scadenza}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Info sotto card */}
                <div style={{ marginTop: 32, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontSize: 13, color: '#4A4030' }}>Mostra questo voucher in cassa al momento del conto.</div>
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
