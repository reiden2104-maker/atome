# Nexus Prime — Chef de l'essaim

Assistant conversationnel minimaliste fonctionnant directement dans le navigateur, alimenté par l'API Mistral, avec une tête 3D holographique générée par Python et lecture vocale facultative des réponses.

## Utilisation

1. Ouvrez la page publiée via GitHub Pages.
2. Cliquez sur « Réglages », saisissez votre clé API Mistral, puis « Enregistrer ».
3. Choisissez le modèle souhaité.
4. (Optionnel) Cochez « Voix de Nexus Prime » pour entendre les réponses.
5. Rédigez votre message et validez avec « Envoyer » ou la touche Entrée.

## Tête 3D parlante

La tête affichée est un maillage 3D généré par Python, rendu en surface ombrée avec des arêtes lumineuses. Elle tourne lentement, cligne des yeux, s'illumine pendant les réponses du modèle, et sa mâchoire s'anime pendant la lecture vocale (synthèse vocale du navigateur, en français).

## Historique des conversations

La conversation est enregistrée dans le navigateur (localStorage) et restaurée à la réouverture de la page. Le bouton « Nouvelle conversation » la réinitialise. Les 50 derniers messages sont conservés.

## Activer GitHub Pages

Dans les réglages du dépôt : « Pages » → « Deploy from a branch » → branche « main » → dossier « / (root) » → « Save ».

L'application est alors disponible à l'adresse : https://reiden2104-maker.github.io/atome/

## Confidentialité

La clé API et l'historique des conversations sont stockés uniquement dans le stockage local du navigateur. Ils ne sont jamais écrits dans le code ni publiés dans ce dépôt.

## Structure du projet

- index.html : structure de la page
- styles.css : mise en forme minimaliste
- app.js : conversation, appel à l'API Mistral, historique local, synthèse vocale
- hologram.js : rendu de la tête 3D (logo filaire + grande tête pleine parlante)
- assets/hologram.json : maillage 3D du visage avec triangles (généré par Python)
- assets/avatar.svg : logo statique et avatar des messages (généré par Python)
- tools/hologram.py : script Python générateur du maillage

## Regénérer la tête 3D

Exécutez `python tools/hologram.py` (NumPy et matplotlib requis). Le script produit `assets/hologram.json` (points, arêtes, triangles et yeux) et `assets/avatar.svg` (logo statique).