// netlify/functions/gestisci-buoni-regalo.js
// CRUD tabella BuoniRegalo su Airtable.
// GET  → lista buoni (desc per data emissione)
// POST → crea buono con codice progressivo C-001/E-001
// PATCH → aggiorna Stato (es. Utilizzato)

const { verifyToken } = require('./verifyToken')

const BASE_ID = process.env.AIRTABLE_BASE_ID
const TABLE = 'BuoniRegalo'

function airtableHeaders() {
  return {
    Authorization: `Bearer ${process.env.AIRTABLE_TOKEN}`,
    'Content-Type': 'application/json',
  }
}

async function getNextCodice(tipoEmissione) {
  const prefix = tipoEmissione === 'Cartaceo' ? 'C' : 'E'
  const formula = encodeURIComponent(`{TipoEmissione}="${tipoEmissione}"`)
  const url = `https://api.airtable.com/v0/${BASE_ID}/${TABLE}?filterByFormula=${formula}&fields[]=Codice`
  try {
    const res = await fetch(url, { headers: airtableHeaders() })
    if (!res.ok) return `${prefix}-001`
    const data = await res.json()
    const count = (data.records || []).length + 1
    return `${prefix}-${String(count).padStart(3, '0')}`
  } catch {
    return `${prefix}-001`
  }
}

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
  }

  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' }
  if (!verifyToken(event)) return { statusCode: 401, headers, body: 'Non autorizzato' }

  const method = event.httpMethod

  // ── GET: lista buoni ──────────────────────────────────────────────────────
  if (method === 'GET') {
    const sort = encodeURIComponent(JSON.stringify([{ field: 'DataEmissione', direction: 'desc' }]))
    const url = `https://api.airtable.com/v0/${BASE_ID}/${TABLE}?sort%5B0%5D%5Bfield%5D=DataEmissione&sort%5B0%5D%5Bdirection%5D=desc&maxRecords=200`
    const res = await fetch(url, { headers: airtableHeaders() })
    const data = await res.json()
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(data.records || []),
    }
  }

  // ── POST: crea nuovo buono ────────────────────────────────────────────────
  if (method === 'POST') {
    let body
    try { body = JSON.parse(event.body) } catch {
      return { statusCode: 400, headers, body: 'Invalid JSON' }
    }

    const { tipoEmissione, tipoContenuto, incluso, importo, nomeDestinatario, emailDestinatario, note } = body
    if (!tipoEmissione) return { statusCode: 400, headers, body: 'tipoEmissione obbligatorio' }

    const codice = await getNextCodice(tipoEmissione)

    const oggi = new Date()
    const scadenza = new Date(oggi)
    scadenza.setFullYear(scadenza.getFullYear() + 1)

    const fields = {
      Codice: codice,
      TipoEmissione: tipoEmissione,
      TipoContenuto: tipoContenuto || '',
      Incluso: incluso || '',
      NomeDestinatario: nomeDestinatario || '',
      EmailDestinatario: emailDestinatario || '',
      DataEmissione: oggi.toISOString(),
      DataScadenza: scadenza.toISOString().split('T')[0],
      Stato: 'Emesso',
      Note: note || '',
    }
    if (importo) fields.Importo = Number(importo)

    const res = await fetch(`https://api.airtable.com/v0/${BASE_ID}/${TABLE}`, {
      method: 'POST',
      headers: airtableHeaders(),
      body: JSON.stringify({ fields }),
    })
    const data = await res.json()
    if (!res.ok) {
      console.error('Airtable error:', JSON.stringify(data))
      return { statusCode: 500, headers, body: JSON.stringify(data) }
    }

    return { statusCode: 200, headers, body: JSON.stringify({ codice, id: data.id }) }
  }

  // ── PATCH: aggiorna stato ─────────────────────────────────────────────────
  if (method === 'PATCH') {
    let body
    try { body = JSON.parse(event.body) } catch {
      return { statusCode: 400, headers, body: 'Invalid JSON' }
    }
    const { id, stato } = body
    if (!id || !stato) return { statusCode: 400, headers, body: 'id e stato obbligatori' }

    const res = await fetch(`https://api.airtable.com/v0/${BASE_ID}/${TABLE}/${id}`, {
      method: 'PATCH',
      headers: airtableHeaders(),
      body: JSON.stringify({ fields: { Stato: stato } }),
    })
    const data = await res.json()
    if (!res.ok) return { statusCode: 500, headers, body: JSON.stringify(data) }
    return { statusCode: 200, headers, body: JSON.stringify(data) }
  }

  return { statusCode: 405, headers, body: 'Method Not Allowed' }
}
