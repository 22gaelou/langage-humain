export interface KeywordDocumentation {
  label: string;
  detail: string;
  documentation: string;
  kind: "block" | "property" | "keyword";
}

const CORE_BLOCKS: Record<string, KeywordDocumentation> = {
  Cursus: {
    label: "Cursus",
    detail: "Bloc racine d'un parcours scientifique.",
    documentation:
      "Regroupe les blocs d'un cursus complet. Utilisez `id`, `titre`, `niveau`, `matiere` et `blocs`.",
    kind: "block",
  },
  Bloc: {
    label: "Bloc",
    detail: "Unité thématique d'un cursus.",
    documentation:
      "Regroupe le contenu pédagogique ou calculatoire d'une unité. Utilisez `id`, `titre`, `niveau`, `matiere` et `contenu`.",
    kind: "block",
  },
  Definition: {
    label: "Definition",
    detail: "Déclaration d'une définition scientifique.",
    documentation: "Déclare une définition nommée avec une expression associée.",
    kind: "block",
  },
  Calcul: {
    label: "Calcul",
    detail: "Bloc exécutable contenant des variables.",
    documentation:
      "Déclare des variables numériques ou des expressions dynamiques. Les variables peuvent être utilisées par les blocs suivants.",
    kind: "block",
  },
  Afficher: {
    label: "Afficher",
    detail: "Affiche une valeur ou une chaîne dans le canal Output.",
    documentation:
      "Utilisez `Afficher(valeur: quotient)` pour afficher une variable, ou `Afficher(texte: 'Résultat = $quotient')` pour afficher une chaîne interpolée.",
    kind: "block",
  },
  Verification: {
    label: "Verification",
    detail: "Assertion mathématique ou physique.",
    documentation:
      "Teste une règle avec `regle`, puis affiche `message_ok` ou `message_erreur`.",
    kind: "block",
  },
  Si: {
    label: "Si",
    detail: "Contrôle de flux conditionnel.",
    documentation:
      "Exécute `alors` lorsque `condition` est vraie, sinon exécute `sinon`.",
    kind: "block",
  },
  Repeter: {
    label: "Repeter",
    detail: "Boucle répétant un bloc.",
    documentation:
      "Répète le contenu de `faire` un nombre de fois indiqué par `nombre`.",
    kind: "block",
  },
};

const CYCLE1_BLOCKS: Record<string, KeywordDocumentation> = {
  RegistrePosition: {
    label: "RegistrePosition",
    detail: "Convertit les rangs décimaux en une valeur.",
    documentation:
      "Regroupe les rangs `milliards`, `millions`, `milliers`, `centaines`, `dizaines` et `unites`.",
    kind: "block",
  },
  Addition: {
    label: "Addition",
    detail: "Additionne deux quantités.",
    documentation: "Calcule `somme` à partir des valeurs `a` et `b`.",
    kind: "block",
  },
  Soustraction: {
    label: "Soustraction",
    detail: "Calcule un reste ou un écart.",
    documentation: "Calcule `reste` avec `total - retire`.",
    kind: "block",
  },
  Multiplication: {
    label: "Multiplication",
    detail: "Répète ou agrandit une quantité.",
    documentation: "Calcule `produit` avec `facteur * repetitions`.",
    kind: "block",
  },
  DivisionEuclidienne: {
    label: "DivisionEuclidienne",
    detail: "Divise avec quotient entier et reste.",
    documentation:
      "Calcule `quotient` avec `~/`, `reste` avec `%`, puis vérifie l'égalité.",
    kind: "block",
  },
  NombreDecimal: {
    label: "NombreDecimal",
    detail: "Construit un nombre décimal.",
    documentation:
      "Combine une partie entière avec les dixièmes, centièmes et millièmes.",
    kind: "block",
  },
  Fraction: {
    label: "Fraction",
    detail: "Représente une fraction.",
    documentation:
      "Calcule sa valeur décimale et indique si elle est supérieure à 1.",
    kind: "block",
  },
  RegleDeTrois: {
    label: "RegleDeTrois",
    detail: "Résout une proportion.",
    documentation:
      "Passe par la valeur unitaire pour calculer une valeur cible.",
    kind: "block",
  },
  Pourcentage: {
    label: "Pourcentage",
    detail: "Calcule une part en pourcentage.",
    documentation: "Calcule `part` et `reste` à partir d'un montant et d'un taux.",
    kind: "block",
  },
  ConversionLongueur: {
    label: "ConversionLongueur",
    detail: "Convertit une longueur en mètres.",
    documentation: "Produit les valeurs mm, cm, dm, m, dam, hm et km.",
    kind: "block",
  },
  ConversionMasse: {
    label: "ConversionMasse",
    detail: "Convertit une masse en grammes.",
    documentation: "Produit les valeurs mg, g, kg, q et t.",
    kind: "block",
  },
  ConversionCapacite: {
    label: "ConversionCapacite",
    detail: "Convertit une capacité en litres.",
    documentation: "Produit les valeurs ml, cl, dl, L et hl.",
    kind: "block",
  },
  Duree: {
    label: "Duree",
    detail: "Convertit une durée.",
    documentation:
      "Calcule le total en secondes et en minutes à partir des heures, minutes et secondes.",
    kind: "block",
  },
  Rectangle: {
    label: "Rectangle",
    detail: "Calcule périmètre et aire d'un rectangle.",
    documentation: "Utilise `longueur` et `largeur`.",
    kind: "block",
  },
  Carre: {
    label: "Carre",
    detail: "Calcule périmètre et aire d'un carré.",
    documentation: "Utilise la propriété `cote`.",
    kind: "block",
  },
  Cercle: {
    label: "Cercle",
    detail: "Calcule diamètre, périmètre et aire.",
    documentation: "Utilise `rayon` et, optionnellement, `pi`.",
    kind: "block",
  },
  PaveDroit: {
    label: "PaveDroit",
    detail: "Calcule le volume d'un pavé droit.",
    documentation: "Utilise `longueur`, `largeur` et `hauteur`.",
    kind: "block",
  },
  Cube: {
    label: "Cube",
    detail: "Calcule le volume d'un cube.",
    documentation: "Utilise la propriété `arete`.",
    kind: "block",
  },
  Theme: {
    label: "Theme",
    detail: "Thème pédagogique d'un cursus.",
    documentation: "Regroupe les leçons d'un thème avec `id`, `titre` et `lecons`.",
    kind: "block",
  },
  Lecon: {
    label: "Lecon",
    detail: "Leçon structurée d'un thème.",
    documentation:
      "Décrit une leçon avec `numero`, `titre`, `situation` et `sections`.",
    kind: "block",
  },
  Section: {
    label: "Section",
    detail: "Section de contenu d'une leçon.",
    documentation: "Regroupe des points pédagogiques avec `titre` et `points`.",
    kind: "block",
  },
};

const KEYWORD_DOCS: Record<string, KeywordDocumentation> = {
  importer: {
    label: "importer",
    detail: "Importe une bibliothèque .lh.",
    documentation:
      "Charge les blocs déclarés par une bibliothèque, par exemple `importer 'stdlib/cycle1_primaire.lh';`.",
    kind: "keyword",
  },
  definir: {
    label: "definir",
    detail: "Déclare un bloc réutilisable.",
    documentation:
      "Définit un nouveau bloc avec des paramètres et des propriétés exécutables.",
    kind: "keyword",
  },
};

const ILLUSTRATION_BLOCKS: Record<string, KeywordDocumentation> = {
  Illustration: {
    label: "Illustration",
    detail: "Affiche une illustration pédagogique réutilisable.",
    documentation:
      "Types disponibles : `tableau`, `fraction`, `droite_numerique`, `rectangle`, `cercle` et `question`. Utilisez les propriétés adaptées au type.",
    kind: "block",
  },
};

const PROPERTY_DOCS: Record<string, string> = {
  id: "Identifiant unique du bloc.",
  titre: "Titre lisible du bloc.",
  type: "Type d'illustration, par exemple 'tableau'.",
  valeur: "Valeur à afficher ou à calculer.",
  texte: "Texte à afficher, avec interpolation `$variable` possible.",
  colonnes: "Liste des titres de colonnes.",
  lignes: "Liste des lignes de données.",
  interactive: "Active une interaction dans le panneau HTML.",
  consigne: "Consigne affichée à l'élève.",
  champs: "Noms des champs de réponse.",
  reponses_attendues: "Réponses attendues dans le même ordre que les champs.",
  message_ok: "Message affiché lorsque la réponse est correcte.",
  message_erreur: "Message affiché lorsque la réponse est incorrecte.",
  indice: "Indice facultatif pour guider l'élève.",
  minimum: "Borne minimale d'une droite numérique.",
  maximum: "Borne maximale d'une droite numérique.",
  niveau: "Niveau scolaire ou universitaire.",
  matiere: "Matière concernée.",
  version: "Version de la bibliothèque ou du cursus.",
  blocs: "Liste des blocs composant le cursus.",
  themes: "Liste des thèmes du cursus.",
  contenu: "Liste des éléments contenus dans le bloc.",
  nom: "Nom de la variable ou du bloc.",
  expression: "Expression associée à une définition.",
  regle: "Condition logique à vérifier.",
  condition: "Condition du contrôle Si.",
  alors: "Bloc exécuté lorsque la condition est vraie.",
  sinon: "Bloc exécuté lorsque la condition est fausse.",
  nombre: "Nombre de répétitions.",
  faire: "Contenu exécuté par Repeter.",
  millions: "Nombre de millions.",
  milliers: "Nombre de milliers.",
  centaines: "Nombre de centaines.",
  dizaines: "Nombre de dizaines.",
  unites: "Nombre d'unités.",
  a: "Première valeur.",
  b: "Deuxième valeur.",
  total: "Valeur totale avant retrait.",
  retire: "Quantité retirée.",
  facteur: "Facteur multiplicatif.",
  repetitions: "Nombre de répétitions.",
  dividende: "Valeur à diviser.",
  diviseur: "Valeur divisant le dividende.",
  entier: "Partie entière d'un nombre décimal.",
  dixiemes: "Nombre de dixièmes.",
  centiemes: "Nombre de centièmes.",
  milliemes: "Nombre de millièmes.",
  numerateur: "Nombre situé au-dessus de la barre de fraction.",
  denominateur: "Nombre situé sous la barre de fraction.",
  reference_a: "Valeur de référence.",
  valeur_a: "Valeur correspondant à la référence.",
  cible_b: "Valeur cible à calculer.",
  montant: "Montant initial.",
  taux_pourcent: "Taux exprimé en pourcentage.",
  valeur_metres: "Valeur exprimée en mètres.",
  valeur_grammes: "Valeur exprimée en grammes.",
  valeur_litres: "Valeur exprimée en litres.",
  heures: "Nombre d'heures.",
  minutes: "Nombre de minutes.",
  secondes: "Nombre de secondes.",
  longueur: "Longueur d'une figure.",
  largeur: "Largeur d'une figure.",
  cote: "Longueur du côté d'un carré.",
  rayon: "Rayon d'un cercle.",
  pi: "Valeur approximative de pi.",
  hauteur: "Hauteur d'une figure ou d'un solide.",
  arete: "Longueur de l'arête d'un cube.",
  lecons: "Liste des leçons du thème.",
  numero: "Numéro d'ordre.",
  situation: "Situation concrète présentée.",
  sections: "Sections pédagogiques de la leçon.",
  points: "Points détaillés de la section.",
};

export const BLOCK_PROPERTIES: Record<string, readonly string[]> = {
  Cursus: ["id", "titre", "niveau", "matiere", "version", "blocs", "themes"],
  Bloc: ["id", "titre", "niveau", "matiere", "contenu"],
  Definition: ["nom", "expression"],
  Calcul: ["nom"],
  Afficher: ["valeur", "texte"],
  Verification: ["regle", "message_ok", "message_erreur"],
  Si: ["condition", "alors", "sinon"],
  Repeter: ["nombre", "faire"],
  RegistrePosition: [
    "milliards",
    "millions",
    "milliers",
    "centaines",
    "dizaines",
    "unites",
  ],
  Addition: ["a", "b"],
  Soustraction: ["total", "retire"],
  Multiplication: ["facteur", "repetitions"],
  DivisionEuclidienne: ["dividende", "diviseur"],
  NombreDecimal: ["entier", "dixiemes", "centiemes", "milliemes"],
  Fraction: ["numerateur", "denominateur"],
  RegleDeTrois: ["reference_a", "valeur_a", "cible_b"],
  Pourcentage: ["montant", "taux_pourcent"],
  ConversionLongueur: ["valeur_metres"],
  ConversionMasse: ["valeur_grammes"],
  ConversionCapacite: ["valeur_litres"],
  Duree: ["heures", "minutes", "secondes"],
  Rectangle: ["longueur", "largeur"],
  Carre: ["cote"],
  Cercle: ["rayon", "pi"],
  PaveDroit: ["longueur", "largeur", "hauteur"],
  Cube: ["arete"],
  Theme: ["id", "titre", "lecons"],
  Lecon: ["numero", "titre", "situation", "sections"],
  Section: ["titre", "points"],
  Illustration: [
    "type",
    "titre",
    "colonnes",
    "lignes",
    "numerateur",
    "denominateur",
    "minimum",
    "maximum",
    "valeur",
    "largeur",
    "hauteur",
    "rayon",
    "interactive",
    "consigne",
    "champs",
    "reponses_attendues",
    "message_ok",
    "message_erreur",
    "indice",
  ],
};

export function getKeywordDocumentation(
  word: string,
): KeywordDocumentation | undefined {
  const block = CORE_BLOCKS[word] ?? CYCLE1_BLOCKS[word];
  if (block !== undefined) {
    return block;
  }
  const illustration = ILLUSTRATION_BLOCKS[word];
  if (illustration !== undefined) {
    return illustration;
  }
  const keyword = KEYWORD_DOCS[word];
  if (keyword !== undefined) {
    return keyword;
  }
  const property = PROPERTY_DOCS[word];
  if (property !== undefined) {
    return {
      label: word,
      detail: "Propriété .lh",
      documentation: property,
      kind: "property",
    };
  }
  return undefined;
}

export function getCoreBlockNames(): string[] {
  return Object.keys(CORE_BLOCKS);
}

export function getCycle1BlockNames(): string[] {
  return Object.keys(CYCLE1_BLOCKS);
}

export function getIllustrationBlockNames(): string[] {
  return Object.keys(ILLUSTRATION_BLOCKS);
}
