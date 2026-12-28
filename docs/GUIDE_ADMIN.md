# Guide d'administration IMAVAITA

## Se connecter
**Avec l'e-mail et le mot de passe de l'agence** : ouvrir `https://<votre-site>/admin/`, saisir l'e-mail et le mot de passe. L'accueil propose ensuite de gros boutons (ajouter ou modifier une voiture, coordonnées, questions fréquentes). Pour revenir à l'accueil depuis l'éditeur : rouvrir `/admin/`.

**Sinon, avec un jeton GitHub :**

**La première fois : créer votre jeton d'accès (5 minutes)**
1. Connecté à GitHub, ouvrir *Settings* → *Developer settings* → *Personal access tokens* → *Fine-grained tokens* → **Generate new token**.
2. Nom : « Admin site IMAVAITA ». Expiration : 1 an. *Repository access* : **Only select repositories** → `Imavaita`.
3. *Permissions* → *Repository permissions* → **Contents : Read and write**. Générer, puis copier le jeton (il ne s'affiche qu'une fois).

**Ensuite** : ouvrir `https://<votre-site>/admin/editer/`, cliquer sur **Sign In Using Access Token** et coller le jeton. Le navigateur s'en souvient.
Ne jamais partager ce jeton. En cas de perte ou de départ d'une personne, le supprimer dans GitHub et en créer un nouveau.

> Les menus de l'outil suivent la langue du navigateur (en français : *Enregistrer*, *Nouveau*…).
> **Thème clair ou sombre** : menu du compte (en haut à droite) → *Paramètres* → *Apparence*.
> **Trouver un véhicule** : les listes sont groupées par marque (vente) ; *Filtrer* montre seulement les publiés, les masqués ou une gamme ; *Grouper* et *Trier* changent la présentation. Le bouton *Afficher sur le site en ligne* ouvre la page publique du véhicule.

## Ajouter un véhicule en vente
1. Menu **Véhicules en vente** → **Nouveau**.
2. Renseigner le modèle (ex. « Toyota RAV4 »), la marque, la catégorie, les **gammes** (catalogue 2024-2025 et/ou 2026-2027) et les caractéristiques du catalogue (énergie, moteur, puissance, boîte, consommation). L'année reste vide sauf si une année précise est confirmée (ex. 2022).
3. Ajouter la photo (de préférence en paysage) : **Browse** → **Upload**, choisir le fichier, puis **Insert**. Jusqu'à 4 photos supplémentaires (intérieur, arrière…) pour la page du modèle.
4. Prix en FCFA : laisser vide pour afficher « Prix sur demande ».
5. Statut « Publié » pour l'afficher ; « Masqué » quand le véhicule est vendu.
6. **À la une** : l'accueil montre 2 véhicules en vente et 2 en location.
7. **Save** (Enregistrer). Le site est mis à jour en 2 à 3 minutes.

Les **catalogues PDF** se remplacent dans **Informations du site** → *Catalogue de ventes 2026-2027 (PDF)* (catalogue du moment) et *Catalogue de ventes (PDF)* (ancien catalogue). Préférer des fichiers de moins de 5 Mo.

## Ajouter un véhicule de location
1. Menu **Véhicules de location** → **Nouveau**.
2. Renseigner le nom, la catégorie, les places, la boîte et le carburant (laisser vide ce qui n'est pas confirmé).
3. Ajouter la **photo principale** (photo réelle, en paysage) et jusqu'à 4 photos secondaires (extérieur et intérieur). Elles sont compressées automatiquement.
4. Saisir les prix en FCFA (chiffres seulement). Laisser vide pour afficher « Tarif sur demande ».
5. Choisir le **statut** : « Brouillon » (invisible), « Publié » (visible) ou « Masqué » (gardé mais invisible, par exemple véhicule indisponible).
6. Pour un nouvel arrivage : cocher **Nouveau** et, si besoin, **À la une**.
7. Version anglaise : remplir **Résumé en anglais** et **Description en anglais**. Vides, le texte français est repris sur les pages anglaises.
8. **Save** (Enregistrer). Le site est mis à jour en 2 à 3 minutes.

## Modifier un prix, une photo, retirer un véhicule
Ouvrir le véhicule, modifier, enregistrer. Pour le retirer sans le perdre : statut « Masqué ».

## Vérifier qu'un enregistrement est en ligne
Chaque **Save** lance la mise à jour du site (onglet *Actions* du dépôt GitHub, « Build et déploiement »). Coche verte : la modification est en ligne après un rechargement de la page. Croix rouge : le site reste sur la version précédente, rien n'est cassé ; prévenir Ellipse Factory.

## Coordonnées, horaires, avis, FAQ
Menu **Informations du site**. Les champs « en anglais » alimentent la version anglaise du site (`/en/`). Le numéro WhatsApp s'écrit avec l'indicatif, sans « + » ni espaces (ex. `22890000000`). N'ajouter que des avis réels dont l'auteur a donné son accord.

## Carte de l'agence (page Contact et pied de page)
Dans **Informations du site** → *Coordonnées et textes* :
- **Adresse** : affichée en pied de page et sur la page Contact.
- **Coordonnées GPS de l'agence** : dans Google Maps, clic droit sur l'entrée exacte de l'agence, puis clic sur les chiffres pour les copier (ex. `6.13…, 1.22…`). La carte interactive et le bouton « Itinéraire » apparaissent alors sur la page Contact. Sans GPS, l'adresse est utilisée.
- **Lien Google Maps** : lien « Partager » de la fiche Google de l'agence, utilisé pour « Nous trouver sur Google Maps ».
Tant que ces champs sont vides, aucune carte ni lien n'est affiché.
