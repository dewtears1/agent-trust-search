// Find a service for a task, then check its payment terms before anything is paid.
// No dependencies, no key, no wallet. Node 22.18+ runs it as is: node check-before-call.ts "web search" 0.05
// (older Node: npx tsx check-before-call.ts "web search" 0.05)

const BASE = (process.env.AGENT_TRUST_BASE ?? "https://trust.llorm.com") + "/api/trust/v1";

type Service = { id: number; name: string; url: string; trust: { do_not_pay?: boolean; automatic_payment?: string } };
type Check = { verdict: "go" | "caution" | "stop" | "unavailable"; summary?: string };

async function get<T>(path: string, params: Record<string, string | number>): Promise<T> {
  const url = new URL(BASE + path);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value));
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return (await response.json()) as T;
}

/** Paid x402 APIs whose live price is within the budget, without the ones on payment hold. */
export async function find(task: string, maxPriceUsd: number): Promise<Service[]> {
  const { results } = await get<{ results: Service[] }>("/search", {
    q: task, kind: "x402", max_price_usd: maxPriceUsd, budget: "strict", limit: 5,
  });
  return results.filter((r) => !r.trust.do_not_pay && r.trust.automatic_payment !== "hold");
}

/** Only the verdict "go" allows a payment. A failed check is not a go. */
export async function check(url: string, maxPriceUsd: number): Promise<Check> {
  try {
    const answer = await get<Check | null>("/precheck", { url, max_price_usd: maxPriceUsd });
    if (!answer || !["go", "caution", "stop"].includes(answer.verdict)) {
      return { verdict: "unavailable", summary: "Missing or invalid verdict." };
    }
    return answer;
  } catch (error) {
    return { verdict: "unavailable", summary: String(error) };
  }
}

const [task = "web search", budget = "0.05"] = process.argv.slice(2);
const candidates = await find(task, Number(budget));
if (candidates.length === 0) console.log(`No service within $${budget} for: ${task}`);
for (const service of candidates.slice(0, 2)) {
  const answer = await check(service.url, Number(budget));
  console.log(`${answer.verdict.padEnd(8)} ${service.name}  ${service.url}\n         ${answer.summary ?? ""}`);
  if (answer.verdict === "go") {
    console.log("         The terms match. Whether to pay is still your decision.");
    break;
  }
  // "caution": something could not be confirmed. "stop" or "unavailable": a check failed, or the check itself did.
  console.log(answer.verdict === "caution"
    ? "         Something could not be confirmed. Do not pay automatically: read the reasons or ask a person."
    : "         Do not pay this one.");
}
