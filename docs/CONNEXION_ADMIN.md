# Connexion à l'admin par e-mail et mot de passe

`/admin/` est l'accueil IMAVAITA : on y saisit l'e-mail et le mot de passe de l'agence. La page les envoie à
`admin/connexion.php` ; si c'est correct, elle reçoit un **jeton GitHub** limité au dépôt Imavaita, le range dans le
navigateur (clé `decap-cms-user`, reprise automatiquement par l'éditeur) et affiche de gros boutons vers l'éditeur
(`/admin/editer/`, Sveltia CMS). Aucun compte GitHub n'est nécessaire.
Si le jeton expire pendant le travail, l'éditeur affiche son propre écran de connexion : le bouton
*Se connecter avec GitHub* rouvre la même page e-mail + mot de passe.

## Ce qu'il faut savoir
- **Aucun secret dans le dépôt ni sur le site public.** L'e-mail, l'empreinte du mot de passe et le jeton sont dans
  `imavaita-admin/secrets.php`, **à côté** du dossier `sites` du compte Infomaniak, donc hors du site. Le déploiement
  (rsync du seul dossier du site) ne le touche pas.
- **Le navigateur de la personne connectée reçoit le jeton GitHub** et le garde jusqu'à la déconnexion (bouton *Se déconnecter* de l'accueil).
  Ce jeton ne peut que lire et modifier le contenu du dépôt Imavaita. Tous les enregistrements apparaissent dans GitHub
  au nom du propriétaire du jeton.
- Le jeton n'est envoyé qu'à la fenêtre de l'admin ouverte sur `https://imavaita.com`.
- Mot de passe stocké sous forme d'empreinte (bcrypt). 5 essais ratés par adresse en 15 minutes, 30 au total, puis blocage de 15 minutes.
- **Changer le mot de passe ne déconnecte pas** les navigateurs déjà connectés. Pour couper tous les accès : supprimer le jeton dans GitHub, en créer un nouveau et le mettre dans `secrets.php`.
- **Expiration du jeton** : à la date choisie dans GitHub, l'admin refuse d'enregistrer et redemande la connexion ; créer un nouveau jeton et le remplacer dans `secrets.php`. Le site public n'est pas touché.
- Nécessite PHP 8.1 ou plus (Manager Infomaniak → Hébergement web → *PHP*). Sans PHP, la page ne fonctionne pas mais ne révèle rien : elle ne contient aucun secret.

## Mise en place (une seule fois, environ 15 minutes)
1. **Jeton GitHub** (connecté au compte propriétaire du dépôt) : *Settings* → *Developer settings* → *Personal access tokens* →
   *Fine-grained tokens* → **Generate new token**. Nom « Connexion admin IMAVAITA », expiration 1 an,
   *Only select repositories* → `Imavaita`, *Repository permissions* → **Contents : Read and write**. Copier le jeton.
2. **Manager Infomaniak** → Hébergement web → *Gestionnaire de fichiers* (ou FTP). À la racine du compte, là où se trouve
   le dossier `sites`, créer le dossier `imavaita-admin`, puis dedans le fichier `secrets.php` :
   ```php
   <?php
   return [
     'email' => 'contact@imavaita.com',
     'mot_de_passe' => 'LE MOT DE PASSE CHOISI',
     'jeton_github' => 'LE JETON COPIÉ À L’ÉTAPE 1',
   ];
   ```
   Le mot de passe est écrit en clair une seule fois : à la première ouverture de la page de connexion, il est remplacé
   dans le fichier par son empreinte (`mot_de_passe_hash`).
3. Ouvrir `https://imavaita.com/admin/` et saisir l'e-mail et le mot de passe.

**Changer le mot de passe** : dans `secrets.php`, supprimer la ligne `mot_de_passe_hash` et remettre une ligne
`'mot_de_passe' => '…',`. Ne jamais envoyer ces valeurs par messagerie ou dans une conversation.
