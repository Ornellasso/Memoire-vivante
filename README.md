# Mémoires vivantes

Prototype d'exposition historique interactive en HTML, CSS, JavaScript vanilla et Three.js.

## Lancer le prototype

Installer les dépendances puis lancer le serveur :

```bash
npm install
npm start
```

Le serveur écoute sur toutes les interfaces réseau sur le port 8080.

Ouvrir ensuite :

- Grand écran : `http://localhost:8080/`
- Interface mobile : adresse indiquée dans le QR code du grand écran

Le serveur crée une session unique pour chaque ouverture du grand écran. Le QR code renvoie automatiquement vers l'interface mobile avec la même session. Depuis un autre téléphone du réseau local, le partage déclenche immédiatement la présentation sur le grand écran.

Pour tester rapidement : ouvrez le grand écran sur l'ordinateur et scannez son QR code avec le téléphone, ou ouvrez l'URL mobile dans un second onglet.

## Test responsive

- Grand écran : 1920 × 1080
- Ordinateur : 1440 × 900
- Tablette : 768 × 1024
- iPhone : 390 × 844
- Android : 360 × 800

## Synchronisation

Le serveur Node.js utilise `ws` pour synchroniser les appareils d'une même session. Chaque client envoie un message `join`, puis les actions `share-story` sont diffusées seulement aux clients ayant la même session.

Le client conserve aussi `BroadcastChannel` comme secours pour les tests locaux dans plusieurs onglets. En cas de coupure WebSocket, la reconnexion est automatique toutes les trois secondes.

## QR Code

Le QR code est généré dynamiquement par le serveur avec l'adresse IPv4 locale détectée. Il n'est donc pas nécessaire de remplacer `assets/images/qr-placeholder.png`.

## Images et contenus

Les portraits sont des photographies historiques locales placées dans `assets/images`. Les sources éditoriales sont centralisées dans `js/data.js`. Les fichiers peuvent être remplacés sans modifier les deux interfaces.

## Technologies

- HTML5
- CSS3
- JavaScript vanilla
- Three.js chargé depuis un CDN
