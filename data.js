/* ==========================================================
   Luciole — contenus de départ
   Tu peux modifier librement ces listes : elles servent
   seulement au tout premier lancement de l'app.
   ========================================================== */

// Catégories du carnet (couleur = couleur de la luciole dans le bocal)
const DEFAULT_CATEGORIES = [
  { id: 'merci',     name: 'Merci la vie',     color: '#e8b55a' },
  { id: 'victoire',  name: 'Petite victoire',  color: '#8fbf9a' },
  { id: 'rencontre', name: 'Belle rencontre',  color: '#e59aa8' },
  { id: 'doux',      name: 'Moment doux',      color: '#9db8e6' },
  { id: 'fierte',    name: 'Fierté',           color: '#b9a3e3' }
];

// Couleurs proposées quand tu crées une nouvelle catégorie
const CATEGORY_PALETTE = ['#e8b55a', '#8fbf9a', '#e59aa8', '#9db8e6', '#b9a3e3', '#f0b48f', '#7fc8c0', '#e6d29a'];

// Thèmes des affirmations
const THEMES = ['Moi', 'Amour', 'Argent', 'Réussite', 'Santé', 'Famille', 'Paix intérieure'];

// Affirmations de départ : [phrase, thème]
const DEFAULT_AFFIRMATIONS = [
  ['Je suis belle.', 'Moi'],
  ['Je suis intelligente.', 'Moi'],
  ['Je mérite d\'être aimée.', 'Amour'],
  ['Je suis exactement là où je dois être.', 'Paix intérieure'],
  ['J\'attire l\'abondance avec facilité.', 'Argent'],
  ['Je réussis dans la vie.', 'Réussite'],
  ['Je suis en paix avec moi-même.', 'Paix intérieure'],
  ['Mon corps est mon allié.', 'Santé'],
  ['Je suis digne de tout ce que je désire.', 'Moi'],
  ['L\'argent vient à moi de façon fluide et joyeuse.', 'Argent'],
  ['Je gagne bien ma vie en faisant ce que j\'aime.', 'Argent'],
  ['Chaque jour, je progresse un peu plus.', 'Réussite'],
  ['Je mène mes projets jusqu\'au bout.', 'Réussite'],
  ['Je suis entourée de personnes qui m\'aiment.', 'Amour'],
  ['J\'ai trouvé mon âme sœur.', 'Amour'],
  ['Je prends soin de mon corps avec douceur.', 'Santé'],
  ['Je dors bien et je me réveille pleine d\'énergie.', 'Santé'],
  ['Ma famille est une source de joie.', 'Famille'],
  ['Je crée un foyer chaleureux et plein d\'amour.', 'Famille'],
  ['Je respire, et tout va bien.', 'Paix intérieure'],
  ['Je lâche ce que je ne peux pas contrôler.', 'Paix intérieure'],
  ['J\'ai confiance en moi.', 'Moi'],
  ['Ma lumière inspire les autres.', 'Moi'],
  ['Je suis fière du chemin parcouru.', 'Réussite']
];

// Citations douces : [texte, auteur]
const QUOTES = [
  ['Au milieu de l\'hiver, j\'ai découvert en moi un invincible été.', 'Albert Camus'],
  ['On ne voit bien qu\'avec le cœur. L\'essentiel est invisible pour les yeux.', 'Antoine de Saint-Exupéry'],
  ['Ce n\'est pas parce que les choses sont difficiles que nous n\'osons pas, c\'est parce que nous n\'osons pas qu\'elles sont difficiles.', 'Sénèque'],
  ['J\'ai décidé d\'être heureux parce que c\'est bon pour la santé.', 'Voltaire'],
  ['Soyons reconnaissants aux personnes qui nous donnent du bonheur ; elles sont les charmants jardiniers par qui nos âmes sont fleuries.', 'Marcel Proust'],
  ['Un voyage de mille lieues commence toujours par un premier pas.', 'Lao Tseu'],
  ['Peu importe la lenteur à laquelle tu avances, du moment que tu ne t\'arrêtes pas.', 'Confucius'],
  ['Dans la vie, rien n\'est à craindre, tout est à comprendre.', 'Marie Curie'],
  ['Ce que tu cherches te cherche aussi.', 'Rûmî'],
  ['Ce ne sont pas les choses qui nous troublent, mais les jugements que nous portons sur les choses.', 'Épictète'],
  ['Quelle merveilleuse vie j\'ai eue ! J\'aurais seulement souhaité m\'en rendre compte plus tôt.', 'Colette'],
  ['Le bonheur dépend de nous.', 'Aristote'],
  ['Sois le changement que tu veux voir dans le monde.', 'Gandhi'],
  ['Pense à toute la beauté encore présente autour de toi et sois heureuse.', 'Anne Frank'],
  ['Il faudrait essayer d\'être heureux, ne serait-ce que pour donner l\'exemple.', 'Jacques Prévert'],
  ['Il n\'y a qu\'un bonheur dans la vie, c\'est d\'aimer et d\'être aimé.', 'George Sand'],
  ['La vie, c\'est comme une bicyclette, il faut avancer pour ne pas perdre l\'équilibre.', 'Albert Einstein'],
  ['Cela semble toujours impossible, jusqu\'à ce qu\'on le fasse.', 'Nelson Mandela'],
  ['Des pieds, pourquoi en voudrais-je si j\'ai des ailes pour voler ?', 'Frida Kahlo'],
  ['Personne ne peut te faire sentir inférieure sans ton consentement.', 'Eleanor Roosevelt'],
  ['Notre vie est ce que nos pensées en font.', 'Marc Aurèle'],
  ['Rien n\'est permanent, sauf le changement.', 'Héraclite'],
  ['Même la nuit la plus sombre prendra fin, et le soleil se lèvera.', 'Victor Hugo'],
  ['Le bonheur est parfois caché dans l\'inconnu.', 'Victor Hugo'],
  ['Rien n\'est impossible : le mot lui-même dit « I\'m possible ».', 'Audrey Hepburn'],
  ['Fais de ta vie un rêve, et d\'un rêve, une réalité.', 'Antoine de Saint-Exupéry'],
  ['Quand on veut une chose, tout l\'Univers conspire à nous permettre de réaliser notre rêve.', 'Paulo Coelho'],
  ['Tu n\'as pas besoin d\'être parfaite pour être précieuse.', 'Luciole'],
  ['Les petites lumières finissent toujours par éclairer la nuit.', 'Luciole'],
  ['Ralentir, c\'est aussi avancer.', 'Luciole'],
  ['Tu as le droit de te reposer sans l\'avoir mérité.', 'Luciole'],
  ['Ce que tu ressens est valable. Ce que tu es, est précieux.', 'Luciole'],
  ['Une journée difficile n\'est pas une vie difficile.', 'Luciole'],
  ['Sois aussi douce avec toi qu\'avec ta meilleure amie.', 'Luciole'],
  ['Chaque petit pas compte, même ceux que personne ne voit.', 'Luciole'],
  ['Tu as déjà survécu à toutes tes pires journées.', 'Luciole'],
  ['La gratitude transforme ce que tu as en suffisance.', 'Luciole'],
  ['Prends le temps de remarquer ce qui va bien.', 'Luciole'],
  ['Tu es en train de devenir quelqu\'un que tu vas adorer.', 'Luciole'],
  ['Les fleurs ne se pressent pas pour éclore.', 'Luciole'],
  ['Ton rythme est le bon rythme.', 'Luciole'],
  ['Aujourd\'hui compte, même s\'il est calme.', 'Luciole'],
  ['Il y a de la lumière dans chaque journée, parfois juste plus petite.', 'Luciole'],
  ['Respire. Tu es ici, et c\'est suffisant.', 'Luciole'],
  ['La douceur est une force.', 'Luciole'],
  ['Tu n\'es pas en retard sur ta propre vie.', 'Luciole'],
  ['Les beaux souvenirs sont des lanternes pour les jours gris.', 'Luciole'],
  ['Tu peux recommencer à n\'importe quel moment de la journée.', 'Luciole'],
  ['Ce que tu arroses grandit.', 'Luciole'],
  ['Tu mérites la même patience que tu offres aux autres.', 'Luciole'],
  ['Le calme aussi est une victoire.', 'Luciole'],
  ['Tu es plus forte que tu ne le crois, et plus aimée que tu ne le sais.', 'Luciole'],
  ['Laisse entrer la joie, même par la petite porte.', 'Luciole'],
  ['Il n\'y a pas de petite gratitude.', 'Luciole'],
  ['Ta sensibilité est un cadeau, pas une faiblesse.', 'Luciole'],
  ['Demain est une page blanche, et tu tiens le crayon.', 'Luciole'],
  ['Tu as le droit de briller sans t\'excuser.', 'Luciole'],
  ['Ce qui est pour toi trouvera toujours son chemin jusqu\'à toi.', 'Luciole'],
  ['Les nuages passent, le ciel reste.', 'Luciole'],
  ['Chaque lumière que tu gardes rend ton bocal plus beau.', 'Luciole']
];

// Échelle d'humeur : 0 = journée lumineuse … 4 = journée difficile
const MOODS = [
  { label: 'Lumineuse', color: '#8fbf9a' },
  { label: 'Douce',     color: '#b5d6a7' },
  { label: 'Calme',     color: '#e6d29a' },
  { label: 'Lourde',    color: '#f0b48f' },
  { label: 'Difficile', color: '#d99a9a' }
];
