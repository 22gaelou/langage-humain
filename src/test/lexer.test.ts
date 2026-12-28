import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { analyze } from "../lexer.js";

test("analyse un fichier .lh v4 valide sans erreur", () => {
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
  ],
); // Bloc
`;
  const cycle1 = `definir RegistrePosition(
  milliers,
  centaines,
  dizaines,
  unites,
) {
  valeur: (milliers * 1000) + (centaines * 100) + (dizaines * 10) + unites,
} // RegistrePosition
`;

  assert.deepEqual(
    analyze(text, (path) => path === "stdlib/cycle1_primaire.lh" ? cycle1 : undefined),
    [],
  );
});

test("signale un bloc inconnu sous le mot Blocc", () => {
  const errors = analyze("Blocc(\n);");

  assert.equal(errors.length, 1);
  assert.equal(errors[0]?.line, 0);
  assert.equal(errors[0]?.startCol, 0);
  assert.equal(errors[0]?.endCol, 5);
  assert.match(errors[0]?.message ?? "", /Bloc inconnu/);
});

test("analyse la bibliothèque Cycle 1 complète en mode bibliothèque", () => {
  const cycle1 = readFileSync("stdlib/cycle1_primaire.lh", "utf8");

  assert.deepEqual(analyze(cycle1, undefined, true), []);
});
