import type { MetadataRoute } from 'next'
import { fetchEventi } from '@/lib/agenda'
import { fetchLocalita } from '@/lib/localita'
import { fetchArticoli } from '@/lib/blog'
const BASE_URL = process.env.SITO_URL || 'https://boogiebistrot.com'

/** 3 giorni — letterale richiesto da Next */
export const revalidate = 259_200

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Pagine statiche
  const statiche: MetadataRoute.Sitemap = [
    { url: BASE_URL,                              lastModified: new Date(), changeFrequency: 'weekly',  priority: 1.0 },
    { url: `${BASE_URL}/eventi-speciali`,         lastModified: new Date(), changeFrequency: 'weekly',  priority: 0.9 },
    { url: `${BASE_URL}/blog`,                    lastModified: new Date(), changeFrequency: 'weekly',  priority: 0.8 },
    { url: `${BASE_URL}/eventi-aziendali`,        lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
    { url: `${BASE_URL}/cene-aziendali-natale`,   lastModified: new Date(), changeFrequency: 'yearly',  priority: 0.85 },
    { url: `${BASE_URL}/comunioni-e-cresime`,    lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
    { url: `${BASE_URL}/menu/pizza`,              lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
    { url: `${BASE_URL}/menu/specialita`,         lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
    { url: `${BASE_URL}/menu/vini`,               lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
    { url: `${BASE_URL}/menu/birre`,              lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
    { url: `${BASE_URL}/menu/cocktails`,          lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
    { url: `${BASE_URL}/galleria`,                lastModified: new Date(), changeFrequency: 'monthly', priority: 0.6 },
    { url: `${BASE_URL}/prenota`,                 lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
    { url: `${BASE_URL}/contattaci`,              lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
    { url: `${BASE_URL}/faq`,                     lastModified: new Date(), changeFrequency: 'monthly', priority: 0.6 },
    { url: `${BASE_URL}/fidelity`,                lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
    { url: `${BASE_URL}/buono-regalo`,            lastModified: new Date(), changeFrequency: 'monthly', priority: 0.6 },
  ]

  // Pagine eventi con slug
  let eventiEntries: MetadataRoute.Sitemap = []
  try {
    const eventi = await fetchEventi()
    eventiEntries = eventi
      .filter(e => e.slug && e.stato === 'attivo')
      .map(e => ({
        url:             `${BASE_URL}/eventi-speciali/${e.slug}`,
        lastModified:    new Date(),
        changeFrequency: 'weekly' as const,
        priority:        0.8,
      }))
  } catch {}

  // Pagine eventi aziendali per città
  let eventiAziendaliEntries: MetadataRoute.Sitemap = []
  try {
    const localita = await fetchLocalita()
    eventiAziendaliEntries = localita.map(l => ({
      url:             `${BASE_URL}/eventi-aziendali/${l.slug}`,
      lastModified:    new Date(),
      changeFrequency: 'monthly' as const,
      priority:        0.7,
    }))
  } catch {}

  // Pagine local SEO
  const localitaEntries: MetadataRoute.Sitemap = []
  try {
    const localita = await fetchLocalita()
    for (const l of localita) {
      // Pagina città
      localitaEntries.push({
        url:             `${BASE_URL}/vicino-a/${l.slug}`,
        lastModified:    new Date(),
        changeFrequency: 'monthly' as const,
        priority:        0.7,
      })
      // Pagine servizio per città
      for (const s of l.serviziAttivi) {
        localitaEntries.push({
          url:             `${BASE_URL}/vicino-a/${l.slug}/${s}`,
          lastModified:    new Date(),
          changeFrequency: 'monthly' as const,
          priority:        0.6,
        })
      }
    }
  } catch {}

  // Articoli blog pubblicati
  let blogEntries: MetadataRoute.Sitemap = []
  try {
    const articoli = await fetchArticoli()
    blogEntries = articoli
      .filter(a => a.slug)
      .map(a => ({
        url:             `${BASE_URL}/blog/${a.slug}`,
        lastModified:    a.dataPubblicazione ? new Date(a.dataPubblicazione) : new Date(),
        changeFrequency: 'monthly' as const,
        priority:        0.7,
      }))
  } catch {}

  return [...statiche, ...eventiEntries, ...eventiAziendaliEntries, ...localitaEntries, ...blogEntries]
}
