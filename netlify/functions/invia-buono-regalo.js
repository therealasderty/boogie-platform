// netlify/functions/invia-buono-regalo.js
// Genera e invia per email un buono regalo Boogie Bistrot.
// Protetto da JWT (dashboard only).

const { verifyToken } = require('./verifyToken')

function escHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
}

function titoloPerTipo(tipo) {
  const map = { cena: 'Cena alla carta', pizza: 'Serata pizza', personalizzato: 'Formula personalizzata' }
  return map[tipo] || tipo
}

function buildEmailHtml({ importo, tipo, incluso, nomeDestinatario, nota }) {
  const titolo = titoloPerTipo(tipo)
  const nomeDisplay = escHtml(nomeDestinatario || '')
  const inclusoDi = incluso ? escHtml(incluso) : null

  return `<!DOCTYPE html>
<html lang="it">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#F5F0E8;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;">
  <tr><td align="center">

    <!-- Voucher card -->
    <table width="560" cellpadding="0" cellspacing="0" style="background:#1A1208;border-radius:10px;overflow:hidden;margin-bottom:0;">
      <!-- Gold top border -->
      <tr><td style="height:4px;background:#B8820A;padding:0;font-size:0;line-height:0;">&nbsp;</td></tr>
      <!-- Main content -->
      <tr><td style="padding:30px 36px 20px;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <!-- Amount column -->
            <td width="130" valign="middle" style="border-right:1px solid rgba(184,130,10,0.25);padding-right:24px;padding-bottom:8px;">
              <div style="font-size:9px;letter-spacing:0.14em;text-transform:uppercase;color:#B8820A;margin-bottom:10px;font-family:Arial;">BUONO REGALO</div>
              <div style="font-size:46px;font-weight:700;color:#B8820A;line-height:1;font-family:Arial;">${escHtml(String(importo))}&nbsp;€</div>
              <div style="font-size:9px;color:rgba(255,255,255,0.35);margin-top:8px;font-family:Arial;">a persona</div>
            </td>
            <!-- Info column -->
            <td valign="top" style="padding-left:24px;padding-bottom:8px;">
              <div style="font-size:9px;letter-spacing:0.1em;text-transform:uppercase;color:rgba(255,255,255,0.35);margin-bottom:5px;font-family:Arial;">Boogie Bistrot</div>
              <div style="font-size:17px;font-weight:600;color:#ffffff;margin-bottom:10px;line-height:1.25;font-family:Arial;">${escHtml(titolo)}</div>
              ${inclusoDi ? `<div style="font-size:12px;color:rgba(255,255,255,0.6);line-height:1.65;font-family:Arial;">${inclusoDi}</div>` : ''}
              ${nomeDisplay ? `
              <div style="margin-top:16px;">
                <div style="font-size:9px;letter-spacing:0.1em;text-transform:uppercase;color:rgba(255,255,255,0.35);margin-bottom:3px;font-family:Arial;">Per</div>
                <div style="font-size:14px;color:#fff;font-weight:500;font-family:Arial;">${nomeDisplay}</div>
              </div>` : ''}
              ${nota ? `<div style="font-size:11px;color:rgba(255,255,255,0.45);font-style:italic;margin-top:10px;font-family:Arial;">"${escHtml(nota)}"</div>` : ''}
            </td>
          </tr>
        </table>
      </td></tr>
      <!-- Bottom bar -->
      <tr><td style="border-top:1px solid rgba(184,130,10,0.18);padding:9px 36px;background:rgba(0,0,0,0.25);">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="font-size:9px;color:rgba(255,255,255,0.28);letter-spacing:0.08em;font-family:Arial;">BOOGIE BISTROT · Via Europa 2, Colle Brianza (LC)</td>
            <td align="right" style="font-size:9px;color:#B8820A;letter-spacing:0.07em;font-family:Arial;">Valido 12 mesi dall'acquisto</td>
          </tr>
        </table>
      </td></tr>
    </table>

    <!-- Message card -->
    <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-top:3px solid #B8820A;margin-top:0px;">
      <tr><td style="padding:28px 36px 20px;">
        ${nomeDisplay ? `<p style="font-size:16px;color:#1A1208;margin:0 0 12px;font-family:Arial;">Ciao <strong>${nomeDisplay}</strong>,</p>` : ''}
        <p style="font-size:14px;color:#4A4030;line-height:1.75;margin:0 0 20px;font-family:Arial;">
          Il tuo buono regalo per <strong>Boogie Bistrot</strong> è pronto.
          Presentalo in cassa la sera che vuoi venire a cena — è tutto incluso.
        </p>
        <p style="font-size:13px;color:#8B6F47;line-height:1.6;margin:0;font-family:Arial;">
          Per prenotare il tuo tavolo:
          <a href="tel:3465813309" style="color:#B8820A;text-decoration:none;">346 5813309</a>
          &nbsp;·&nbsp;
          <a href="https://boogiebistrot.com/prenota" style="color:#B8820A;text-decoration:none;">boogiebistrot.com/prenota</a>
        </p>
      </td></tr>
      <tr><td style="padding:12px 36px 20px;border-top:1px solid #E5DDD0;">
        <p style="font-size:11px;color:#B0A898;margin:0;font-family:Arial;">
          Boogie Bistrot · Via Europa 2, 23886 Colle Brianza (LC) · <a href="https://boogiebistrot.com" style="color:#B0A898;">boogiebistrot.com</a>
        </p>
      </td></tr>
    </table>

  </td></tr>
</table>
</body>
</html>`
}

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  }

  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' }
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers, body: 'Method Not Allowed' }
  if (!verifyToken(event)) return { statusCode: 401, headers, body: 'Non autorizzato' }

  const BREVO_API_KEY = process.env.BREVO_API_KEY
  const EMAIL_FROM = process.env.EMAIL_FROM

  let data
  try {
    data = JSON.parse(event.body)
  } catch {
    return { statusCode: 400, headers, body: 'Invalid JSON' }
  }

  const { emailDestinatario, nomeDestinatario, importo, tipo, incluso, nota } = data

  if (!emailDestinatario || !importo) {
    return { statusCode: 400, headers, body: 'Email e importo obbligatori' }
  }

  const titolo = titoloPerTipo(tipo)
  const html = buildEmailHtml({ importo, tipo, incluso, nomeDestinatario, nota })

  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': BREVO_API_KEY,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: 'Boogie Bistrot', email: EMAIL_FROM },
        to: [{ email: emailDestinatario, name: nomeDestinatario || emailDestinatario }],
        subject: `Il tuo buono regalo Boogie Bistrot — ${titolo} · ${importo} €`,
        htmlContent: html,
      }),
    })

    if (!res.ok) {
      const body = await res.text()
      console.error('Brevo error:', res.status, body)
      return { statusCode: 500, headers, body: 'Errore invio email' }
    }
  } catch (err) {
    console.error('Error:', err)
    return { statusCode: 500, headers, body: 'Errore invio email' }
  }

  return { statusCode: 200, headers, body: JSON.stringify({ success: true }) }
}
