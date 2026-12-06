# ✦ Luciole

*Garde tes petites lumières.*

Luciole est une petite app apaisante pour iPhone :

- **Bocal** : ta vérité du jour, une citation douce, et un bocal où chaque bon souvenir devient une luciole.
- **Carnet** : tes bons moments, ce qui t'a plu, ce pour quoi tu dis merci, classés par catégorie.
- **Je suis** : tes affirmations au présent, avec un mode lecture plein écran.
- **Humeur** : la couleur de chaque journée, ton mois en calendrier, ton année en lumières.
- **Jour gris** : une respiration guidée et tes plus beaux souvenirs, pour les moments difficiles.

Pas de compte ni de serveur : tout reste sur ton téléphone, et l'app marche même sans connexion.

---

## 1. Mettre l'app en ligne (une seule fois, environ 10 minutes)

1. Crée un compte gratuit sur [github.com](https://github.com) si tu n'en as pas.
2. En haut à droite, clique sur **+ › New repository**.
   - Nom : `luciole`
   - Coche **Public** (obligatoire pour GitHub Pages gratuit)
   - Clique sur **Create repository**.
3. Envoie les fichiers de ce dossier dans le repo :
   - **Le plus simple :** sur la page du repo, clique sur **uploading an existing file**, glisse *tout le contenu* du dossier `luciole` (y compris le dossier `icons`), puis **Commit changes**.
   - **Ou en ligne de commande :**
     ```bash
     git remote add origin https://github.com/TON-PSEUDO/luciole.git
     git push -u origin main
     ```
4. Dans le repo : **Settings › Pages**.
   - *Source* : **Deploy from a branch**
   - *Branch* : **main** et **/ (root)**, puis **Save**.
5. Attends 1 à 2 minutes : ton app est en ligne à l'adresse
   **`https://TON-PSEUDO.github.io/luciole/`**

> Le repo est public, mais **tes données ne le sont pas** : le code est en ligne, alors que tes souvenirs restent uniquement sur ton iPhone.

## 2. Installer Luciole sur ton iPhone

1. Ouvre `https://TON-PSEUDO.github.io/luciole/` dans **Safari** (pas Chrome).
2. Touche le bouton **Partager** (le carré avec une flèche vers le haut).
3. Fais défiler et choisis **Sur l'écran d'accueil**, puis **Ajouter**.
4. Luciole apparaît sur ton écran d'accueil, avec sa petite icône dorée. Elle s'ouvre en plein écran, comme une vraie app.

Ouvre toujours Luciole depuis cette icône, et non depuis Safari : les deux ne partagent pas les mêmes données.

## 3. Sauvegarder et changer de téléphone

**Sauvegarder** (fais-le de temps en temps, l'app te le rappelle toutes les 2 semaines) :
Réglages (⚙︎ en haut à droite) › **Sauvegarder maintenant** › **Enregistrer dans Fichiers** › **iCloud Drive**.

**Sur un nouveau téléphone :**
1. Installe Luciole comme à l'étape 2.
2. Réglages › **Restaurer une sauvegarde** › choisis ton fichier `luciole-sauvegarde-….json` dans iCloud Drive.
3. Tout revient : souvenirs, phrases, humeurs. Restaurer deux fois le même fichier ne crée pas de doublons.

## 4. Modifier l'app

| Tu veux changer… | Fichier |
|---|---|
| Les phrases de départ, citations, catégories, couleurs d'humeur | `data.js` |
| Les couleurs, polices, tailles | `style.css` (les couleurs sont en haut, dans `:root`) |
| Le fonctionnement | `app.js` |

Après une modification, ouvre `sw.js` et **augmente le numéro de version** (`luciole-v1` → `luciole-v2`), puis renvoie les fichiers sur GitHub. Ton iPhone récupérera la nouvelle version en 1 ou 2 ouvertures de l'app.

**Tester sur ton ordinateur :** dans le dossier, lance `python3 -m http.server 8000` puis ouvre `http://localhost:8000`.

---

## Fichiers

```
index.html      la structure de l'app
style.css       l'apparence
app.js          la logique (pages, sauvegarde, sons, lucioles)
data.js         les contenus de départ (affirmations, citations…)
manifest.json   les infos pour l'installation sur l'écran d'accueil
sw.js           le mode hors ligne
icons/          l'icône de l'app
```
