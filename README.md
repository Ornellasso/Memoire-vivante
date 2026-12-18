# Mémoires vivantes

Exposition historique interactive en HTML, CSS et JavaScript. Le site est statique : aucun serveur Node.js, aucune compilation et aucune dépendance à installer pour le déploiement.

La direction artistique « Archives de la résistance » associe noir encre, tons ivoire et or, une typographie éditoriale et des portraits d'archives en noir et blanc. L'accueil, la galerie et les pages d'histoire partagent cette même palette.

## Déployer sur Vercel

1. Renseignez l'URL et la clé publique (`anon` ou `publishable`) de votre projet Supabase dans `js/realtime-config.js` (voir « Synchronisation entre appareils »).
2. Placez le projet dans un dépôt Git accessible par Vercel, puis importez ce dépôt dans Vercel.
3. Gardez le répertoire racine du projet comme racine du projet. `vercel.json` désactive le framework et la commande de build ; les fichiers HTML, CSS, JavaScript et les images sont servis directement.
4. Après le déploiement, scannez le QR code et vérifiez que le téléphone affiche « En ligne » avant de partager une histoire.

La clé `service_role` de Supabase ne doit jamais être utilisée dans le navigateur.

## Accès public au QR code

L'authentification affichée par Vercel est une protection du déploiement, pas une connexion demandée par l'application. Dans **Project > Settings > Deployment Protection**, vérifiez que le domaine de production n'est pas protégé (par exemple avec **Standard Protection**) et ouvrez l'écran sur le domaine de production, pas sur une URL de prévisualisation protégée. Voir la [documentation Vercel sur la protection des déploiements](https://vercel.com/docs/deployment-protection).

Si l'écran est ouvert depuis une URL de prévisualisation, définissez `publicBaseUrl` dans `js/realtime-config.js` avec l'origine publique de production, par exemple `https://mon-projet.vercel.app` (sans chemin ni paramètres). Le QR code pointera alors toujours vers le site public et ajoutera lui-même l'identifiant de session. Sans cette valeur, il reprend l'origine de la page écran.

Toute personne pouvant accéder au QR code peut choisir l'histoire affichée sur l'écran ; c'est le fonctionnement prévu pour l'exposition.

## Synchronisation entre appareils

Le partage du téléphone vers le grand écran utilise Supabase Realtime Broadcast, directement depuis le navigateur. Aucun backend ni fonction Node.js n'est déployé. Les deux pages rejoignent le canal correspondant à l'identifiant de session placé dans l'URL et le QR code.

Pour l'activer :

1. Créez un projet Supabase et récupérez son URL ainsi que sa clé publique dans les réglages API du projet.
2. Copiez ces deux valeurs dans `js/realtime-config.js` (`url` et `anonKey`).
3. Vérifiez que Realtime est activé dans le projet Supabase, puis redéployez le site.

Le site étant livré sans compilation, les variables d'environnement Vercel ne sont pas injectées automatiquement dans le JavaScript. Le fichier `js/realtime-config.js` doit contenir ces valeurs dans le commit déployé.

Aucune table Supabase n'est requise. Les canaux de diffusion sont publics : toute personne connaissant l'identifiant de session peut rejoindre le canal. Le QR code est destiné à être partagé avec les visiteurs ; ne transmettez pas de donnée sensible dans les messages.

Sans ces valeurs, l'exposition et la navigation mobile restent utilisables. Le partage d'histoire est alors limité aux onglets du même navigateur via `BroadcastChannel` ; l'interface indique cet état au lieu de prétendre synchroniser les appareils.

Si le téléphone indique « Local uniquement » ou si l'écran affiche que le partage à distance est inactif, le projet déployé n'a pas reçu une configuration Supabase valide. Les boutons précédent/suivant ne peuvent alors mettre à jour qu'un écran ouvert dans le même navigateur. Vérifiez `js/realtime-config.js`, l'état Realtime du projet Supabase et le commit effectivement déployé sur Vercel.

## Tester localement

Servez le dossier avec n'importe quel serveur de fichiers statiques, par exemple :

```bash
python3 -m http.server 8080
```

Ouvrez `http://localhost:8080/` sur le grand écran. Le QR code ouvre `mobile.html` avec la même session. Supabase est nécessaire pour tester le partage entre appareils ; sans configuration, `BroadcastChannel` fonctionne entre onglets du même navigateur.

## Technologies

- HTML5, CSS3 et JavaScript vanilla
- Supabase Realtime (synchronisation optionnelle entre appareils)
- QRious via CDN (génération du QR code dans le navigateur)
- Three.js via CDN
