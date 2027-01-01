# Lucy Ai — Compagne holographique

Compagne virtuelle minimaliste fonctionnant directement dans le navigateur, alimentée par l'API Mistral. Son portrait s'anime pendant qu'elle réfléchit et parle (synthèse vocale du navigateur). Déploiement automatique via GitHub Actions à chaque push sur « main ».

## Utilisation

1. Ouvrez https://reiden2104-maker.github.io/atome/
2. Cliquez sur « Réglages », saisissez votre clé API Mistral, puis « Enregistrer ».
3. Choisissez le modèle souhaité.
4. (Optionnel) Cochez « Voix de Lucy Ai » pour l'entendre parler.
5. Écrivez votre message et validez avec « Envoyer » ou la touche Entrée.

## Visage animé et parlant

Le portrait de Lucy Ai, intégré directement dans la page, s'affiche dans un cadre façon caméra : il s'illumine pendant que le modèle réfléchit, puis pulse pendant la lecture vocale. Un logo filaire 3D animé (généré par Python) tourne dans l'en-tête.

## Historique des conversations

Conservé dans le navigateur (localStorage), restauré à la réouverture. Bouton « Nouvelle conversation » pour réinitialiser. 50 derniers messages conservés.

## Confidentialité

Clé API et historique stockés uniquement dans le navigateur, jamais publiés dans le dépôt.

## Structure du projet

- index.html : page complète, portrait de Lucy Ai intégré en base64
- styles.css : mise en forme et animations du visage
- app.js : conversation, API Mistral, historique local, synthèse vocale
- hologram.js : logo filaire animé et réactions du portrait
- assets/hologram.json : maillage 3D du logo (généré par Python)
- assets/avatar.svg : avatar des messages et secours d'image
- tools/hologram.py : générateur Python du maillage
- .github/workflows/pages.yml : déploiement automatique GitHub Pages

## Regénérer le logo 3D

`python tools/hologram.py` (NumPy et matplotlib requis) produit `assets/hologram.json` et `assets/avatar.svg`.