// Entry writer for the make.fun "Funniest Robot Vacuum Dating Bio" bounty.
// Reads the one-line entry shipped beside this file, checks it against
// the competition gate, and copies it byte-for-byte into the output dir.
//
// Gate (from the kit rules): /output/entry.txt must be UTF-8 text of
// 1 to 160 characters, not only whitespace, and a single line.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_CHARS = 160;

// The entry lives next to this script, so the program works no matter
// which directory it is launched from.
const here = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(here, "entry.txt");

// The grader sets MAKEFUN_OUTPUT_DIR; fall back to /output.
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const outPath = join(outDir, "entry.txt");

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

// 1. Load the shipped entry as raw bytes, so nothing is re-encoded.
let raw;
try {
  raw = readFileSync(sourcePath);
} catch (err) {
  fail(`cannot read ${sourcePath}: ${err.code ?? err.message}`);
}

// 2. Decode as UTF-8 and check the gate. Invalid UTF-8 would be silently
//    replaced by the decoder, so re-encode and compare to catch it: the
//    gate requires real UTF-8 text, not a lossy approximation.
const text = raw.toString("utf8");
if (!Buffer.from(text, "utf8").equals(raw)) {
  fail("entry.txt is not valid UTF-8");
}

// A trailing line ending is part of the file on disk but not part of the
// line itself, so it is set aside for the checks below and kept in the
// bytes we write out.
const line = text.replace(/\r?\n$/, "");
const chars = [...line];

if (chars.length < 1 || chars.length > MAX_CHARS) {
  fail(`entry is ${chars.length} characters, must be 1 to ${MAX_CHARS}`);
}
if (line.trim().length === 0) {
  fail("entry is only whitespace");
}
if (line.includes("\n") || line.includes("\r")) {
  fail("entry must be a single line");
}

// 3. Write the entry out, creating the output directory if needed.
mkdirSync(outDir, { recursive: true });
writeFileSync(outPath, raw);

// 4. Read the output back and confirm it matches byte for byte.
const written = readFileSync(outPath);
if (!written.equals(raw)) {
  fail("output file differs from entry.txt after writing");
}

console.log(`wrote ${raw.length} bytes (${chars.length} characters) to ${outPath}`);
