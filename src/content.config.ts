import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/**
 * Champ facultatif tolérant : une valeur vide écrite par l'admin (null ou '') compte comme absente,
 * pour qu'un enregistrement ne puisse pas bloquer la construction du site.
 */
const facultatif = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((v) => (v === null || v === '' ? undefined : v), schema.optional());

/**
 * Fiche véhicule. Les champs correspondent au brief (§5) et au formulaire
 * « Véhicules » de l'admin (public/admin/config.yml) : garder les deux alignés.
 */
const vehicules = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/vehicules' }),
  schema: ({ image }) =>
    z.object({
      nom: z.string(),
      marque: facultatif(z.string()),
      modele: facultatif(z.string()),
      categorie: z.enum(['SUV / 4x4', 'Berline', 'Citadine', 'Pick-up', 'Minibus', 'Utilitaire', 'Autre']),
      places: facultatif(z.number().int().positive()),
      transmission: facultatif(z.enum(['Manuelle', 'Automatique'])),
      carburant: facultatif(z.enum(['Essence', 'Diesel', 'Hybride', 'Électrique'])),
      couverture: facultatif(image()),
      galerie: z.array(image()).max(4).default([]),
      // Tarifs en FCFA. Vide = « Sur devis ». N'afficher que des prix validés par IMAVAITA.
      prix_jour: facultatif(z.number().positive()),
      prix_semaine: facultatif(z.number().positive()),
      prix_mois: facultatif(z.number().positive()),
      options: z.array(z.string()).default([]),
      statut: z.enum(['brouillon', 'publie', 'masque']).default('brouillon'),
      nouveau: z.boolean().default(false),
      a_la_une: z.boolean().default(false),
      ordre: z.number().int().default(100),
      resume: facultatif(z.string().max(160)),
      // Version anglaise (pages /en/). Vide = le texte français est repris.
      resume_en: facultatif(z.string().max(160)),
      description_en: facultatif(z.string()),
    }),
});

/**
 * Véhicule du catalogue de vente (catalogues client 2024-2025 et 2026-2027). Chaque modèle a sa page
 * (/vente/<id>/) avec la demande de prix sur WhatsApp. Formulaire « Véhicules en vente »
 * de l'admin (public/admin/config.yml) : garder les deux alignés.
 */
const vente = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/vente' }),
  schema: ({ image }) =>
    z.object({
      nom: z.string(),
      marque: z.string(),
      // Année donnée par le client quand elle est précise (ex. 2022, 2017-2025). Ne jamais fusionner les deux gammes ici.
      annee: facultatif(z.string()),
      // Catalogues client où figure le modèle : chaque gamme est affichée séparément.
      gammes: z.array(z.enum(['2024-2025', '2026-2027'])).default([]),
      categorie: z.enum(['SUV', 'Berline', 'Pick-up', 'Poids lourd', 'Autre']),
      energie: facultatif(z.enum(['Essence', 'Diesel', 'Hybride', 'Hybride rechargeable', 'Électrique'])),
      moteur: facultatif(z.string()),
      puissance: facultatif(z.number().int().positive()),
      boite: facultatif(z.enum(['Manuelle', 'Automatique'])),
      consommation: facultatif(z.string()),
      note: facultatif(z.string()),
      note_en: facultatif(z.string()),
      photo: facultatif(image()),
      // Photos supplémentaires affichées sur la page du modèle seulement (pas sur le catalogue), pour rester léger.
      galerie: z.array(image()).max(4).default([]),
      // Prix en FCFA. Vide = « Prix sur demande ». N'afficher que des prix validés par IMAVAITA.
      prix: facultatif(z.number().positive()),
      statut: z.enum(['brouillon', 'publie', 'masque']).default('brouillon'),
      a_la_une: z.boolean().default(false),
      ordre: z.number().int().default(100),
    }),
});

export const collections = { vehicules, vente };
