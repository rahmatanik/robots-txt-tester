#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { check, crawlDelay, parse } from "./index.ts";

const [src, ua, ...urls] = process.argv.slice(2);
if (!src || !ua || urls.length === 0) {
  console.error('Usage: robots-txt-tester <robots.txt file | https://site/robots.txt> "<user-agent>" <url-or-path>...');
  process.exit(2);
}
const text = /^https?:\/\//i.test(src) ? await (await fetch(src)).text() : readFileSync(src, "utf8");
let blocked = 0;
for (const u of urls) {
  const v = check(text, ua, u);
  if (!v.allowed) blocked++;
  console.log(`${v.allowed ? "ALLOW" : "BLOCK"}  ${u}${v.rule ? `   (${v.rule.allow ? "Allow" : "Disallow"}: ${v.rule.path})` : ""}`);
}
const delay = crawlDelay(parse(text), ua);
if (delay !== undefined) console.log(`Crawl-delay: ${delay}s`);
process.exit(blocked ? 1 : 0);
