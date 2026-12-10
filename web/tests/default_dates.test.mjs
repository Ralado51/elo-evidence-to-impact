import test from "node:test";
import assert from "node:assert/strict";
import { addCivilDays, applyDefaultFormDates, defaultFormDates, todayCivil } from "../v3/default_dates.mjs";

test("today is the civil day in America/Sao_Paulo, not in UTC", () => {
  assert.equal(todayCivil(new Date("2026-12-10T02:30:00Z")), "2026-12-09"); // 23:30 in São Paulo
  assert.equal(todayCivil(new Date("2026-12-10T03:00:00Z")), "2026-12-10");
});

test("defaults: assessment = today; prescription = today .. today + 27 days", () => {
  assert.deepEqual(defaultFormDates(new Date("2026-12-10T15:00:00Z")), { assessmentDate: "2026-12-10", prescriptionFrom: "2026-12-10", prescriptionTo: "2027-01-06" });
  assert.deepEqual(defaultFormDates(new Date("2028-02-10T15:00:00Z")), { assessmentDate: "2028-02-10", prescriptionFrom: "2028-02-10", prescriptionTo: "2028-03-08" }); // leap year
});

test("addCivilDays crosses month and year", () => {
  assert.equal(addCivilDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addCivilDays("2026-12-10", 27), "2027-01-06");
});

test("applyDefaultFormDates sets value and defaultValue (so form.reset() keeps them)", () => {
  const els = Object.fromEntries(["assessment-date", "rx-valid-from", "rx-valid-to"].map((id) => [id, { value: "", defaultValue: "" }]));
  const doc = { getElementById: (id) => els[id] || null };
  const d = applyDefaultFormDates(doc, new Date("2026-12-10T15:00:00Z"));
  assert.equal(els["assessment-date"].value, d.assessmentDate);
  assert.equal(els["rx-valid-from"].defaultValue, "2026-12-10");
  assert.equal(els["rx-valid-to"].defaultValue, "2027-01-06");
});

test("the form markup carries no fixed assessment or prescription dates", async () => {
  const { readFileSync } = await import("node:fs");
  const html = readFileSync(new URL("../v3/therapist.html", import.meta.url), "utf8");
  for (const id of ["assessment-date", "rx-valid-from", "rx-valid-to"]) {
    const tag = html.match(new RegExp(`<input[^>]*id="${id}"[^>]*>`))[0];
    assert.ok(!/\svalue=/.test(tag), `${id} must not have a fixed value`);
  }
});
