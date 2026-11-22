import assert from 'node:assert/strict'
import test from 'node:test'
import { salvaPrenotazione } from '../website/lib/salva-prenotazione.ts'

const campi = { Data: '2026-12-31', Ora: '20:00', Persone: 2 }
const url = 'https://example.invalid/Prenotazioni'

test('rifiuta se lo slot è pieno', async t => {
  const records = [{ fields: { Persone: 9 } }]
  t.mock.method(globalThis, 'fetch', async () => Response.json({ records }))
  const esito = await salvaPrenotazione(campi, url, 'test')
  assert.deepEqual(esito, { errore: 'slot_pieno' })
})

test('salva se c\'è capienza', async t => {
  const records = [{ fields: { Persone: 3 } }]
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    if (options?.method === 'POST') return Response.json({ id: 'rec-test' })
    return Response.json({ records })
  })
  const esito = await salvaPrenotazione(campi, url, 'test')
  assert.deepEqual(esito, { id: 'rec-test' })
})

test('propaga errore Airtable durante lettura capienza', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 503 }))
  await assert.rejects(salvaPrenotazione(campi, url, 'test'), /HTTP 503/)
})
