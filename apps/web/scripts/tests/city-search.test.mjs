// Birth-city search: aliases and typos people actually type (QA v4.1 m3).
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { searchCities } from "../../src/components/ds/city-search.ts";

const rows = JSON.parse(fs.readFileSync(new URL("../../public/cities.json", import.meta.url), "utf8"));
const first = (q) => searchCities(rows, q, 3)[0]?.label ?? "";

test("old names, aliases and common misspellings find the city", () => {
  assert.match(first("Kurukshetra"), /^Kurukshetra/);
  assert.match(first("Narsaraopet"), /^Narasaraopet/);
  assert.match(first("Banglore"), /^Bengaluru/);
  assert.match(first("Benaras"), /^Varanasi/);
  assert.match(first("Bombay"), /^Mumbai/);
  assert.match(first("Hydrabaad"), /^Hyderabad, Telangana/);
  assert.match(first("Vishakapatnam"), /^Visakhapatnam/);
});

test("nonsense finds nothing, and short queries wait", () => {
  assert.equal(searchCities(rows, "xqzzt").length, 0);
  assert.equal(searchCities(rows, "g").length, 0);
});
