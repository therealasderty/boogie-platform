type Campi = Record<string, unknown> & { Data: string; Ora: string; Persone: number }
type Esito = { id: string } | { errore: 'slot_pieno' }

const CAPACITA = 10

export async function salvaPrenotazione(
  campi: Campi,
  tabella: string,
  token: string,
): Promise<Esito> {
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }

  // Controlla capienza slot (paginato)
  const url = new URL(tabella)
  url.searchParams.set('filterByFormula', `AND(DATETIME_FORMAT({Data},'YYYY-MM-DD')="${campi.Data}",{Ora}="${campi.Ora}",{Stato}!="Cancellata")`)
  url.searchParams.set('fields[]', 'Persone')
  let occupati = 0
  let offset: string | undefined
  do {
    if (offset) url.searchParams.set('offset', offset)
    const res = await fetch(url, { headers, cache: 'no-store', signal: AbortSignal.timeout(6000) })
    if (!res.ok) throw new Error(`Lettura capienza: HTTP ${res.status}`)
    const pagina = await res.json()
    for (const record of pagina.records) {
      occupati += Number(record.fields.Persone) || 0
    }
    offset = pagina.offset
  } while (offset)
  if (occupati + campi.Persone > CAPACITA) return { errore: 'slot_pieno' }

  // Salva prenotazione
  const res = await fetch(tabella, {
    method: 'POST', headers, body: JSON.stringify({ fields: campi }), signal: AbortSignal.timeout(8000),
  })
  if (!res.ok) throw new Error(`Salvataggio prenotazione: HTTP ${res.status}`)
  const { id } = await res.json()
  if (!id) throw new Error('ID prenotazione mancante')
  return { id }
}
