# Engines and crawlers

Checked 2026-12-22. This changes often: re-open the linked page before changing a robots rule or quoting a policy, and update this file if it differs.

| Token | Purpose | If blocked in robots.txt |
|---|---|---|
| `Googlebot` | Google Search, which feeds AI Overviews and AI Mode | Google can't crawl the content |
| `OAI-SearchBot` | ChatGPT search | Not shown in ChatGPT search answers; may still appear as a navigational link |
| `GPTBot` | OpenAI model training | Signals no training use; search is separate |
| `ChatGPT-User` | Fetch requested by a user | robots.txt may not apply |
| `Claude-SearchBot` | Claude search quality | May reduce visibility and accuracy in results |
| `Claude-User` | Fetch requested by a Claude user | Claude can't retrieve the page for that user |
| `ClaudeBot` | Anthropic model training | Future material excluded from training |
| `PerplexityBot` | Perplexity search; not training | Site may not appear in results |
| `Perplexity-User` | Fetch requested by a user | Generally ignores robots.txt |

`User-agent: *` with `Allow: /` already allows all of these. Listing each bot adds nothing unless the rules differ. A group naming a bot replaces the `*` group for that bot, so repeat any shared rules in it.

Bing and Copilot were not researched; check Bing's webmaster documentation when they matter.

## Google's position

This applies to Google Search only. Don't extend it to other engines.

- Its AI features use the core Search index and ranking systems. A page must be indexed and eligible for a snippet, and the site included in Search generative AI features in Search Console.
- Not needed: llms.txt, special AI markup, chunking, rewriting for AI, or special schema. An llms.txt file neither helps nor harms.
- Helpful: original first-hand content, accurate information, good images and video, Business Profile for local businesses.

## Sources

- Google AI optimization guide: https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
- Google AI content controls (read before using): https://developers.google.com/search/docs/fundamentals/gen-ai-controls
- Google spam policies: https://developers.google.com/search/docs/essentials/spam-policies
- Search Console AI reports: https://developers.google.com/search/blog/2026/12/search-generative-ai-insights
- Google documentation changes: https://developers.google.com/search/updates
- OpenAI crawlers: https://developers.openai.com/docs/gptbot
- Anthropic crawlers: https://support.claude.com/en/articles/8896518
- Perplexity crawlers: https://docs.perplexity.ai/guides/bots
