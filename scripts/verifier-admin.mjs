/**
 * Vérifie l'admin avant chaque construction (npm run build) :
 * 1. public/admin/config.yml est un YAML valide (sinon l'admin en ligne refuse de s'ouvrir) ;
 * 2. chaque champ des fiches (src/content.config.ts) existe dans le formulaire de l'admin, et inversement.
 */
import fs from 'node:fs';
import yaml from 'js-yaml';

const erreurs = [];
let config;
try {
  config = yaml.load(fs.readFileSync('public/admin/config.yml', 'utf8'));
} catch (e) {
  console.error(`✗ public/admin/config.yml n'est pas un YAML valide : l'admin ne s'ouvrirait pas.\n${e.message}`);
  process.exit(1);
}

// Champs déclarés dans chaque z.object({ … }) de src/content.config.ts, par collection.
const schema = fs.readFileSync('src/content.config.ts', 'utf8');
const champsSchema = (nom) => {
  const bloc = schema.split(new RegExp(`const ${nom} = defineCollection`))[1]?.split('defineCollection')[0] ?? '';
  return new Set([...bloc.matchAll(/^\s{6}(\w+):/gm)].map((m) => m[1]));
};

for (const nom of ['vente', 'vehicules']) {
  const collection = config.collections?.find((c) => c.name === nom);
  if (!collection) { erreurs.push(`collection « ${nom} » absente de config.yml`); continue; }
  // « body » (texte de la fiche) et les champs *_en de description ne sont pas dans le schéma Astro.
  const champsAdmin = new Set(collection.fields.map((f) => f.name).filter((n) => n !== 'body'));
  const champs = champsSchema(nom);
  for (const c of champs) if (!champsAdmin.has(c)) erreurs.push(`${nom} : « ${c} » est dans content.config.ts mais pas dans config.yml`);
  for (const c of champsAdmin) if (!champs.has(c)) erreurs.push(`${nom} : « ${c} » est dans config.yml mais pas dans content.config.ts`);
}

if (erreurs.length) {
  console.error(`✗ Admin et schéma désalignés :\n- ${erreurs.join('\n- ')}`);
  process.exit(1);
}
console.log('✓ Admin : config.yml valide et aligné sur le schéma des fiches.');
