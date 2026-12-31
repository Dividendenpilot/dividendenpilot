import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const workflow = fs.readFileSync(
  path.join(root, ".github", "workflows", "frontend-validation.yml"),
  "utf8"
);

test("Frontend-CI verwendet gepinnte Node-24-kompatible Actions und nur Leserechte", () => {
  assert.match(
    workflow,
    /^permissions:\n  contents: read$/m,
    "Der Workflow soll nur Repository-Leserechte benötigen."
  );
  assert.match(
    workflow,
    /^        uses: actions\/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7\.0\.1$/m
  );
  assert.match(
    workflow,
    /^          persist-credentials: false$/m,
    "Der Checkout-Token darf für reine Tests nicht im Git-Kontext verbleiben."
  );
  assert.match(
    workflow,
    /^        uses: actions\/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7\.2\.0$/m
  );
  assert.match(workflow, /^          node-version: 22$/m);
  assert.match(
    workflow,
    /^          package-manager-cache: false$/m,
    "Für die dependency-freie Testausführung ist kein automatisches npm-Caching nötig."
  );
  assert.match(workflow, /^        run: node --test tests\/\*\.test\.mjs$/m);
});

 
test("Frontend-CI runs directly on feature, integration and release candidate branches", () => {
  assert.match(workflow, /- 'improve\\/\\*\\*'/);
  assert.match(workflow, /- 'integration\\/\\*\\*'/);
  assert.match(workflow, /- 'release\\/\\*\\*'/);
});
