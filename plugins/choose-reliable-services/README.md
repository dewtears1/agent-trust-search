# Agent Trust Search: choose a reliable service

Your agent needs an outside API or MCP server. Which ones answered recent checks?

This plugin adds a read-only connection to [Agent Trust Search](https://trust.llorm.com) and one skill that tells the agent
when and how to use it. No account, no key, no cost.

## What it adds

| | |
|---|---|
| MCP server | `https://trust.llorm.com/mcp/directory/claude` with five read-only tools: `search_services`, `compare_services`, `get_service`, `get_service_status`, `find_alternatives` |
| Skill | `choose-a-reliable-service`: search, compare, read the evidence, explain the limits |

## Install

```
/plugin marketplace add dewtears1/agent-trust-search
/plugin install choose-reliable-services@llorm
```

## Try

- "Find an MCP server for web search that needs no login."
- "Is this service reliable? Compare it with two others."
- "The weather API is down. What else can I use?"

## What it does not do

It does not test whether an answer is correct, does not vouch for a seller, and does not connect or buy anything. Listings
are checked by asking the service from outside; the texts in them come from the sellers.

## Data

A search sends the search text to trust.llorm.com; other lookups send listing IDs and an alternative search can include your task. IP addresses and search texts are
removed from the logs after 30 days. [Privacy](https://trust.llorm.com/privacy) · [Terms](https://trust.llorm.com/terms) · contact@llorm.com

MIT license.
