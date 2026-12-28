<?php
/**
 * Connexion à l'admin IMAVAITA par e-mail et mot de passe.
 *
 * Deux usages :
 * - accueil de l'admin (/admin/) : envoi du formulaire en arrière-plan (en-tête X-Requested-With: imavaita-admin),
 *   réponse JSON { token } ou { erreur }, acceptée seulement depuis l'origine autorisée ;
 * - Sveltia CMS (bouton de connexion de l'éditeur, backend.base_url + auth_endpoint dans config.yml) : cette page
 *   s'ouvre dans une fenêtre et transmet le jeton à l'éditeur par postMessage, vers l'origine autorisée uniquement.
 * Le jeton est un jeton GitHub limité au dépôt Imavaita (https://imavaita.com).
 *
 * Ce fichier ne contient AUCUN secret. Les secrets sont dans un fichier hors du dossier du site,
 * que le déploiement (rsync --delete du seul dossier du site) ne touche pas :
 *   <compte Infomaniak>/imavaita-admin/secrets.php   (voir docs/CONNEXION_ADMIN.md)
 */

declare(strict_types=1);

header('Cache-Control: no-store');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'");

const ESSAIS_MAX = 5;          // échecs autorisés par adresse IP…
const FENETRE = 900;           // … sur 15 minutes
const ESSAIS_MAX_GLOBAL = 30;  // échecs autorisés tous visiteurs confondus sur 15 minutes

/** Dossier des secrets : à côté du dossier « sites » du compte Infomaniak. */
function dossierSecrets(): string
{
    $candidats = [
        getenv('IMAVAITA_ADMIN_DIR') ?: '',
        dirname(__DIR__, 3) . '/imavaita-admin', // <compte>/sites/imavaita.com/admin → <compte>/imavaita-admin
        dirname(__DIR__, 2) . '/imavaita-admin',
    ];
    foreach ($candidats as $d) {
        if ($d !== '' && is_file($d . '/secrets.php')) {
            return $d;
        }
    }
    return '';
}

/** Mode « accueil de l'admin » : réponses JSON au lieu de pages. */
function enJson(): bool
{
    return ($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') === 'imavaita-admin';
}

function json(array $donnees, int $code = 200): never
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($donnees);
    exit;
}

function page(string $titre, string $corps, int $code = 200): never
{
    if (enJson()) {
        json(['erreur' => trim(html_entity_decode(strip_tags(str_replace('</p>', ' ', $corps)), ENT_QUOTES))], $code);
    }
    http_response_code($code);
    header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
        . '<meta name="robots" content="noindex"><title>' . htmlspecialchars($titre) . ' · Admin IMAVAITA</title><style>'
        . 'body{font:16px/1.5 system-ui,sans-serif;margin:0;background:#f4f6fa;color:#1d2433;display:grid;place-items:center;min-height:100vh}'
        . 'main{background:#fff;padding:2rem;border-radius:12px;box-shadow:0 4px 24px #00306e1f;width:min(22rem,90vw)}'
        . 'h1{font-size:1.25rem;color:#00306e;margin:0 0 1rem}label{display:block;font-weight:600;margin:.75rem 0 .25rem}'
        . 'input{width:100%;box-sizing:border-box;font:inherit;padding:.6rem;border:1px solid #b8c2d6;border-radius:8px}'
        . 'button{margin-top:1.25rem;width:100%;min-height:44px;font:inherit;font-weight:700;color:#fff;background:#00306e;border:0;border-radius:8px;cursor:pointer}'
        . '.erreur{color:#b3261e;font-weight:600}</style></head><body><main><h1>' . htmlspecialchars($titre) . '</h1>' . $corps . '</main></body></html>';
    exit;
}

function formulaire(string $jeton, string $erreur = '', string $email = ''): never
{
    if (enJson()) {
        json(['erreur' => $erreur !== '' ? $erreur : 'Requête invalide.'], $erreur !== '' ? 401 : 400);
    }
    $e = $erreur !== '' ? '<p class="erreur" role="alert">' . htmlspecialchars($erreur) . '</p>' : '';
    page('Connexion à l\'admin', $e . '<form method="post" autocomplete="on">'
        . '<input type="hidden" name="csrf" value="' . htmlspecialchars($jeton) . '">'
        . '<label for="email">E-mail</label><input id="email" name="email" type="email" required autocomplete="username" value="' . htmlspecialchars($email) . '">'
        . '<label for="mdp">Mot de passe</label><input id="mdp" name="mdp" type="password" required autocomplete="current-password">'
        . '<button type="submit">Se connecter</button></form>');
}

/** Lit et met à jour le journal des échecs (verrouillé pendant l'opération). */
function echecs(string $dossier, string $ip, bool $ajouter): array
{
    $f = fopen($dossier . '/tentatives.json', 'c+');
    if ($f === false) {
        return ['ip' => ESSAIS_MAX, 'total' => ESSAIS_MAX_GLOBAL]; // fichier inaccessible : on bloque par prudence
    }
    flock($f, LOCK_EX);
    $journal = json_decode((string) stream_get_contents($f), true) ?: [];
    $limite = time() - FENETRE;
    $journal = array_values(array_filter($journal, fn ($t) => ($t['t'] ?? 0) > $limite));
    $cle = hash('sha256', $ip); // pas d'adresse IP en clair sur le disque
    if ($ajouter) {
        $journal[] = ['t' => time(), 'ip' => $cle];
    }
    ftruncate($f, 0);
    rewind($f);
    fwrite($f, json_encode($journal));
    flock($f, LOCK_UN);
    fclose($f);
    return [
        'ip' => count(array_filter($journal, fn ($t) => $t['ip'] === $cle)),
        'total' => count($journal),
    ];
}

// ---------------------------------------------------------------------------

$dossier = dossierSecrets();
if ($dossier === '') {
    page('Connexion indisponible', '<p>La connexion par mot de passe n\'est pas encore configurée. Prévenir Ellipse Factory.</p>', 503);
}
/** @var array{email:string, mot_de_passe_hash?:string, mot_de_passe?:string, jeton_github:string, origine:string} $secrets */
$secrets = require $dossier . '/secrets.php';

// Premier passage : un mot de passe écrit en clair est remplacé par son empreinte, puis effacé du fichier.
if (!empty($secrets['mot_de_passe']) && empty($secrets['mot_de_passe_hash'])) {
    $secrets['mot_de_passe_hash'] = password_hash($secrets['mot_de_passe'], PASSWORD_DEFAULT);
    unset($secrets['mot_de_passe']);
    file_put_contents($dossier . '/secrets.php', "<?php\nreturn " . var_export($secrets, true) . ";\n", LOCK_EX);
}

$origine = rtrim($secrets['origine'] ?? 'https://imavaita.com', '/');
$ici = (($_SERVER['HTTPS'] ?? '') !== '' && $_SERVER['HTTPS'] !== 'off' ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? '');
if ($ici !== $origine) {
    page('Adresse non autorisée', '<p>Ouvrir l\'admin depuis ' . htmlspecialchars($origine) . '/admin/.</p>', 403);
}

session_set_cookie_params(['lifetime' => 0, 'path' => '/admin/', 'secure' => true, 'httponly' => true, 'samesite' => 'Strict']);
session_name('imavaita_admin');
session_start();
if (empty($_SESSION['csrf'])) {
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    formulaire($_SESSION['csrf']);
}

$ip = $_SERVER['REMOTE_ADDR'] ?? '';
$etat = echecs($dossier, $ip, false);
if ($etat['ip'] >= ESSAIS_MAX || $etat['total'] >= ESSAIS_MAX_GLOBAL) {
    page('Trop d\'essais', '<p>Trop d\'essais incorrects. Réessayer dans 15 minutes.</p>', 429);
}

$email = trim((string) ($_POST['email'] ?? ''));
$mdp = (string) ($_POST['mdp'] ?? '');
// Accueil de l'admin : l'en-tête personnalisé et l'origine vérifiée remplacent le jeton CSRF
// (un autre site ne peut ni envoyer cet en-tête sans autorisation, ni lire la réponse).
$csrfOk = enJson()
    ? ($_SERVER['HTTP_ORIGIN'] ?? '') === $origine
    : hash_equals($_SESSION['csrf'], (string) ($_POST['csrf'] ?? ''));
$emailOk = hash_equals(strtolower(trim($secrets['email'])), strtolower($email));
$mdpOk = password_verify($mdp, $secrets['mot_de_passe_hash'] ?? '');

if (!$csrfOk || !$emailOk || !$mdpOk) {
    echecs($dossier, $ip, true);
    usleep(random_int(300000, 700000)); // ralentit les essais en série
    formulaire($_SESSION['csrf'], 'E-mail ou mot de passe incorrect.', $email);
}

session_regenerate_id(true);
unset($_SESSION['csrf']);

if (enJson()) {
    json(['token' => $secrets['jeton_github']]);
}

// Protocole de Sveltia CMS (compatible Decap) : poignée de main « authorizing:github », puis envoi du jeton,
// uniquement vers l'origine autorisée et uniquement à la fenêtre de l'admin qui a ouvert cette page.
$message = 'authorization:github:success:' . json_encode(['token' => $secrets['jeton_github'], 'provider' => 'github']);
$js = 'var o=' . json_encode($origine) . ',m=' . json_encode($message) . ';'
    . 'if(window.opener){window.addEventListener("message",function(e){if(e.origin===o&&e.source===window.opener&&e.data==="authorizing:github"){window.opener.postMessage(m,o);}});'
    . 'window.opener.postMessage("authorizing:github",o);}'
    . 'else{document.getElementById("info").textContent="Ouvrir cette page depuis le bouton de connexion de l\u2019admin.";}';
page('Connexion réussie', '<p id="info">Connexion réussie, retour à l\'admin…</p><script>' . $js . '</script>');
