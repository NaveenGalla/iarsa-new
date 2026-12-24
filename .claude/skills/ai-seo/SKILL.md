---
name: ai-seo
description: Keep a website findable, readable and accurately quotable by AI search (Google AI Overviews and AI Mode, ChatGPT search, Claude, Perplexity). Use this whenever public pages, page copy, metadata, robots, sitemap, canonical URLs, structured data or the site's domain are added or changed, before a launch, and whenever the user mentions AI SEO, GEO, AEO, LLM visibility, query fan-out, entities, schema, llms.txt, or "will ChatGPT recommend us", even if they only ask for a new page.
---

# AI SEO

AI search retrieves pages from an index, then quotes them. So the work is: be crawlable, be indexed, state useful facts plainly, and have the same facts confirmed elsewhere. Nobody can guarantee a recommendation. Say so if asked.

## Pick the mode

- **Guard** (a page, copy or SEO file changed): check only what changed, against steps 1 to 3. Fix problems the change introduced.
- **Audit** (the user asks how the site is doing, or a launch is near): run every step and report. Don't edit the site unless asked.

## 1. Can it be reached and indexed?

Inspect built or live HTML, not source components. Google can process JavaScript; the other engines' crawler docs in references don't say whether they do. Content in raw HTML is safe either way, and reading source code hides the difference.

Run the script from this skill's own folder:

```bash
node <skill-folder>/scripts/check-html.mjs <build-dir> [expected-origin]
```

The script reports facts, not verdicts. Read the flagged pages before calling something a bug. Rebuild first if the build is older than the source. Then check:

- Main content, headings and links are in the raw HTML. No accidental `noindex` or `nosnippet`; Google requires snippet eligibility for its AI features.
- Canonical and sitemap URLs use the real production origin. Placeholder or old-host URLs send every signal to the wrong place.
- `robots.txt` is served from the host root. Under a subpath, crawlers ignore it.
- Search crawlers are allowed. See [references/engines.md](references/engines.md). Search bots and training bots are separate: blocking a search bot costs visibility, while blocking a training bot is the owner's choice. Report it; don't decide it.
- The CDN or firewall isn't blocking bots. The repo can't show this, so list it as an owner check.

## 2. Does it answer what people ask?

One question makes an engine run several related searches (query fan-out). To find gaps:

1. Write 5 to 8 questions a real customer would ask, including follow-ups on price, place, time, suitability, proof and comparison.
2. Map each to the page and passage that answers it. Mark it answered, vague or missing.
3. Fill gaps on the best existing page. Add a page only when the topic deserves one for readers. Google treats a page per query variation, made to manipulate results, as scaled content abuse.

When writing the answer:

- Put the direct answer near its heading, and make it make sense when read alone: name the subject instead of "we" or "it", with units, dates and places.
- Prefer facts only this organisation has: results, first-hand methods, photos, named people, real prices.
- Link to the original source for claims others can verify.
- Keep it natural for a reader. Don't chop pages into fragments or write a separate version for AI.
- Never invent a fact to fill a gap. Prices, ages, credentials, reviews and counts come from the project's data or the user. If it's missing, ask.

## 3. Are the facts consistent and machine-readable?

- Name, address, phone, hours, people and numbers match across copy, metadata, structured data and profiles. Render them from one data source where the project has one.
- Each important person, place and service has one clear page, linked from related pages with descriptive text.
- Use JSON-LD where it describes visible content: the most specific fitting organisation type, plus `sameAs` links to official profiles. Never mark up something the page doesn't show. Structured data helps identification and rich results; Google says it isn't required for its AI features, so don't sell it as a ranking lever.
- Check the current Google documentation for a type before adding it. FAQ rich results, for one, are gone.

## 4. Do other sites confirm it? (owner work)

Look for genuine sources: business profiles, federations and associations, directories people use, reviews, news coverage, and the organisation's own video and social channels. Give the owner a short list with the exact facts to correct or supply.

Submitting accurate details to a relevant directory or pitching real news is fine. Buying placements for ranking, fake reviews, planted mentions and self-written "best of" lists posing as independent are not.

## 5. Is it measured?

- Google: Search Console has generative AI reports with impressions, clicks and query groups. The site must also be included in Search generative AI features there.
- Other engines: the owner asks the step 2 questions in each assistant, in a fresh chat, and records the date, whether the site was cited, and any wrong facts. Answers vary, so repeat and look for a pattern; one answer isn't a ranking.

Never report visibility that wasn't measured.

## Popular tactics

When someone brings a tactic list, use [references/tactics.md](references/tactics.md) to sort what is worth doing from jargon and spam risk.

## Report

```markdown
## AI SEO: <site or page>
**Verdict:** <one or two sentences>

### Fix in the repo
| Priority | Problem | Evidence (file, page or URL) | Fix |

### Owner must do
<accounts, profiles, CDN settings, missing facts>

### Question coverage
| Question | Answered on | Status |

### Not checked
<anything unreachable, stale or assumed>
```

Order by consequence: blocked or unindexable, wrong facts, missing answers, then polish. In guard mode, a few lines are enough.
