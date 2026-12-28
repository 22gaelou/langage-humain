# Spécification Officielle & Cahier des Charges — Langage Humain (`.lh`) v1.0

Ce document est la **référence unique** du **Langage Humain** (extension de fichier **`.lh`**).
Il est conçu pour être donné tel quel à une IA dans VS Code afin qu'elle :
1. **Conçoive et code le langage du début à la fin** (extension VS Code, coloration syntaxique, analyseur lexical avec lignes sinusoïdales rouges, et exécuteur).
2. **Utilise et teste le langage** en générant des fichiers `.lh` valides et exécutables.

---

## 1. Vision du Langage Humain (`.lh`)

Le **Langage Humain (`.lh`)** est un DSL (*Domain-Specific Language*) inspiré de la structure arborescente de **Dart / Flutter**.
Son but est de permettre dans **un seul et même fichier** :
- De **lire un cours** de façon claire et structurée comme du texte humain.
- D'**écrire et exécuter des calculs ou vérifications** directement à l'intérieur du cours.
- De **détecter immédiatement les fautes de frappe** via un **analyseur lexical** qui affiche des **lignes sinusoïdales rouges** sous les mots mal écrits ou inconnus.

---

## 2. Syntaxe officielle & Exemple de référence

Un fichier `.lh` est un arbre de **blocs imbriqués** : chaque bloc s'écrit `NomDuBloc( ... )` et contient des propriétés nommées `propriete: valeur,`.

```dart
Cours(
  titre: 'Bloc 1 : Numération & Les 4 Opérations Fondamentales',
  niveau: 'CP1 — CM2',
  role: 'Quantifier, regrouper, retirer, démultiplier et répartir.',
  sections: [
    ModeleMental(
      concept: 'Droite numérique continue',
      addition: 'Déplacement vers la droite (+)',
      soustraction: 'Déplacement vers la gauche (-)',
      multiplication: 'Étirement d\'un facteur k',
      division: 'Découpage équitable avec reste',
    ), // ModeleMental

    Calcul(
      nom: 'verrou_bilan',
      initial: 3450,
      extrait_A: 1280,
      extrait_B: 895,
      renfort: 450,
    ), // Calcul

    Verification(
      formule: 'A = (B × Q) + R',
      condition: '0 ≤ R < B',
    ), // Verification
  ],
); // Cours
```

---

## 3. Grammaire officielle (Lexer & Parser)

### 3.1 Blocs autorisés (`VALID_CLASSES`)
| Bloc | Rôle |
| :--- | :--- |
| `Cours` | Racine du document de cours |
| `ModeleMental` | Intuition et représentation mentale d'un concept |
| `Calcul` | Bloc contenant des variables numériques exécutables |
| `Verification` | Règle ou égalité mathématique de contrôle |

### 3.2 Propriétés autorisées (`VALID_PROPS`)
- **`Cours`** : `titre`, `niveau`, `role`, `sections`
- **`ModeleMental`** : `concept`, `addition`, `soustraction`, `multiplication`, `division`
- **`Calcul`** : `nom`, `initial`, `extrait_A`, `extrait_B`, `renfort`, `resultat`
- **`Verification`** : `formule`, `condition`

### 3.3 Règles lexicales (Tokens)
- **Chaînes** : délimitées par des guillemets simples `'...'` (échappement `\'` autorisé).
- **Nombres** : entiers ou décimaux (`3450`, `3.14`, `-5`).
- **Commentaires** : `// ...` jusqu'à la fin de la ligne (utilisés pour fermer visuellement les blocs : `), // Calcul`).
- **Ponctuation** : `(`, `)`, `[`, `]`, `,`, `:`, `;`.

---

## 4. Analyseur Lexical (Lignes sinusoïdales rouges)

L'analyseur lexical doit parcourir chaque ligne du fichier `.lh` en temps réel et signaler toute erreur par une **ligne sinusoïdale rouge** (`DiagnosticSeverity.Error` dans VS Code / `text-decoration: underline wavy #ff4d4f` dans un éditeur web) :

1. **Bloc mal écrit / inconnu** : tout identifiant suivi de `(` qui n'est pas dans `VALID_CLASSES` (ex. `Cour(` au lieu de `Cours(`).
2. **Propriété mal écrite / inconnue** : tout identifiant suivi de `:` qui n'est pas dans `VALID_PROPS`.
3. **Chaîne non fermée** : guillemet simple `'` ouvrant sans fermeture sur la même ligne.
4. **Parenthèses ou crochets déséquilibrés** : `(` sans `)` ou `[` sans `]`.
5. **Jeton inattendu** : tout mot isolé hors commentaire et hors chaîne qui ne correspond à aucune règle valide.

---

## 5. Colorimétrie officielle (Thème sombre façon Flutter)

| Élément | Couleur hex |
| :--- | :--- |
| Fond éditeur | `#050505` |
| Fond panneaux / barres | `#0a0a0a` |
| Bordures | `#262626` |
| Lignes guides d'arbre | `#3a3a3a` |
| Blocs / Classes (`Cours`, `Calcul`...) | `#ffd54f` (jaune doré) |
| Chaînes `'...'` | `#9ccc9c` (vert menthe) |
| Nombres | `#f4a261` (orange pêche) |
| Propriétés (`titre:`, `initial:`...) | `#e6e6e6` (blanc cassé) |
| Ponctuation (`()[]`, `:`) | `#b388ff` (violet clair) |
| Commentaires `//` | `#6e7681` (gris discret) |
| Action Exécuter | `#64b5f6` (bleu) |

---

## 6. Plan d'implémentation demandé à l'IA (de A à Z)

Pour créer et tester le langage `.lh` dans VS Code, réalise les étapes suivantes dans l'ordre :

1. **Structure de l'extension VS Code** :
   - Crée `package.json` déclarant le langage `langage-humain` pour l'extension `.lh`, le fichier de configuration, la grammaire TextMate et la commande `langageHumain.executer`.
   - Crée `language-configuration.json` (commentaires `//`, paires `()`, `[]`, `''`).
2. **Coloration syntaxique** :
   - Crée `syntaxes/lh.tmLanguage.json` respectant la grammaire de la section 3 et la colorimétrie de la section 5.
3. **Analyseur lexical (Diagnostics VS Code)** :
   - Dans `src/lexer.ts`, implémente le lexer qui renvoie la liste des erreurs `{ line, startCol, endCol, message }`.
   - Branche-le dans `src/extension.ts` via `vscode.languages.createDiagnosticCollection('lh')` pour afficher les **lignes sinusoïdales rouges** à chaque modification du fichier `.lh`.
4. **Exécuteur de blocs `Calcul(...)`** :
   - Dans `src/runner.ts`, lis les blocs `Calcul(...)` (si 0 erreur lexicale), calcule les opérations (ex. `total_retire = extrait_A + extrait_B`, `reste = initial - total_retire + renfort`) et affiche le résultat dans un canal Output VS Code nommé `Langage Humain (.lh)`.
5. **Tests finaux (à exécuter avant de conclure)** :
   - Crée un fichier de test `exemples/bloc_01_numeration.lh` reprenant l'exemple de la section 2.
   - Vérifie le cas **valide** (0 erreur, exécution OK).
   - Vérifie le cas **invalide** (ex. remplacer `Cours(` par `Cour(` → la ligne sinusoïdale rouge apparaît bien sous `Cour` et l'exécution est bloquée).

---

## 7. Consigne d'utilisation après création

Une fois l'extension testée et fonctionnelle, utilise uniquement la syntaxe `.lh` définie dans ce document pour créer de nouveaux cours. Indente toujours sur **2 espaces**, ajoute le commentaire de fermeture `), // NomDuBloc`, et mets à jour ce fichier **`LANGAGE_HUMAIN.md`** avant d'introduire tout nouveau mot-clé.