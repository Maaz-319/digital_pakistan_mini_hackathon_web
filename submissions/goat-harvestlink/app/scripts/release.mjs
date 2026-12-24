// Runs on the laptop. Usage: npm run release -- staging|production
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const target = process.argv[2];
if (!["staging", "production"].includes(target)) throw new Error("Choose staging or production");

const run = (cmd, args) => execFileSync(cmd, args, { stdio: "inherit" });
const read = (cmd, args) => execFileSync(cmd, args, { encoding: "utf8" }).trim();

if (read("git", ["status", "--porcelain"])) throw new Error("Commit your changes first");
const version = read("git", ["rev-parse", "HEAD"]);
const file = `.release/${version}.tar.gz`;

mkdirSync(".release", { recursive: true });
run("git", ["archive", "--format=tar.gz", "-o", file, "HEAD"]);
run("scp", [file, "harvestlink:/opt/harvestlink/incoming/"]);
run("ssh", ["harvestlink", `/opt/harvestlink/deploy.sh ${target} ${version}`]);
