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

function buildEmailHtml({ nomeDestinatario, conAllegato }) {
  const nomeDisplay = escHtml(nomeDestinatario || '')
  const allegato = conAllegato
    ? 'Il buono è in allegato, in PDF. Puoi stamparlo oppure mostrarlo in cassa dal telefono.'
    : 'Presentalo in cassa la sera che vieni a cena.'

  return `<!DOCTYPE html>
<html lang="it">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#F5F0E8;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;">
  <tr><td align="center">
    <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-top:3px solid #B8820A;">
      <tr><td style="padding:32px 36px 8px;">
        ${nomeDisplay ? `<p style="font-size:16px;color:#1A1208;margin:0 0 16px;font-family:Arial;">Ciao ${nomeDisplay},</p>` : ''}
        <p style="font-size:15px;color:#1A1208;line-height:1.7;margin:0 0 14px;font-family:Arial;">
          grazie per aver acquistato un buono regalo di Boogie Bistrot.
        </p>
        <p style="font-size:15px;color:#1A1208;line-height:1.7;margin:0 0 18px;font-family:Arial;">
          ${allegato}
        </p>
        <p style="font-size:14px;color:#4A4030;line-height:1.6;margin:0;font-family:Arial;">
          Per prenotare un tavolo:
          <a href="tel:3465813309" style="color:#B8820A;text-decoration:none;">346 5813309</a>
          oppure
          <a href="https://boogiebistrot.com/prenota" style="color:#B8820A;text-decoration:none;">boogiebistrot.com/prenota</a>
        </p>
      </td></tr>
      <tr><td style="padding:18px 36px 24px;">
        <p style="font-size:12px;color:#8B6F47;line-height:1.6;margin:0;font-family:Arial;">
          Boogie Bistrot<br>
          Via Europa 2, 23886 Colle Brianza (LC)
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
  const EMAIL_FROM = process.env.EMAIL_FROM || process.env.BREVO_SENDER_EMAIL

  let data
  try {
    data = JSON.parse(event.body)
  } catch {
    return { statusCode: 400, headers, body: 'Invalid JSON' }
  }

  const { emailDestinatario, nomeDestinatario, filename, pdfBase64 } = data

  if (!emailDestinatario) {
    return { statusCode: 400, headers, body: 'Email destinatario obbligatoria' }
  }
  if (!BREVO_API_KEY || !EMAIL_FROM) {
    return { statusCode: 500, headers, body: 'Email non configurata' }
  }

  let attachment = null
  if (pdfBase64) {
    const b64 = String(pdfBase64).replace(/^data:application\/pdf;base64,/i, '').replace(/\s/g, '')
    if (!b64.startsWith('JVBERi') || b64.length > 4_500_000 || !/^[A-Za-z0-9+/=]+$/.test(b64)) {
      return { statusCode: 400, headers, body: 'PDF non valido' }
    }
    const safeName = String(filename || 'buono-regalo-boogie.pdf').replace(/[^a-zA-Z0-9._-]/g, '') || 'buono-regalo-boogie.pdf'
    attachment = [{ content: b64, name: safeName.toLowerCase().endsWith('.pdf') ? safeName : `${safeName}.pdf` }]
  }

  const html = buildEmailHtml({ nomeDestinatario, conAllegato: Boolean(attachment) })

  try {
    const payload = {
      sender: { name: 'Boogie Bistrot', email: EMAIL_FROM },
      to: [{ email: emailDestinatario, name: nomeDestinatario || emailDestinatario }],
      subject: 'Il tuo buono regalo Boogie Bistrot',
      htmlContent: html,
    }
    if (attachment) payload.attachment = attachment

    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': BREVO_API_KEY,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(payload),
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
