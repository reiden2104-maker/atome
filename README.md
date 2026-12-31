# Nexus Prime — Chef de l'essaim

Assistant conversationnel statique fonctionnant directement dans le navigateur, alimenté par l'API Mistral. Aucun serveur requis : la page convient aussi bien à un ordinateur qu'à un téléphone.

## Utilisation

1. Ouvrez la page publiée via GitHub Pages.
2. Cliquez sur « Réglages », saisissez votre clé API Mistral, puis « Enregistrer ».
3. Choisissez le modèle souhaité.
4. Rédigez votre message dans la zone de saisie et validez avec « Envoyer » ou la touche Entrée.

## Activer GitHub Pages

Dans les réglages du dépôt : « Pages » → « Deploy from a branch » → branche « main » → dossier « / (root) » → « Save ».

L'application est alors disponible à l'adresse : https://reiden2104-maker.github.io/atome/

## Confidentialité

La clé API est stockée uniquement dans le stockage local du navigateur (localStorage). Elle n'est jamais écrite dans le code ni publiée dans ce dépôt.

## Structure du projet

- index.html : structure de la page
- styles.css : mise en forme
- app.js : logique de conversation et appel à l'API Mistral
- assets/avatar.svg : logo de Nexus Prime

---

## Contenu initial du dépôt

(README initial vide)