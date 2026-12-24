import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";

// examples/x402-before-payment/hook.ts against a local stand-in for the service. Needs a Node that runs TypeScript as is.
const skip = process.features?.typescript ? false : "this Node cannot run TypeScript files";

const terms = { scheme: "exact", network: "eip155:8453", asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
                payTo: "0x1111111111111111111111111111111111111111", amount: "10000" };
// The service's answer names the offer it judged (price_usd, pay_to, network, asset) and lists every offer it read.
const judged = { network: terms.network, asset: terms.asset.toLowerCase(), pay_to: terms.payTo, price_usd: 0.01 };
const observed = { ...judged, payment_options: [{ scheme: "exact", ...judged }] };

test("the payment hook lets a payment through only for checked terms", { skip }, async () => {
  let answer = {}, status = 200;
  const server = createServer((_, res) => res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(answer)));
  await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
  process.env.AGENT_TRUST_BASE = `http://127.0.0.1:${server.address().port}`;
  try {
    const { agentTrustCheck } = await import("../examples/x402-before-payment/hook.ts");
    const run = (selected = {}, options = {}) => agentTrustCheck({ maxPriceUsd: 0.05, ...options })({
      paymentRequired: { resource: { url: "https://api.example.com/search" } }, selectedRequirements: { ...terms, ...selected } });

    answer = { verdict: "go", observed };
    assert.equal(await run(), undefined);
    for (const other of [{ amount: "5000000" }, { payTo: "0x2222222222222222222222222222222222222222" }, { network: "eip155:137" },
                         { asset: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359" }]) {
      assert.match((await run(other)).reason, /differ/, JSON.stringify(other));
    }
    // One 402 with two offers: the service judged the first (0.01 USD on Base) and only listed the second (5 USD on another
    // network, same recipient). The cap was never compared with the second, so a client that chose it is stopped.
    const dearer = { network: "eip155:137", asset: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", pay_to: terms.payTo, price_usd: 5 };
    answer = { verdict: "go", observed: { ...judged, payment_options: [{ scheme: "exact", ...judged }, { scheme: "exact", ...dearer }] } };
    assert.equal(await run(), undefined);
    assert.match((await run({ network: dearer.network, asset: dearer.asset, amount: "5000000" })).reason, /differ/);
    // A list of offers without a judged one is not enough either.
    answer = { verdict: "go", observed: { payment_options: observed.payment_options } };
    assert.match((await run()).reason, /differ/);
    // A deposit scheme can sign more than the price of one call, so it stops even when the service saw the same terms.
    answer = { verdict: "go", observed: { ...judged, payment_options: [{ ...observed.payment_options[0], scheme: "batch-settlement" }] } };
    assert.match((await run({ scheme: "batch-settlement" })).reason, /batch-settlement is not covered/);
    answer = { verdict: "go" };
    assert.match((await run()).reason, /differ/);
    answer = { verdict: "caution", reasons: ["not_listed"], observed };
    assert.match((await run()).reason, /caution: not_listed/);
    assert.equal(await run({}, { allowCaution: true }), undefined);
    answer = { verdict: "stop", reasons: ["price_above_max"], observed };
    assert.match((await run({}, { allowCaution: true })).reason, /stop: price_above_max/);
    status = 402;
    assert.match((await run()).reason, /unavailable/);
  } finally { server.close(); }
});
