# Cinémas du coin — base Next.js pour Vercel

Cette base comprend une interface publique responsive, le choix de date (par défaut après-demain), le filtre cinéma, la recherche, l'affichage par film ou par cinéma, et une route serveur qui appelle API Cinéma sans exposer la clé au navigateur.

## Mise en ligne
1. Déposer ce dossier dans un dépôt GitHub privé.
2. Dans Vercel, choisir **Add New → Project**, importer le dépôt et garder les réglages Next.js.
3. Dans **Project → Settings → Environment Variables**, ajouter `API_CINEMA_KEY` avec la clé secrète API Cinéma.
4. Redéployer après ajout de la variable.
5. Tester `/api/showtimes?date=AAAA-MM-JJ`.

Ne jamais utiliser le préfixe `NEXT_PUBLIC_` pour cette clé. Ne pas la mettre dans GitHub ni dans un message.

## Points à valider avant usage familial
- Les quatre cinémas sont recherchés par nom et ville. Les correspondances doivent être confirmées avec le compte API réel ; le code signale ceux qu'il ne trouve pas.
- Les noms de champs de réponse peuvent varier selon la version du service. Tester la réponse réelle avant de déclarer l'intégration terminée.
- Le cache des recherches de cinémas est prévu à 24 h et celui des séances à 4 h pour réduire les appels API.
- L'espace administrateur sécurisé, la base de données et la gestion persistante des cinémas ne sont pas encore implémentés. Cette base ne prétend donc pas être une version finale protégée.

## Lancer en local
```bash
npm install
cp .env.example .env.local
# ajouter API_CINEMA_KEY dans .env.local
npm run dev
```
