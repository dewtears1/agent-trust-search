# Examples

[Choose a connection and check a local installation](client-setup.md)

All of them are read-only: no wallet, no key for this service, nothing is ever signed or paid.

| folder | needs | run |
|---|---|---|
| [Review two archived decisions](python/review_decisions.md) | Python 3.9+, offline | `python python/review_decisions.py --example` |
| [quickstart.sh](quickstart.sh) | curl | `./quickstart.sh` |
| [python](python/check_before_call.py) | Python 3.9+ | `python check_before_call.py "web search" 0.05` |
| [typescript](typescript/check-before-call.ts) | Node 22.18+ (or `npx tsx`) | `node check-before-call.ts "web search" 0.05` |
| [x402-before-payment](x402-before-payment) | `pip install x402` or `npm install @x402/core` | `python demo.py <x402 URL>` · `node demo.ts <x402 URL>` |
| [langchain](langchain/agent.py) | `pip install langchain langchain-mcp-adapters` | `python agent.py` |
| [openai-agents](openai-agents/agent.py) | `pip install openai-agents` | `python agent.py` |
| [crewai](crewai/crew.py) | `pip install crewai` | `python crew.py` |
| [vercel-ai-sdk](vercel-ai-sdk/agent.ts) | `npm install ai@7 @ai-sdk/mcp` | `node agent.ts` |

The four framework examples work in two steps. Without a model key they connect, list the tools and make one search, so
you can see that the connection works. With a model key they run an agent.

## What was tested

Run on 2026-12-24 against `https://trust.llorm.com`. Nothing was signed or paid.

| example | with | result |
|---|---|---|
| quickstart.sh | curl | 3 search results; `go` for a listed $0.01 search API; `ready`, 9 of 9 checks, for our own MCP server |
| python | Python 3.13 | first match within $0.05 found and checked: `go` |
| typescript | Node 22.24 | the same |
| x402-before-payment, Python | x402 2.32.0 | cap $0.05: passed · cap $0.000001: aborted, `price_above_max` · another recipient: aborted, `pay_to_not_expected` · another amount than the service saw: aborted · check unreachable: aborted |
| x402-before-payment, TypeScript | @x402/core 2.35.0 | the same five cases, the same results |
| langchain | langchain 1.7.1, langchain-mcp-adapters 0.3.2 | connected, 3 tools, one search answered |
| openai-agents | openai-agents 0.29.0 | the same |
| crewai | crewai 1.15.54 | the same |
| vercel-ai-sdk | ai 7.1.20, @ai-sdk/mcp 2.0.122 | the same |

Three limits of these tests. The two payment hooks read a local copy of a live endpoint's 402; the check behind them was
live. After that run the hooks were made stricter: they now pass only the offer that the service judged, not every offer
it read from the same 402. That version ran against a local stand-in of the service only (`npm test`), not against the
live one. The part of the framework examples that needs a model key ran with a scripted model (one tool call, then an
answer), not with a real one.

## Settings

`AGENT_TRUST_BASE` changes the address of the service (default `https://trust.llorm.com`), for a proxy or a test double.

Running these in CI or a monitor? Add `via=automation` to REST calls, or `"_meta": {"via": "automation"}` to the params of
an MCP `tools/call`, so that they are not counted as demand.
