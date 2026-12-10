import { test } from "node:test";
import assert from "node:assert/strict";
import { rank, score } from "./match.js";

const rows = [
  "shop-api-150-cart-totals lead",
  "shop-api-145 lead",
  "shop-api-145 webapp",
  "shop-api-146 lead",
  "shop-api-147-checkout-proof lead",
  "shop-api-123 lead",
  "shop-api-142 lead",
  "shop-api-136 lead",
  "shop-api-157 lead",
  "web-store-cart lead",
  "local 1",
].map((text) => ({ text }));

const texts = (query, list = rows) => rank(list, query).map((m) => m.row.text);

test("a number finds the one row that holds it", () => {
  assert.deepEqual(texts("142"), ["shop-api-142 lead"]);
});

test("a part of the space name and the number find the row, with or without a gap", () => {
  assert.equal(texts("api142")[0], "shop-api-142 lead");
  assert.equal(texts("sa142")[0], "shop-api-142 lead");
});

test("upper case and lower case give the same result", () => {
  assert.deepEqual(rank(rows, "LEAD 142"), rank(rows, "lead 142"));
  assert.deepEqual(rank(rows, "Shop"), rank(rows, "sHOP"));
});

test("a query that matches no row gives no rows", () => {
  assert.deepEqual(rank(rows, "zzz"), []);
  assert.deepEqual(rank(rows, "142 zzz"), []);
});

test("an empty query keeps every row in input order", () => {
  const all = rank(rows, "");
  assert.deepEqual(all.map((m) => m.row), rows);
  assert.ok(all.every((m) => m.at.length === 0));
  assert.deepEqual(rank(rows, "  ").map((m) => m.row), rows);
});

test("tokens match in any order", () => {
  assert.equal(texts("lead 142")[0], "shop-api-142 lead");
  assert.equal(texts("142 lead")[0], "shop-api-142 lead");
});

test("a contiguous match ranks above a scattered one", () => {
  const list = [{ text: "a-b-c" }, { text: "xx abc" }];
  assert.deepEqual(texts("abc", list), ["xx abc", "a-b-c"]);
});

test("a match at a word start ranks above a match inside a word", () => {
  const list = [{ text: "xxlead" }, { text: "xx lead" }];
  assert.deepEqual(texts("lead", list), ["xx lead", "xxlead"]);
});

test("rows with the same score keep their input order", () => {
  assert.deepEqual(texts("145"), ["shop-api-145 lead", "shop-api-145 webapp"]);
});

test("at holds the matched indexes of the text", () => {
  assert.deepEqual(score("142", "shop-api-142 lead").at, [9, 10, 11]);
  assert.deepEqual(score("sa", "shop-api").at, [0, 5]);
  assert.deepEqual(rank(rows, "lead 142")[0].at, [9, 10, 11, 13, 14, 15, 16]);
});

test("a token that is missing from the text gives null", () => {
  assert.equal(score("xyz", "shop"), null);
});
