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
