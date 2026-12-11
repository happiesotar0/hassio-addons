import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { readAllowedHosts } from "../options.mjs";

function fixture(t, options) {
  const directory = mkdtempSync(join(tmpdir(), "denpa-options-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const path = join(directory, "options.json");
  if (options !== undefined) writeFileSync(path, JSON.stringify(options));
  return path;
}

const defaults = ".ui.nabu.casa";

test("missing options file preserves existing access after an upgrade", (t) => {
  assert.equal(readAllowedHosts(fixture(t), defaults), defaults);
});

for (const options of [{}, { allowed_hosts: [] }]) {
  test(`empty configuration preserves Nabu Casa: ${JSON.stringify(options)}`, (t) => {
    assert.equal(readAllowedHosts(fixture(t, options), defaults), defaults);
  });
}

test("adds Tailscale and custom hosts without replacing existing hosts", (t) => {
  const path = fixture(t, {
    allowed_hosts: ["homeassistant.tail1234.ts.net", "denpa.example.com", ".tail1234.ts.net"],
  });
  assert.equal(
    readAllowedHosts(path, defaults),
    ".ui.nabu.casa,homeassistant.tail1234.ts.net,denpa.example.com,.tail1234.ts.net",
  );
});

test("normalizes case and whitespace, and removes duplicates", (t) => {
  const path = fixture(t, { allowed_hosts: [" DENPA.EXAMPLE.COM ", ".UI.NABU.CASA", "denpa.example.com"] });
  assert.equal(readAllowedHosts(path, " .ui.nabu.casa,old.example.com "), ".ui.nabu.casa,old.example.com,denpa.example.com");
});

test("removing a saved hostname removes its grant on the next start", (t) => {
  const path = fixture(t, { allowed_hosts: ["denpa.example.com"] });
  assert.equal(readAllowedHosts(path, defaults), ".ui.nabu.casa,denpa.example.com");
  writeFileSync(path, JSON.stringify({ allowed_hosts: [] }));
  assert.equal(readAllowedHosts(path, defaults), defaults);
});

for (const options of [null, [], "hostname", { allowed_hosts: null }, { allowed_hosts: "denpa.example.com" }, { allowed_hosts: [123] }]) {
  test(`invalid option type stops startup: ${JSON.stringify(options)}`, (t) => {
    assert.throws(() => readAllowedHosts(fixture(t, options), defaults));
  });
}

for (const host of ["", "https://denpa.example.com", "denpa.example.com:3000", "denpa.example.com/live", "*.ts.net", "a,b.example.com", "bad..example.com", "-bad.example.com", "a".repeat(64) + ".example.com"]) {
  test(`invalid hostname stops startup: ${JSON.stringify(host)}`, (t) => {
    assert.throws(() => readAllowedHosts(fixture(t, { allowed_hosts: [host] }), defaults));
  });
}

test("malformed JSON stops startup instead of silently ignoring configuration", (t) => {
  const path = fixture(t, {});
  writeFileSync(path, "{");
  assert.throws(() => readAllowedHosts(path, defaults), SyntaxError);
});
