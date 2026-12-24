import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";

// examples/x402-before-payment/hook.ts against a local stand-in for the service. Needs a Node that runs TypeScript as is.
const skip = process.features?.typescript ? false : "this Node cannot run TypeScript files";

const terms = { scheme: "exact", network: "eip155:8453", asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
                payTo: "0x1111111111111111111111111111111111111111", amount: "10000" };
const observed = { payment_options: [{ scheme: "exact", network: terms.network, asset: terms.asset.toLowerCase(),
                                       pay_to: terms.payTo, price_usd: 0.01 }] };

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
    // A deposit scheme can sign more than the price of one call, so it stops even when the service saw the same terms.
    answer = { verdict: "go", observed: { payment_options: [{ ...observed.payment_options[0], scheme: "batch-settlement" }] } };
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
