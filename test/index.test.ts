import { test } from "node:test";
import assert from "node:assert/strict";
import { check, crawlDelay, isAllowed, parse, sitemaps } from "../src/index.ts";

const ROBOTS = `
# comment
User-agent: *
Disallow: /private/
Allow: /private/public.html
Disallow: /*.pdf$
Crawl-delay: 5

User-agent: Googlebot
User-agent: Bingbot
Disallow: /nogoogle/

User-agent: BadBot
Disallow: /

Sitemap: https://example.com/sitemap.xml
`;

test("longest matching rule wins, Allow wins ties", () => {
  assert.equal(isAllowed(ROBOTS, "SomeBot", "/private/secret.html"), false);
  assert.equal(isAllowed(ROBOTS, "SomeBot", "/private/public.html"), true);
  assert.equal(isAllowed("User-agent: *\nAllow: /a\nDisallow: /a", "x", "/a"), true);
});

test("wildcards and end anchors", () => {
  assert.equal(isAllowed(ROBOTS, "SomeBot", "/files/report.pdf"), false);
  assert.equal(isAllowed(ROBOTS, "SomeBot", "/files/report.pdf?x=1"), true);
  assert.equal(isAllowed(ROBOTS, "SomeBot", "/files/report.pdfx"), true);
});

test("specific agent groups replace the * group, and groups can share agents", () => {
  assert.equal(isAllowed(ROBOTS, "Googlebot/2.1 (+http://www.google.com/bot.html)", "/private/x"), true);
  assert.equal(isAllowed(ROBOTS, "Googlebot", "/nogoogle/x"), false);
  assert.equal(isAllowed(ROBOTS, "bingbot", "/nogoogle/x"), false);
  assert.equal(isAllowed(ROBOTS, "BadBot", "/anything"), false);
});

test("absolute URLs, robots.txt itself and empty Disallow", () => {
  assert.equal(isAllowed(ROBOTS, "BadBot", "/robots.txt"), true);
  assert.equal(isAllowed(ROBOTS, "BadBot", "https://example.com/page"), false);
  assert.equal(isAllowed("User-agent: *\nDisallow:", "x", "/anything"), true);
});

test("sitemaps, crawl-delay and reporting the matched rule", () => {
  assert.deepEqual(sitemaps(ROBOTS), ["https://example.com/sitemap.xml"]);
  assert.equal(crawlDelay(ROBOTS, "SomeBot"), 5);
  assert.equal(crawlDelay(ROBOTS, "Googlebot"), undefined);
  const v = check(ROBOTS, "SomeBot", "/private/a");
  assert.deepEqual(v.rule, { allow: false, path: "/private/" });
  assert.equal(parse("garbage\nUser-agent: *\nDisallow: /x # c").groups[0]!.rules[0]!.path, "/x");
});
