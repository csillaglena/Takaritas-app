import assert from "node:assert/strict";
import { dict, lookup } from "../src/model.mjs";
const cases = [
  ["Első rész", "Vorderer Bereich"],
  ["Hátsó rész", "Hinterer Bereich"],
  ["Női wc", "Damen-WC"],
  ["Férfi wc", "Herren-WC"],
  [" NŐI-WC  ", "Damen-WC"],
  ["ferfi ismeretlen", ""],
  ["Férfi W.C.", "Herren-WC"],
  ["Női   WC 2", "Damen-WC 2"],
  ["Porszívózás és felmosás", "Staubsaugen und Boden wischen"],
  ["Konyha, fürdőszoba", "Küche, Badezimmer"],
  ["Felmosás és új szöveg", ""],
  ["WC-papírt vinni!", "Toilettenpapier mitnehmen!"],
  ["Lépcső", "Stiege"],
  ["Kuka", "Mistkübel"],
  ["Sütő", "Backrohr"],
  ["Ablakpárkányok áttörlése", "Fensterbänke abwischen"],
  ["constructor", ""],
  [undefined, ""],
];
for (const [hu, de] of cases) assert.equal(lookup(hu), de, hu);
for (const [hu, de] of Object.entries(dict)) {
  assert.ok(de?.length > 0 && !de.includes("undefined"), hu);
  assert.equal(lookup(hu.toUpperCase().normalize("NFD")), de, hu);
}
console.log(
  Object.keys(dict).length,
  "Hungarian inputs,",
  new Set(Object.values(dict)).size,
  "German outputs",
);
