# Smile Constructions — maquette du site

Site de Smile Constructions (tous travaux du bâtiment en Occitanie). Une page par adresse :

- `index.html` (accueil), `tous-travaux.html`, `realisations.html`, `maison-3d.html`, `contact.html` :
  la même page, chacune ouvrant sur sa partie, avec son titre et sa description pour Google ;
- `sitemap.xml`, `robots.txt` : plan du site pour Google ;
- `blanc.html` et `jaune.html` : anciennes adresses, renvoient vers l'accueil (l'ancienne version jaune est archivée dans `archive-jaune.html`) ;
- `sw.js` : mémoire du site sur l'appareil (visites suivantes instantanées).

Pages statiques (HTML, CSS, JavaScript), sans compilation, générées par `outils/construire-deploiement.js`. Publiées avec GitHub Pages.
À la mise en ligne : changer `ADRESSE` (vrai nom de domaine) et passer `CACHE_GOOGLE` à false dans ce script.

- Images : photos des chantiers de l'entreprise ; le premier écran de l'accueil (la maison, choix du fondateur) et les étapes de la page Tous travaux restent illustrés.
- Carte de l'Occitanie : contour des départements simplifié depuis github.com/gregoiredavid/france-geojson (données IGN / OpenStreetMap, licence ouverte).
- Maison 3D : three.js 0.147 (chargé depuis jsDelivr).
- Le questionnaire de contact n'envoie rien pour l'instant : à relier à la boîte mail de l'entreprise.
- Les pages portent `noindex` (maquette) : à retirer à la vraie mise en ligne.
