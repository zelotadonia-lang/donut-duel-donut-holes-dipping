import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const EXPECTED_LENGTH = 835;
const EXPECTED_SHA256 =
  "050f9946d50ae39aa8dd8cf9f22cea515ee558dddc1a8f47f553ff464cf90226";

const ENTRY =
  "Donut Holes with Dipping Sauces. 1 kg high-protein flour, 12 g instant yeast, 110 g sugar, 3 eggs (about 150 g), 420 ml warm milk, 90 g soft butter, 16 g salt. Autolyse flour with the milk for 20 minutes, then add yeast, sugar, salt and eggs; strong flour drinks slowly, so hold 20 ml milk back and add it only if the dough feels stiff. Knead 8 minutes, work in the butter, rest 10 minutes, knead 3 more to windowpane. Proof 75 minutes at 27C until doubled. Roll 30 g balls, proof 25 minutes. Fry at 175C, 60 seconds, rolling them until deep gold all over. Toppings: cream-cheese dip (200 g cream cheese, 50 g icing sugar, 2 tbsp milk); passion-fruit dip (150 g pulp, 50 g sugar, simmered 5 minutes). Tips: weigh the balls or they fry unevenly; keep oil at 173-178C, small dough cools oil fast; serve within the hour, holes stale fast.";

// Competition gate: the entry is checked against the RULES.txt anchor
// BEFORE anything is written, so a broken entry never reaches the file.
const MIN_LENGTH = 1;
const MAX_LENGTH = 1000;

const REQUIRED_PARTS: Array<{ name: string; test: (text: string) => boolean }> = [
  {
    name: "exact amounts of flour, yeast, sugar, eggs, milk, butter and salt",
    test: (text) =>
      ["flour", "yeast", "sugar", "eggs", "milk", "butter", "salt"].every(
        (word) => text.toLowerCase().includes(word),
      ),
  },
  {
    name: "kneading, proofing and frying steps with times and temperatures",
    test: (text) =>
      ["knead", "proof", "fry"].every((word) =>
        text.toLowerCase().includes(word),
      ) &&
      /minutes|seconds/.test(text) &&
      /\d+C/.test(text),
  },
  {
    name: "two topping or glaze variations",
    test: (text) =>
      text.includes("Toppings:") &&
      ["cream-cheese dip", "passion-fruit dip"].every((dip) =>
        text.includes(dip),
      ),
  },
  {
    name: "three fail-proof tips",
    test: (text) => {
      const tips = text.split("Tips:")[1];
      return tips !== undefined && tips.split(";").length >= 3;
    },
  },
];

function validateEntry(text: string): void {
  if (text.length < MIN_LENGTH || text.length > MAX_LENGTH) {
    throw new Error(
      `entry rejected: ${text.length} characters, competition allows ${MIN_LENGTH}-${MAX_LENGTH}`,
    );
  }
  const missing = REQUIRED_PARTS.filter((part) => !part.test(text)).map(
    (part) => part.name,
  );
  if (missing.length > 0) {
    throw new Error(
      `entry rejected: missing required part(s): ${missing.join("; ")}`,
    );
  }
}

// Reject a bad entry here, before any file is written.
validateEntry(ENTRY);

mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.txt", ENTRY, "utf8");

// Read back and verify: the entry must be exactly 835 characters, no
// trailing newline, no BOM, and match the expected sha256.
const written = readFileSync("/output/entry.txt", "utf8");
const sha256 = createHash("sha256").update(written, "utf8").digest("hex");
if (written.length !== EXPECTED_LENGTH || written !== ENTRY) {
  throw new Error(
    `entry.txt verification failed: expected ${EXPECTED_LENGTH} characters, got ${written.length}`,
  );
}
if (sha256 !== EXPECTED_SHA256) {
  throw new Error(
    `entry.txt sha256 mismatch: expected ${EXPECTED_SHA256}, got ${sha256}`,
  );
}
console.log(`entry.txt OK: ${written.length} characters, sha256 ${sha256}`);
