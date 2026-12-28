import assert from "node:assert/strict";
import test from "node:test";
import {
  BLOCK_PROPERTIES,
  getCoreBlockNames,
  getCycle1BlockNames,
  getIllustrationBlockNames,
  getKeywordDocumentation,
} from "../documentation.js";

test("fournit une documentation pour les blocs et propriétés", () => {
  assert.match(
    getKeywordDocumentation("DivisionEuclidienne")?.documentation ?? "",
    /quotient/,
  );
  assert.match(
    getKeywordDocumentation("dividende")?.documentation ?? "",
    /diviser/,
  );
});

test("liste les blocs cœur et Cycle 1 avec leurs propriétés", () => {
  assert.ok(getCoreBlockNames().includes("Calcul"));
  assert.ok(getCycle1BlockNames().includes("RegistrePosition"));
  assert.ok(getIllustrationBlockNames().includes("Illustration"));
  assert.deepEqual(BLOCK_PROPERTIES["DivisionEuclidienne"], [
    "dividende",
    "diviseur",
  ]);
});
