# robots-txt-tester

[![CI](https://github.com/rahmatanik/robots-txt-tester/actions/workflows/ci.yml/badge.svg)](https://github.com/rahmatanik/robots-txt-tester/actions/workflows/ci.yml) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white) ![Node](https://img.shields.io/badge/node-%3E%3D22.6-339933?logo=node.js&logoColor=white) ![Zero deps](https://img.shields.io/badge/dependencies-0-brightgreen) ![License](https://img.shields.io/badge/license-MIT-blue)

Check whether a crawler may fetch a URL, exactly the way the standard says. Handy when you are
launching a site, debugging "Blocked by robots.txt" in Search Console, or reviewing a staging
robots.txt before it reaches production.

```bash
npx robots-txt-tester https://example.com/robots.txt "Googlebot" /private/page /blog/post
BLOCK  /private/page   (Disallow: /private/)
ALLOW  /blog/post
```
Exit code is `1` when any URL is blocked, so it works in CI.

## Library

```ts
import { isAllowed, check, sitemaps, crawlDelay } from "robots-txt-tester";

isAllowed(robotsTxt, "Googlebot", "https://example.com/private/x"); // false
check(robotsTxt, "Googlebot", "/a").rule;                          // the rule that decided
```

## Rules implemented (RFC 9309)

- The most specific `User-agent` group wins; consecutive `User-agent` lines share one group; `*` is the fallback
- Longest matching path wins; when `Allow` and `Disallow` tie, `Allow` wins
- `*` wildcard and `$` end anchor; an empty `Disallow:` allows everything
- `/robots.txt` itself is always allowed; `Sitemap` and `Crawl-delay` are exposed

## License

MIT © Rahmat Ullah
