/** Data di calendario locale (YYYY-MM-DD).
 *  toISOString() sposta la mezzanotte italiana sul giorno precedente in UTC. */
export function dataLocale(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function isApertura(c) {
  const t = String(c.tipoApertura || '')
  return t === 'Apertura' || t === 'Apertura straordinaria'
}

function isRicorrente(c) {
  return c.tipo === 'Ricorrente' || c.tipo === 'Giorno della settimana'
}

function matchRegola(c, dateStr, dayOfWeek) {
  if (isRicorrente(c) && c.giorno != null && Number(c.giorno) === dayOfWeek) return true
  if ((c.tipo === 'Data specifica' || (!c.tipo && c.dataInizio)) && c.dataInizio) {
    let fine = c.dataFine || c.dataInizio
    if (fine < c.dataInizio) fine = c.dataInizio
    return dateStr >= c.dataInizio && dateStr <= fine
  }
  return false
}

/**
 * Stato di un giorno rispetto a orari ordinari, chiusure e aperture straordinarie.
 * Stesse priorità di disponibilita: l'apertura straordinaria vince su tutto.
 * @returns {{ tipo: null | 'ordinaria' | 'straordinaria', tuttoIlGiorno?: boolean, fasce?: string[] }}
 */
export function getStatoGiorno(dateStr, orari, chiusure) {
  const dayOfWeek = new Date(`${dateStr}T12:00:00`).getDay()
  const regole = Array.isArray(chiusure) ? chiusure : []

  if (regole.some(c => isApertura(c) && matchRegola(c, dateStr, dayOfWeek))) {
    return { tipo: null }
  }

  const attive = regole.filter(c => !isApertura(c) && matchRegola(c, dateStr, dayOfWeek))
  if (attive.length > 0) {
    const fullDay = attive.some(c => !c.fasce || c.fasce.length === 0)
    if (fullDay) return { tipo: 'straordinaria', tuttoIlGiorno: true }
    const fasce = [...new Set(attive.flatMap(c => c.fasce))]
    return { tipo: 'straordinaria', tuttoIlGiorno: false, fasce }
  }

  const listaOrari = Array.isArray(orari) ? orari : []
  if (listaOrari.length > 0 && !listaOrari.some(o => Number(o.giorno) === dayOfWeek && o.attivo)) {
    return { tipo: 'ordinaria' }
  }
  return { tipo: null }
}
