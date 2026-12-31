# Nexus Prime — Chef de l'essaim

Assistant conversationnel statique fonctionnant directement dans le navigateur, alimenté par l'API Mistral. Aucun serveur requis : la page convient aussi bien à un ordinateur qu'à un téléphone.

## Utilisation

1. Ouvrez la page publiée via GitHub Pages.
2. Cliquez sur « Réglages », saisissez votre clé API Mistral, puis « Enregistrer ».
3. Choisissez le modèle souhaité.
4. Rédigez votre message dans la zone de saisie et validez avec « Envoyer » ou la touche Entrée.

## Holo-cam

Une grande tête holographique en maillage filaire, générée par Python, est affichée dans un cadre façon caméra. Elle tourne lentement au repos, cligne des yeux, et s'illumine en tournant plus vite pendant que le modèle génère sa réponse.

## Historique des conversations

La conversation est enregistrée dans le navigateur (localStorage) et restaurée automatiquement à la réouverture de la page. Le bouton « Nouvelle conversation » réinitialise l'historique. Les 50 derniers messages sont conservés.

## Activer GitHub Pages

Dans les réglages du dépôt : « Pages » → « Deploy from a branch » → branche « main » → dossier « / (root) » → « Save ».

L'application est alors disponible à l'adresse : https://reiden2104-maker.github.io/atome/

## Confidentialité

La clé API et l'historique des conversations sont stockés uniquement dans le stockage local du navigateur. Ils ne sont jamais écrits dans le code ni publiés dans ce dépôt.

## Structure du projet

- index.html : structure de la page
- styles.css : mise en forme (dont le cadre holo-cam)
- app.js : logique de conversation, appel à l'API Mistral, historique local et réaction de la holo-cam
- hologram.js : animation du visage holographique (petit logo et grande holo-cam)
- assets/hologram.json : maillage 3D du visage (généré par Python)
- assets/avatar.svg : logo statique et avatar des messages (généré par Python)
- tools/hologram.py : script Python générateur du maillage

## Regénérer le visage holographique

Le maillage filaire du visage est généré par un script Python : exécutez `python tools/hologram.py` (NumPy et matplotlib requis). Le script produit `assets/hologram.json` (maillage animé) et `assets/avatar.svg` (logo statique).