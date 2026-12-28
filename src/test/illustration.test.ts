import assert from "node:assert/strict";
import test from "node:test";
import {
  buildIllustrationHtml,
  validateIllustrationAnswer,
} from "../illustration.js";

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

test("valide une réponse interactive depuis le panneau HTML", () => {
  const result = {
    nom: "Illustration",
    variables: {
      type: "question",
      titre: "Division",
      consigne: "Entrez le quotient et le reste.",
      champs: ["quotient", "reste"],
      reponses_attendues: [17, 65],
      message_ok: "Exercice réussi.",
      message_erreur: "Ce résultat ne convient pas.",
    },
  };

  assert.deepEqual(
    validateIllustrationAnswer(result, {
      quotient: "17",
      reste: "65",
    }),
    {
      ok: true,
      message: "Exercice réussi.",
    },
  );
  assert.equal(
    validateIllustrationAnswer(result, {
      quotient: "16",
      reste: "65",
    }).ok,
    false,
  );
});

test("génère un formulaire de question interactif", () => {
  const html = buildIllustrationHtml([
    {
      nom: "Illustration",
      variables: {
        type: "question",
        titre: "Division",
        consigne: "Entrez vos réponses.",
        champs: ["quotient", "reste"],
        reponses_attendues: [17, 65],
      },
    },
  ], "testnonce");

  assert.match(html, /class="question-form"/);
  assert.match(html, /name="quotient"/);
  assert.match(html, /name="reste"/);
  assert.match(html, /vscode\.postMessage/);
});
