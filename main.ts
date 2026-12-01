// Robot-vacuum dating-bio entry for make.fun.
// Loads the one-line bio shipped in entry.txt, verifies it against the
// bounty gate, and copies it verbatim to the grader's output directory.
//
// Gate (kit rules): /output/entry.txt holds UTF-8 text, a single line,
// 1-160 characters, and more than just whitespace.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_ENTRY_CHARS = 160;
const MIN_ENTRY_CHARS = 1;

const scriptDir = dirname(fileURLToPath(import.meta.url));
const entryPath = join(scriptDir, "entry.txt");
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const outputPath = join(outputDir, "entry.txt");

function die(reason) {
  console.error(`error: ${reason}`);
  process.exit(1);
}

function loadEntryBytes() {
  try {
    return readFileSync(entryPath);
  } catch (error) {
    die(`cannot read ${entryPath}: ${error.code ?? error.message}`);
  }
}

function decodeEntry(bytes) {
  // Decode, then re-encode and compare: a decoder silently swaps
  // invalid bytes for U+FFFD, and the gate wants genuine UTF-8.
  const decoded = bytes.toString("utf8");
  if (!Buffer.from(decoded, "utf8").equals(bytes)) {
    die("entry.txt is not valid UTF-8");
  }
  if (decoded.charCodeAt(0) === 0xfeff) {
    die("entry.txt starts with a byte-order mark");
  }
  return decoded;
}

function checkGate(fullText) {
  // The file may end with one line break; that break is not part of
  // the bio itself, so strip it before measuring, but keep the
  // original bytes for the copy we write out.
  const singleLine = fullText.replace(/\r?\n$/, "");
  const length = [...singleLine].length;

  const problems = [];
  if (length < MIN_ENTRY_CHARS || length > MAX_ENTRY_CHARS) {
    problems.push(
      `entry is ${length} characters, must be ${MIN_ENTRY_CHARS} to ${MAX_ENTRY_CHARS}`,
    );
  }
  if (singleLine.trim().length === 0) {
    problems.push("entry is only whitespace");
  }
  if (singleLine.includes("\n") || singleLine.includes("\r")) {
    problems.push("entry must be a single line");
  }
  if (problems.length > 0) {
    die(problems.join("; "));
  }
  return { singleLine, length };
}

const entryBytes = loadEntryBytes();
const entryText = decodeEntry(entryBytes);
const { singleLine, length } = checkGate(entryText);

// Copy the original bytes out, creating the directory if needed.
mkdirSync(outputDir, { recursive: true });
writeFileSync(outputPath, entryBytes);

// Confirm the copy matches the shipped file byte for byte.
const copiedBack = readFileSync(outputPath);
if (!copiedBack.equals(entryBytes)) {
  die("output file differs from entry.txt after writing");
}

console.log(
  `wrote ${entryBytes.length} bytes (${length} characters) to ${outputPath}`,
);
