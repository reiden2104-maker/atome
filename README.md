# Lucy Ai — Compagne holographique

Compagne virtuelle minimaliste fonctionnant directement dans le navigateur, alimentée par l'API Mistral. Son visage holographique s'anime pendant qu'elle réfléchit et parle (synthèse vocale du navigateur).

## Utilisation

1. Ouvrez la page publiée via GitHub Pages.
2. Cliquez sur « Réglages », saisissez votre clé API Mistral, puis « Enregistrer ».
3. Choisissez le modèle souhaité.
4. (Optionnel) Cochez « Voix de Lucy Ai » pour l'entendre parler.
5. Écrivez votre message et validez avec « Envoyer » ou la touche Entrée.

## Visage animé et parlant

Le portrait de Lucy Ai s'affiche dans un cadre façon caméra : il s'illumine pendant que le modèle réfléchit, puis pulse doucement pendant la lecture vocale de la réponse. Un petit logo filaire 3D animé (généré par Python) tourne dans l'en-tête.

## Historique des conversations

La conversation est enregistrée dans le navigateur (localStorage) et restaurée à la réouverture de la page. Le bouton « Nouvelle conversation » la réinitialise. Les 50 derniers messages sont conservés.

## Hébergement

Site statique hébergé gratuitement par GitHub Pages : https://reiden2104-maker.github.io/atome/ (dépôt public requis, branche « main », dossier racine).

## Confidentialité

La clé API et l'historique sont stockés uniquement dans le navigateur. Rien n'est publié dans le dépôt.

## Structure du projet

- index.html : structure de la page
- styles.css : mise en forme minimaliste et animations du visage
- app.js : conversation, appel à l'API Mistral, historique local, synthèse vocale
- hologram.js : logo filaire animé et réactions du portrait (réflexion / parole)
- assets/face.js : portrait de Lucy Ai intégré en base64
- assets/hologram.json : maillage 3D du logo (généré par Python)
- assets/avatar.svg : avatar des messages (généré par Python)
- tools/hologram.py : script Python générateur du maillage du logo

## Regénérer le logo 3D

Exécutez `python tools/hologram.py` (NumPy et matplotlib requis) pour régénérer `assets/hologram.json` et `assets/avatar.svg`.