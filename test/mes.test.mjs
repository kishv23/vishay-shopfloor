/**
 * Unit tests for the pure MES logic: field validators and tension lookup.
 * No dependencies — run with: node --test
 */
import test from "node:test";
import assert from "node:assert/strict";
import { isOrder, isRA, digits } from "../js/lib/format.js";
import { lookupTension, FILMS, TENSION_DB } from "../js/data/tension.js";

test("order validator requires exactly 8 digits", () => {
  assert.ok(isOrder("53013115"));
  assert.ok(!isOrder("5301311"));    // 7
  assert.ok(!isOrder("530131155"));  // 9
  assert.ok(!isOrder("5301311a"));   // non-digit
});

test("RA validator enforces ####-######-##", () => {
  assert.ok(isRA("1017-094000-01"));
  assert.ok(!isRA("1017-09400-01"));   // wrong middle length
  assert.ok(!isRA("1017094000 01"));
});

test("digits strips non-numerics", () => {
  assert.equal(digits("D-101 /x"), "101");
});

test("tension lookup returns exact setpoint when present", () => {
  const t = lookupTension("PPZRV 100/8", 2.8);
  assert.ok(t && t.tension_cN === 320);
});

test("tension lookup falls back to nearest thickness for the film", () => {
  const t = lookupTension("PPZRV 90/10", 3.0); // no exact 3.0 row
  assert.ok(t, "should still resolve a setpoint");
  assert.equal(t.film, "PPZRV 90/10");
});

test("every tension row has a positive setpoint and known film", () => {
  for (const row of TENSION_DB) {
    assert.ok(row.tension_cN > 0);
    assert.ok(FILMS.includes(row.film));
  }
});
