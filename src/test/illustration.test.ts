import assert from "node:assert/strict";
import test from "node:test";
import { buildIllustrationHtml } from "../illustration.js";

test("génère un tableau HTML réutilisable", () => {
  const html = buildIllustrationHtml([
    {
      nom: "Illustration",
      variables: {
        type: "tableau",
        titre: "Résultats",
        colonnes: ["Nom", "Valeur"],
        lignes: [["A", 12], ["B", 18]],
      },
    },
  ]);

  assert.match(html, /<table>/);
  assert.match(html, /Résultats/);
  assert.match(html, /<td>12<\/td>/);
});

test("génère un lanceur avec plusieurs types d'illustrations", () => {
  const html = buildIllustrationHtml([
    {
      nom: "Illustration",
      variables: {
        type: "fraction",
        titre: "Fraction",
        numerateur: 3,
        denominateur: 4,
      },
    },
    {
      nom: "Illustration",
      variables: {
        type: "droite_numerique",
        titre: "Droite",
        minimum: 0,
        maximum: 10,
        valeur: 7,
      },
    },
  ], "testnonce");

  assert.match(html, /id="illustration-selector"/);
  assert.match(html, /Fraction/);
  assert.match(html, /Droite/);
  assert.match(html, /data-illustration="1"/);
  assert.match(html, /nonce="testnonce"/);
});
