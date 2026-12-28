import { getCollection, type CollectionEntry } from 'astro:content';
import { getImage } from 'astro:assets';
import siteBrut from '../data/site.json';
import faqBrut from '../data/faq.json';
import logo from '../assets/logo-imavaita.png';
import photoAgence from '../assets/accueil/banniere-vente.jpg';
import { type Lang, t, lien, trad } from '../i18n';

/**
 * Données éditées dans l'admin. L'admin n'écrit pas les champs facultatifs laissés vides :
 * ils reçoivent ici une valeur vide, pour que le site se construise quoi qu'il arrive (règle 10 : vide = masqué).
 */
type Bloc = { titre: string; texte: string; titre_en?: string; texte_en?: string };
type Site = {
  nom: string; raison_sociale: string; slogan: string; slogan_en: string; accroche: string; accroche_en: string;
  whatsapp: string; telephone: string; telephone_2: string; email: string; facebook: string;
  adresse: string; ville: string; zones: string; zones_en: string; horaires: string; horaires_en: string;
  catalogue_pdf: string; catalogue_pdf_2026: string; google_maps_url: string; google_verification: string;
  google_place_id: string; gps: string;
  avantages: Bloc[]; services: Bloc[]; temoignages: { auteur: string; texte: string }[];
};
const champsVides: Site = {
  nom: '', raison_sociale: '', slogan: '', slogan_en: '', accroche: '', accroche_en: '',
  whatsapp: '', telephone: '', telephone_2: '', email: '', facebook: '',
  adresse: '', ville: '', zones: '', zones_en: '', horaires: '', horaires_en: '',
  catalogue_pdf: '', catalogue_pdf_2026: '', google_maps_url: '', google_verification: '',
  google_place_id: '', gps: '', avantages: [], services: [], temoignages: [],
};
export const site: Site = { ...champsVides, ...(siteBrut as Partial<Site>) };

export type QuestionFaq = { question: string; reponse: string; question_en?: string; reponse_en?: string };
export const faq: { questions: QuestionFaq[] } = { questions: [], ...(faqBrut as { questions?: QuestionFaq[] }) };

/** Catalogues PDF : celui du moment (2026-2027, sinon le seul renseigné) en téléchargement direct, l'ancien en petit lien. */
export const catalogueActuel: string = site.catalogue_pdf_2026 || site.catalogue_pdf || '';
export const catalogueAncien: string = site.catalogue_pdf_2026 ? site.catalogue_pdf || '' : '';
export type Vehicule = CollectionEntry<'vehicules'>;
export type VehiculeVente = CollectionEntry<'vente'>;

const visible = (statut: string) => statut === 'publie' || (import.meta.env.DEV && statut === 'brouillon');

/** Catalogue de vente : « publié » en production, + « brouillon » en développement. */
export async function getVente(): Promise<VehiculeVente[]> {
  const all = await getCollection('vente', ({ data }) => visible(data.statut));
  return all.sort((a, b) => a.data.ordre - b.data.ordre || a.data.nom.localeCompare(b.data.nom, 'fr'));
}

/** Marques du catalogue de vente, dans l'ordre d'apparition. */
/** Identifiant d'URL d'une marque : « Kia » → « kia ». */
export const slugMarque = (m: string) => m.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Marques mises en avant sur l'accueil (grandes marques internationales), affichées en premier. */
export const MARQUES_PHARES = ['Toyota', 'Kia', 'Hyundai', 'Ford'];

export const marquesVente = (liste: VehiculeVente[]) => [...new Set(liste.map((v) => v.data.marque))];

/** Nom affiché d'un véhicule en vente : « Toyota RAV4 2025 ». */
export const nomVente = (v: VehiculeVente) => [v.data.nom, v.data.annee].filter(Boolean).join(' ');

/** Véhicules visibles : « publié » en production, + « brouillon » en développement. */
export async function getVehicules(): Promise<Vehicule[]> {
  const all = await getCollection('vehicules', ({ data }) => visible(data.statut));
  return all.sort((a, b) => a.data.ordre - b.data.ordre || a.data.nom.localeCompare(b.data.nom, 'fr'));
}

const fcfa = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
const fcfaEn = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });
export const formatPrix = (n: number, lang: Lang = 'fr') => `${(lang === 'en' ? fcfaEn : fcfa).format(n).replace(/ | /g, ' ')} FCFA`;

/** Lien WhatsApp avec message prérempli (fonctionne sans JavaScript). */
export const numeroWa = site.whatsapp.replace(/\D/g, '');
export function waLink(message?: string): string {
  // Sans numéro configuré, wa.me laisse le visiteur choisir le destinataire : renseigner le numéro dans l'admin.
  const base = `https://wa.me/${numeroWa}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/** Messages WhatsApp préremplis, dans la langue de la page. */
export const messages = (lang: Lang) => {
  const w = t(lang).wa;
  return {
    general: w.general(site.nom),
    achat: w.achat(site.nom),
    prixVente: (modele: string) => w.prixVente(site.nom, modele),
    catalogue: w.catalogue(site.nom),
    location: w.location(site.nom),
    vehicule: (v: string) => w.vehiculeLocation(site.nom, v),
    longueDuree: w.longueDuree(site.nom),
    transfert: w.transfert(site.nom),
    besoin: w.besoin(site.nom),
  };
};

/** Coordonnées traduites (champs *_en de site.json, sinon le français). */
export const infos = (lang: Lang) => ({
  slogan: trad(lang, site.slogan, site.slogan_en),
  accroche: trad(lang, site.accroche, site.accroche_en),
  horaires: trad(lang, site.horaires, site.horaires_en),
  zones: trad(lang, site.zones, site.zones_en),
});

/**
 * Emplacement de l'agence sur Google Maps : coordonnées GPS en priorité (point exact),
 * sinon l'adresse saisie dans l'admin. Rien n'est affiché si les deux sont vides.
 */
const lieu = site.gps.trim() || (site.adresse.trim() ? `${site.adresse.trim()}, ${site.ville}, Togo` : '');
const q = encodeURIComponent(lieu);
export const carte = {
  /** Carte intégrée (sans clé d'API) */
  embed: lieu ? `https://maps.google.com/maps?q=${q}&z=16&hl=fr&output=embed` : '',
  itineraire: lieu ? `https://www.google.com/maps/dir/?api=1&destination=${q}${site.google_place_id ? `&destination_place_id=${site.google_place_id}` : ''}` : site.google_maps_url,
  lien: site.google_maps_url || (lieu ? `https://www.google.com/maps/search/?api=1&query=${q}` : ''),
};
/** Adresse lisible : « rue…, Lomé, Togo » (la ville seule si l'adresse n'est pas encore saisie). */
export const adresseComplete = [site.adresse.trim(), site.ville, 'Togo'].filter(Boolean).join(', ');

/** Données structurées de l'agence (schema.org AutoRental), réutilisées par les pages. */
export async function entreprise(base: URL | undefined, lang: Lang = 'fr') {
  const url = new URL('/', base).href;
  const logoUrl = new URL((await getImage({ src: logo, format: 'png' })).src, base).href;
  const imageUrl = new URL((await getImage({ src: photoAgence, format: 'jpg' })).src, base).href;
  const [lat, lng] = site.gps.split(',').map((n) => Number(n.trim()));
  // Marques vendues ou louées : aide Google à associer l'agence aux recherches « Changan Lomé », « Kia Lomé »…
  const marques = [...new Set([...(await getVehicules()), ...(await getVente())].map((v) => v.data.marque).filter((m): m is string => !!m))];
  return {
    '@context': 'https://schema.org',
    '@type': ['AutoDealer', 'AutoRental'],
    '@id': `${url}#agence`,
    name: site.nom,
    legalName: site.raison_sociale,
    url,
    description: `${infos(lang).slogan}. ${infos(lang).accroche}`,
    logo: logoUrl,
    image: imageUrl,
    ...(site.whatsapp || site.telephone ? { telephone: site.telephone || `+${site.whatsapp}` } : {}),
    ...(site.email ? { email: site.email } : {}),
    address: { '@type': 'PostalAddress', ...(site.adresse ? { streetAddress: site.adresse } : {}), addressLocality: site.ville, addressCountry: 'TG' },
    ...(Number.isFinite(lat) && Number.isFinite(lng) && site.gps ? { geo: { '@type': 'GeoCoordinates', latitude: lat, longitude: lng } } : {}),
    ...(carte.lien ? { hasMap: carte.lien } : {}),
    ...(marques.length ? { brand: marques.map((name) => ({ '@type': 'Brand', name })) } : {}),
    areaServed: [{ '@type': 'City', name: site.ville }, { '@type': 'Country', name: 'Togo' }, { '@type': 'Continent', name: lang === 'en' ? 'Africa' : 'Afrique' }],
    ...(site.facebook ? { sameAs: [site.facebook] } : {}),
    currenciesAccepted: 'XOF',
  };
}

/** Fil d'Ariane schema.org. */
export const filAriane = (base: URL | undefined, etapes: { nom: string; chemin: string }[], lang: Lang = 'fr') => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [{ nom: t(lang).accueil, chemin: lien(lang, 'accueil') }, ...etapes].map((e, i) => ({ '@type': 'ListItem', position: i + 1, name: e.nom, item: new URL(e.chemin, base).href })),
});
