#!/usr/bin/env bash
# Three free requests, no key: search, check before paying, check your own server. Needs curl.
set -euo pipefail
BASE="${AGENT_TRUST_BASE:-https://trust.llorm.com}"

echo "1) Find a pay-per-call web search API for at most 5 cents a call"
curl -fsG "$BASE/api/trust/v1/search" --data-urlencode "q=web search" \
  --data-urlencode "kind=x402" --data-urlencode "max_price_usd=0.05" --data-urlencode "limit=3" \
  --data-urlencode "format=md" --data-urlencode "via=try" | head -n 30

echo; echo "2) Compare a URL's live payment terms with its listing before paying"
curl -fsG "$BASE/api/trust/v1/precheck" --data-urlencode "url=${1:-https://websearch.use.x402atlas.com/search}" \
  --data-urlencode "max_price_usd=0.05" --data-urlencode "via=try"

echo; echo "3) Test a deployed MCP server from outside"
curl -fsG "$BASE/api/trust/v1/verify" --data-urlencode "url=${2:-https://trust.llorm.com/mcp}" \
  --data-urlencode "via=try" | head -c 1500; echo
