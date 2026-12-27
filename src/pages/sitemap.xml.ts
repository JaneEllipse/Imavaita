import type { APIRoute } from 'astro';
import { getVehicules, getVente, slugMarque } from '../lib/site';
import { ROUTES, lien, langues } from '../i18n';

/** Plan du site : toutes les pages dans les deux langues, avec leurs équivalents (hreflang). */
export const GET: APIRoute = async ({ site }) => {
  const vehicules = (await getVehicules()).filter((v) => v.data.statut === 'publie');
  const marques = [...new Set([...vehicules.map((v) => v.data.marque), ...(await getVente()).filter((v) => v.data.statut === 'publie').map((v) => v.data.marque)].filter((m): m is string => !!m))];
  const paires = [
    ...Object.entries(ROUTES).filter(([r]) => r !== 'marque').map(([, r]) => ({ fr: r.fr, en: r.en })),
    ...marques.map((m) => ({ fr: lien('fr', 'marque', slugMarque(m)), en: lien('en', 'marque', slugMarque(m)) })),
    ...vehicules.map((v) => ({ fr: lien('fr', 'location', v.id), en: lien('en', 'location', v.id) })),
    ...(await getVente()).filter((v) => v.data.statut === 'publie').map((v) => ({ fr: lien('fr', 'vente', v.id), en: lien('en', 'vente', v.id) })),
  ];
  const abs = (p: string) => new URL(p, site).href;
  const urls = paires.flatMap((p) => langues.map((l) => `  <url><loc>${abs(p[l])}</loc>${langues.map((x) => `<xhtml:link rel="alternate" hreflang="${x}" href="${abs(p[x])}"/>`).join('')}</url>`));
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
};
