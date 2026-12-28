import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { executeDocument } from "../runner.js";

const cycle1 = `definir RegistrePosition(
  milliards: 0,
  millions: 0,
  milliers: 0,
  centaines: 0,
  dizaines: 0,
  unites: 0,
) {
  valeur: (milliers * 1000) + (centaines * 100) + (dizaines * 10) + unites,
} // RegistrePosition

definir DivisionEuclidienne(dividende, diviseur) {
  quotient: dividende ~/ diviseur,
  reste: dividende % diviseur,
  valide: dividende == (diviseur * quotient) + reste,
} // DivisionEuclidienne
`;

test("charge les blocs depuis une bibliothèque importée", () => {
  const text = `importer 'stdlib/cycle1_primaire.lh';

Bloc(
  id: 'bloc_01',
  titre: 'Numération',
  contenu: [
    RegistrePosition(
      centaines: 8,
      dizaines: 45,
      unites: 12,
    ), // RegistrePosition
    DivisionEuclidienne(
      dividende: 1425,
      diviseur: 80,
    ), // DivisionEuclidienne
  ],
); // Bloc
`;

  const report = executeDocument(
    text,
    (path) => path === "stdlib/cycle1_primaire.lh" ? cycle1 : undefined,
  );

  assert.equal(report.customResults.length, 2);
  assert.equal(report.customResults[0]?.variables["valeur"], 1262);
  assert.equal(report.customResults[1]?.variables["quotient"], 17);
  assert.equal(report.customResults[1]?.variables["reste"], 65);
  assert.equal(report.customResults[1]?.variables["valide"], true);
});

test("bloque l'exécution sur un import introuvable", () => {
  const text = `importer 'stdlib/manquant.lh';
Bloc(
  id: 'bloc',
); // Bloc
`;

  assert.throws(() => executeDocument(text), /Import introuvable/);
});

test("bloque une variable non définie", () => {
  const text = `Bloc(
  id: 'variables',
  contenu: [
    Calcul(
      resultat: inconnu + 1,
    ), // Calcul
  ],
); // Bloc
`;

  assert.throws(() => executeDocument(text), /Variable non définie 'inconnu'/);
});

test("charge la bibliothèque Cycle 1 complète depuis l'exemple", () => {
  const example = readFileSync("exemples/bloc_01_numeration.lh", "utf8");
  const cycle1 = readFileSync("stdlib/cycle1_primaire.lh", "utf8");
  const illustrations = readFileSync("stdlib/illustrations.lh", "utf8");

  const report = executeDocument(
    example,
    (path) => path === "stdlib/cycle1_primaire.lh" ? cycle1 : undefined,
  );

  assert.equal(report.customResults.length, 2);
  assert.equal(report.customResults[0]?.variables["valeur"], 1262);
  assert.equal(report.customResults[1]?.variables["quotient"], 17);
  assert.equal(report.customResults[1]?.variables["reste"], 65);
  assert.equal(report.customResults[1]?.variables["valide"], true);
});

test("exécute les 18 outils du Cycle 1", () => {
  const cycle1 = readFileSync("stdlib/cycle1_primaire.lh", "utf8");
  const text = `importer 'stdlib/cycle1_primaire.lh';
Bloc(
  id: 'outils',
  contenu: [
    Addition(a: 3, b: 4),
    Soustraction(total: 10, retire: 5),
    Multiplication(facteur: 3, repetitions: 4),
    RegistrePosition(centaines: 8, dizaines: 45, unites: 12),
    DivisionEuclidienne(dividende: 1425, diviseur: 80),
    NombreDecimal(entier: 12, dixiemes: 7, centiemes: 5, milliemes: 0),
    Fraction(numerateur: 3, denominateur: 4),
    RegleDeTrois(reference_a: 4, valeur_a: 600, cible_b: 6),
    Pourcentage(montant: 25000, taux_pourcent: 20),
    ConversionLongueur(valeur_metres: 1500),
    ConversionMasse(valeur_grammes: 2500),
    ConversionCapacite(valeur_litres: 5),
    Duree(heures: 1, minutes: 30, secondes: 0),
    Rectangle(longueur: 12, largeur: 8),
    Carre(cote: 6),
    Cercle(rayon: 5),
    PaveDroit(longueur: 5, largeur: 3, hauteur: 4),
    Cube(arete: 3),
  ],
); // Bloc
`;

  const report = executeDocument(
    text,
    (path) => path === "stdlib/cycle1_primaire.lh" ? cycle1 : undefined,
  );
  const results = new Map(
    report.customResults.map((result) => [result.nom, result.variables]),
  );

  assert.equal(report.customResults.length, 18);
  assert.equal(results.get("Addition")?.["somme"], 7);
  assert.equal(results.get("Soustraction")?.["reste"], 5);
  assert.equal(results.get("Multiplication")?.["produit"], 12);
  assert.equal(results.get("RegistrePosition")?.["valeur"], 1262);
  assert.equal(results.get("DivisionEuclidienne")?.["quotient"], 17);
  assert.equal(results.get("DivisionEuclidienne")?.["reste"], 65);
  assert.equal(results.get("DivisionEuclidienne")?.["valide"], true);
  assert.equal(results.get("NombreDecimal")?.["valeur"], 12.75);
  assert.equal(results.get("Fraction")?.["valeur_decimale"], 0.75);
  assert.equal(results.get("RegleDeTrois")?.["resultat_b"], 900);
  assert.equal(results.get("Pourcentage")?.["part"], 5000);
  assert.equal(results.get("ConversionLongueur")?.["km"], 1.5);
  assert.equal(results.get("ConversionMasse")?.["kg"], 2.5);
  assert.equal(results.get("ConversionCapacite")?.["L"], 5);
  assert.equal(results.get("Duree")?.["total_secondes"], 5400);
  assert.equal(results.get("Rectangle")?.["aire"], 96);
  assert.equal(results.get("Carre")?.["aire"], 36);
  assert.equal(results.get("Cercle")?.["aire"], 78.53975);
  assert.equal(results.get("PaveDroit")?.["volume_dm3"], 60);
  assert.equal(results.get("Cube")?.["volume_dm3"], 27);
});

test("charge un exercice importé depuis un autre fichier", () => {
  const exerciseFile = readFileSync(
    "exercices/cycle1/bloc_01_exercices.lh",
    "utf8",
  );
  const cycle1 = readFileSync("stdlib/cycle1_primaire.lh", "utf8");
  const illustrations = readFileSync("stdlib/illustrations.lh", "utf8");
  const resolution = readFileSync(
    "solutions/cycle1/bloc_01_exercice_01_resolution.lh",
    "utf8",
  );
  const resolver = (path: string): string | undefined => {
    if (path === "exercices/cycle1/bloc_01_exercices.lh") {
      return exerciseFile;
    }
    if (path === "stdlib/cycle1_primaire.lh") {
      return cycle1;
    }
    if (path === "stdlib/illustrations.lh") {
      return illustrations;
    }
    return undefined;
  };

  const report = executeDocument(resolution, resolver);

  assert.equal(report.customResults.length, 3);
  assert.equal(report.customResults[0]?.nom, "Exercice_01");
  assert.equal(report.customResults[1]?.nom, "DivisionEuclidienne");
  assert.equal(report.customResults[1]?.variables["quotient"], 1);
  assert.equal(report.customResults[1]?.variables["reste"], 45);
  assert.equal(report.verifications[0]?.ok, false);
  assert.equal(report.customResults[2]?.nom, "Illustration");
  assert.equal(report.customResults[2]?.variables["type"], "question");
});

test("affiche une valeur et une chaîne interpolée", () => {
  const text = `Bloc(
  id: 'affichage',
  contenu: [
    Calcul(
      quotient: 17,
      reste: 65,
    ), // Calcul
    Afficher(
      valeur: quotient,
    ), // Afficher
    Afficher(
      texte: 'Quotient = $quotient, reste = $reste',
    ), // Afficher
  ],
); // Bloc
`;

  const report = executeDocument(text);

  assert.deepEqual(report.outputs, [
    "17",
    "Quotient = 17, reste = 65",
  ]);
});

test("charge le cours Bloc 1 séparé de la bibliothèque", () => {
  const course = readFileSync("cours/cycle1/bloc_01_cours.lh", "utf8");
  const cycle1 = readFileSync("stdlib/cycle1_primaire.lh", "utf8");
  const illustrations = readFileSync("stdlib/illustrations.lh", "utf8");
  const parameters = readFileSync(
    "config/cycle1/bloc_01_parametres.lh",
    "utf8",
  );

  const report = executeDocument(
    course,
    (path) => {
      if (path === "stdlib/cycle1_primaire.lh") {
        return cycle1;
      }
      if (path === "stdlib/illustrations.lh") {
        return illustrations;
      }
      if (path === "config/cycle1/bloc_01_parametres.lh") {
        return parameters;
      }
      return undefined;
    },
  );

  assert.ok(report.customResults.some((result) => result.nom === "Theme"));
  assert.ok(report.customResults.some((result) => result.nom === "Lecon"));
  assert.ok(report.customResults.some((result) => result.nom === "Section"));
  assert.ok(
    report.customResults.some(
      (result) => result.nom === "DivisionEuclidienne",
    ),
  );
  assert.ok(
    report.customResults.some((result) => result.nom === "Illustration"),
  );
});
