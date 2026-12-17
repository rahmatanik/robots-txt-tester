export interface Rule { allow: boolean; path: string }
export interface Group { agents: string[]; rules: Rule[]; crawlDelay?: number }
export interface Robots { groups: Group[]; sitemaps: string[] }
export interface Verdict { allowed: boolean; rule?: Rule; group?: string }

/** Parse the text of a robots.txt file. Unknown directives and comments are ignored. */
export function parse(text: string): Robots {
  const groups: Group[] = [];
  const sitemaps: string[] = [];
  let cur: Group | null = null;
  let lastWasAgent = false;
  for (const raw of text.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const line = raw.replace(/\s+#.*$|^#.*$/, "").trim();
    if (!line) continue;
    const i = line.indexOf(":");
    if (i < 0) continue;
    const key = line.slice(0, i).trim().toLowerCase();
    const value = line.slice(i + 1).trim();
    if (key === "user-agent") {
      if (!cur || !lastWasAgent) { cur = { agents: [], rules: [] }; groups.push(cur); }
      cur.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (key === "sitemap") { if (value) sitemaps.push(value); continue; }
    if (!cur) continue;
    if (key === "allow" || key === "disallow") cur.rules.push({ allow: key === "allow", path: value });
    else if (key === "crawl-delay") {
      const n = Number(value);
      if (Number.isFinite(n) && n >= 0) cur.crawlDelay = n;
    }
  }
  return { groups, sitemaps };
}

function toRegex(pattern: string): RegExp {
  const anchored = pattern.endsWith("$");
  const body = (anchored ? pattern.slice(0, -1) : pattern)
    .split("*")
    .map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  return new RegExp("^" + body + (anchored ? "$" : ""));
}

/** Product token of a User-Agent string: "Googlebot/2.1 (+http://…)" → "googlebot". */
export function productToken(userAgent: string): string {
  return userAgent.trim().toLowerCase().split(/[\s/]/)[0] ?? "";
}

function groupsFor(robots: Robots, ua: string): { groups: Group[]; label: string } {
  let best = "";
  for (const g of robots.groups) {
    for (const a of g.agents) {
      if (a !== "*" && a !== "" && ua.startsWith(a) && a.length > best.length) best = a;
    }
  }
  if (best) return { groups: robots.groups.filter((g) => g.agents.includes(best)), label: best };
  return { groups: robots.groups.filter((g) => g.agents.includes("*")), label: "*" };
}

function pathOf(input: string): string {
  if (/^https?:\/\//i.test(input)) {
    const u = new URL(input);
    return u.pathname + u.search;
  }
  return input.startsWith("/") ? input : "/" + input;
}

/** Decide whether `userAgent` may fetch `url` (absolute URL or path). */
export function check(robotsTxt: string | Robots, userAgent: string, url: string): Verdict {
  const robots = typeof robotsTxt === "string" ? parse(robotsTxt) : robotsTxt;
  const path = pathOf(url);
  if (path === "/robots.txt") return { allowed: true };
  const { groups, label } = groupsFor(robots, productToken(userAgent));
  let winner: Rule | undefined;
  for (const g of groups) {
    for (const r of g.rules) {
      if (r.path === "") continue; // "Disallow:" with no value allows everything
      if (!toRegex(r.path).test(path)) continue;
      if (!winner || r.path.length > winner.path.length || (r.path.length === winner.path.length && r.allow && !winner.allow)) winner = r;
    }
  }
  return { allowed: winner ? winner.allow : true, rule: winner, group: groups.length ? label : undefined };
}

export function isAllowed(robotsTxt: string | Robots, userAgent: string, url: string): boolean {
  return check(robotsTxt, userAgent, url).allowed;
}

export function sitemaps(robotsTxt: string): string[] {
  return parse(robotsTxt).sitemaps;
}

export function crawlDelay(robotsTxt: string | Robots, userAgent: string): number | undefined {
  const robots = typeof robotsTxt === "string" ? parse(robotsTxt) : robotsTxt;
  return groupsFor(robots, productToken(userAgent)).groups.find((g) => g.crawlDelay !== undefined)?.crawlDelay;
}
