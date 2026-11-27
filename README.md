# Extracteur de factures

Petite application web : on dépose une facture PDF, l'IA (Claude) en extrait le fournisseur, la date et les montants, puis un humain vérifie et valide.

**Technologies :** Node.js, Express, API de Claude (Anthropic), HTML/CSS/JavaScript, tests avec `node:test`.

## Installation (VS Code)

1. Installez [Node.js](https://nodejs.org) version 20 ou plus.
2. Décompressez le dossier, puis dans VS Code : **Fichier > Ouvrir le dossier…** > `extracteur-factures`.
3. Ouvrez le terminal : **Terminal > Nouveau terminal**, puis :
   ```bash
   npm install
   ```
4. Créez une clé API sur [console.anthropic.com](https://console.anthropic.com) (**API Keys**). Il faut ajouter un petit crédit (5 $ suffit largement : une facture coûte une fraction de cent avec Haiku).
5. Copiez `.env.example` en `.env` et collez votre clé dans `ANTHROPIC_API_KEY`.
6. Lancez :
   ```bash
   npm run dev
   ```
7. Ouvrez http://localhost:3000 et déposez `exemples/facture-exemple.pdf`.

Pour lancer les tests : `npm test`

## Comment ça marche

```
Navigateur (public/index.html)
   │  PDF envoyé avec fetch + FormData
   ▼
Serveur Express (server.js)  ── POST /api/extraire
   │  PDF converti en base64 + prompt système + outil « enregistrer_facture »
   ▼
API de Claude ── renvoie un JSON qui respecte le schéma de l'outil
   │
   ▼
verification.js ── contrôles : date valide, sous-total + taxes = total, champs manquants
   │
   ▼
Formulaire modifiable ── l'humain corrige au besoin et valide
```

- **Prompt système :** donne le rôle et les règles à l'IA (ne rien inventer, `null` si absent, format des montants et de la date).
- **Réponse structurée :** l'outil `enregistrer_facture` définit un schéma JSON. Avec `tool_choice`, le modèle est obligé de répondre dans ce format, donc le serveur reçoit toujours un objet exploitable.
- **Vérification :** on ne fait pas confiance aveuglément à l'IA. `verification.js` détecte les incohérences, et ces règles sont couvertes par 5 tests.
- **Humain dans la boucle :** les valeurs finales sont celles du formulaire, pas celles de l'IA.
- **Tokens :** l'interface affiche les tokens utilisés, ce qui permet d'estimer le coût par facture.

## Limites et améliorations possibles

- Les factures numérisées de mauvaise qualité peuvent donner des erreurs : d'où la confiance indiquée et la validation humaine.
- Confidentialité : les factures sont envoyées à l'API d'Anthropic. Pour un vrai client, il faudrait en tenir compte (Loi 25, entente avec le fournisseur d'IA).
- Prochaines étapes : enregistrer les factures validées dans PostgreSQL, extraire aussi les lignes de produits, migrer vers TypeScript et Next.js, lire les factures reçues directement par courriel.
