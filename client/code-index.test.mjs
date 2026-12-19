import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { analyzeSources, scanProject } from "./code-index.mjs";

function occurrences(index, id) {
  return index.concepts.find((concept) => concept.id === id)?.occurrences ?? [];
}

test("indexes real syntax and distinguishes arrays, unknown receivers, and Mongoose", () => {
  const index = analyzeSources([
    {
      path: "server/models/studentModel.js",
      source: 'import mongoose from "mongoose";\nexport default mongoose.model("Student", {});',
    },
    {
      path: "server/services/studentService.js",
      source: [
        'import Student from "../models/studentModel.js";',
        '// students.find() and fetch() are not calls',
        'const text = "items.map()";',
        'const items = [1, 2];',
        'items.find((item) => item === 1);',
        'Student.find({});',
        'unknown.find();',
      ].join("\n"),
    },
  ]);
  assert.equal(occurrences(index, "find").length, 1);
  assert.equal(occurrences(index, "find")[0].start, 5);
  assert.equal(occurrences(index, "model-find")[0].start, 6);
  assert.equal(occurrences(index, "fetch").length, 0);
  assert.equal(occurrences(index, "map").length, 0);
  assert.deepEqual(index.needsReview.map((item) => [item.file, item.start]), [
    ["server/services/studentService.js", 7],
  ]);
  assert.match(index.files["server/services/studentService.js"], /Student\.find/);
});

test("recognizes imported React hooks and rejects shadowed names", () => {
  const index = analyzeSources([{
    path: "client/src/App.jsx",
    source: [
      'import React, { useState as state } from "react";',
      'function App() {',
      '  const [items] = state([]);',
      '  React.useEffect(() => {}, []);',
      '  items.map((item) => item);',
      '}',
      'function other(useState) { useState([]); }',
    ].join("\n"),
  }]);
  assert.deepEqual(occurrences(index, "useState").map((item) => item.start), [3]);
  assert.deepEqual(occurrences(index, "useEffect").map((item) => item.start), [4]);
  assert.deepEqual(occurrences(index, "map").map((item) => item.start), [5]);
});

test("does not treat reassigned values or later guards as proof of an array", () => {
  const index = analyzeSources([{
    path: "client/src/check.js",
    source: [
      "let changed = [];",
      "changed = {};",
      "changed.find();",
      "function check(value) {",
      "  value.find();",
      '  if (!Array.isArray(value)) throw new Error("not an array");',
      "}",
    ].join("\n"),
  }]);
  assert.equal(occurrences(index, "find").length, 0);
  assert.equal(index.needsReview.length, 2);
});

test("discovers only allowed files and reads updated source on subsequent scans", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "student-concept-index-"));
  try {
    await mkdir(path.join(root, "client", "src", "learning"), { recursive: true });
    await mkdir(path.join(root, "server", "node_modules", "package"), { recursive: true });
    const sourcePath = path.join(root, "client", "src", "App.jsx");
    await writeFile(sourcePath, "const first = 1;\n");
    await writeFile(path.join(root, "client", "src", "learning", "Explorer.jsx"), "const hidden = 1;");
    await writeFile(path.join(root, "server", "node_modules", "package", "index.js"), "const hidden = 1;");
    await writeFile(path.join(root, "server", ".env"), "SECRET=do-not-publish");
    const first = await scanProject(root);
    assert.deepEqual(Object.keys(first.files), ["client/src/App.jsx"]);
    assert.equal(occurrences(first, "let").length, 0);
    await writeFile(sourcePath, "let second = 2;\n");
    const second = await scanProject(root);
    assert.equal(second.files["client/src/App.jsx"], "let second = 2;\n");
    assert.equal(occurrences(second, "let")[0].start, 1);
    assert.equal(occurrences(second, "const").length, 0);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("recognizes proven promise chains without confusing unrelated methods", () => {
  const index = analyzeSources([{
    path: "client/src/api.js",
    source: 'fetch("/students").then(show).catch(report).finally(cleanup);\nother.then(show);',
  }]);
  for (const id of ["then", "catch", "finally"]) {
    assert.equal(occurrences(index, id).length, 1);
    assert.equal(occurrences(index, id)[0].start, 1);
  }
});
