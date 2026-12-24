// An x402 client hook that checks the payment terms with Agent Trust Search before anything is signed.
//
//   npm install @x402/core
//   client.onBeforePaymentCreation(agentTrustCheck({ maxPriceUsd: 0.05 }));
//
// Fails closed: "stop", "caution", a timeout and an unreachable service all abort the payment. So do terms that differ
// from the ones the service judged, because a seller can show two callers two prices, and one 402 can hold several
// offers of which the service compares only one with your cap and the listing.
// Set allowCaution to let "caution" through.

const PRECHECK = (process.env.AGENT_TRUST_BASE ?? "https://trust.llorm.com") + "/api/trust/v1/precheck";

type Options = { maxPriceUsd: number; method?: "GET" | "POST"; allowCaution?: boolean; timeoutMs?: number };
type Selected = { scheme: string; network: string; asset: string; payTo: string; amount: string };
type Context = { paymentRequired: { resource?: { url: string } }; selectedRequirements: Selected };
type Seen = { scheme?: string; network?: string; asset?: string; pay_to?: string; price_usd?: number | null };
type Answer = { verdict: "go" | "caution" | "stop"; reasons?: string[]; observed?: Seen & { payment_options?: Seen[] } };

// Solana addresses are case-sensitive, 0x addresses are not.
const same = (a = "", b = "") => (a.startsWith("0x") ? a.toLowerCase() === b.toLowerCase() : a === b);

/** Network, asset, recipient and amount are equal (USDC, 6 decimals). */
const sameTerms = (o: Seen, s: Selected) =>
  o.network === s.network && same(o.asset ?? "", s.asset) && same(o.pay_to ?? "", s.payTo) &&
  typeof o.price_usd === "number" && Math.round(o.price_usd * 1_000_000) === Number(s.amount);

/**
 * True if the terms about to be signed are the offer the verdict is about. `observed.payment_options` lists every offer
 * of the 402, but the verdict compares only one of them with your cap and the listing: the one in `observed.price_usd`,
 * `pay_to`, `network` and `asset` (the first USDC offer on Base). Another offer of the same 402, for example a dearer one
 * on another network, was read and not judged, so it must not pass.
 */
const judgedByTheService = (s: Selected, answer: Answer) =>
  !!answer.observed && sameTerms(answer.observed, s) &&
  (answer.observed.payment_options ?? []).some((o) => o.scheme === s.scheme && sameTerms(o, s));

export function agentTrustCheck({ maxPriceUsd, method = "GET", allowCaution = false, timeoutMs = 12_000 }: Options) {
  return async ({ paymentRequired, selectedRequirements }: Context): Promise<void | { abort: true; reason: string }> => {
    const abort = (reason: string) => ({ abort: true as const, reason: `agent_trust: ${reason}` });
    if (!paymentRequired.resource) return abort("the 402 names no resource URL");
    // In other schemes the signed sum can be more than the price of one call, for example a deposit for many calls.
    if (selectedRequirements.scheme !== "exact") return abort(`scheme ${selectedRequirements.scheme} is not covered by this check`);
    const url = new URL(PRECHECK);
    url.search = new URLSearchParams({
      url: paymentRequired.resource.url, expect_pay_to: selectedRequirements.payTo,
      max_price_usd: String(maxPriceUsd), method,
    }).toString();
    let answer: Answer;
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (!response.ok) return abort(`check unavailable (HTTP ${response.status})`);
      answer = (await response.json()) as Answer;
    } catch (error) {
      return abort(`check unavailable (${(error as Error).name})`);
    }
    if (answer.verdict !== "go" && !(answer.verdict === "caution" && allowCaution)) {
      return abort(`${answer.verdict}: ${(answer.reasons ?? []).join(", ") || "see summary"}`);
    }
    if (!judgedByTheService(selectedRequirements, answer)) return abort("these terms differ from the ones the service judged");
    // Allowed. Your own spending limits still apply.
  };
}
