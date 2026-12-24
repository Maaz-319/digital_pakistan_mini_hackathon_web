import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

type Messages = { [key: string]: string | Messages };

const SOURCE_FILE = "en.json";
const TRANSLATED_FILES = ["ur.json", "ur-Latn.json"];
/** Arabic yeh and kaf look similar to the Urdu letters but break search and fonts. */
const ARABIC_LETTERS = /[\u064A\u0643]/;

function flatten(messages: Messages, prefix = ""): Map<string, string> {
  const flat = new Map<string, string>();
  for (const [key, value] of Object.entries(messages)) {
    const path = prefix + key;
    if (typeof value === "string") flat.set(path, value);
    else for (const entry of flatten(value, `${path}.`)) flat.set(...entry);
  }
  return flat;
}

/** Names of the values and tags in an ICU message, including those in plural branches. */
export function findPlaceholders(message: string): string[] {
  const names = new Set<string>();
  // Braces alternate between an argument, such as {count, plural, …}, and branch text.
  const insideArgument: boolean[] = [];

  for (let index = 0; index < message.length; index++) {
    if (message[index] === "{") {
      const isArgument = !insideArgument.at(-1);
      insideArgument.push(isArgument);
      const name = /^\{\s*(\w+)/.exec(message.slice(index))?.[1];
      if (isArgument && name) names.add(`{${name}}`);
    } else if (message[index] === "}") {
      insideArgument.pop();
    }
  }
  for (const [, tag] of message.matchAll(/<(\w+)>/g)) names.add(`<${tag}>`);
  return [...names].sort();
}

export function compareMessages(
  source: Messages,
  translation: Messages,
  file: string,
): string[] {
  const problems: string[] = [];
  const expected = flatten(source);
  const actual = flatten(translation);

  for (const [key, text] of expected) {
    const translated = actual.get(key);
    if (translated === undefined) {
      problems.push(`${file}: ${key} is missing`);
      continue;
    }
    if (!translated.trim()) problems.push(`${file}: ${key} is empty`);
    const wanted = findPlaceholders(text).join(" ");
    const found = findPlaceholders(translated).join(" ");
    if (wanted !== found) {
      problems.push(`${file}: ${key} has "${found}" instead of "${wanted}"`);
    }
    if (file === "ur.json" && ARABIC_LETTERS.test(translated)) {
      problems.push(`${file}: ${key} uses an Arabic letter instead of the Urdu one`);
    }
  }
  for (const key of actual.keys()) {
    if (!expected.has(key)) problems.push(`${file}: ${key} is not in ${SOURCE_FILE}`);
  }
  return problems;
}

function readMessages(file: string): Messages {
  return JSON.parse(readFileSync(`messages/${file}`, "utf8")) as Messages;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const source = readMessages(SOURCE_FILE);
  const problems = TRANSLATED_FILES.flatMap((file) =>
    compareMessages(source, readMessages(file), file),
  );
  if (problems.length > 0) {
    process.stderr.write(`${problems.join("\n")}\n`);
    process.exitCode = 1;
  } else {
    process.stdout.write(`${flatten(source).size} messages complete in 3 languages\n`);
  }
}
