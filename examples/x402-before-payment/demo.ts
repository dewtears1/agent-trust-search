// Shows the hook allowing and aborting a payment. No wallet, no key, no payment: the scheme below signs nothing.
//
//   npm install @x402/core
//   node demo.ts https://some-x402-api.example/route     (Node 22.18+; older: npx tsx demo.ts ...)
import { x402Client } from "@x402/core/client";
import { agentTrustCheck } from "./hook.ts";

const target = process.argv[2];
if (!target) throw new Error("usage: node demo.ts <x402 URL>");
const response = await fetch(target);
if (response.status !== 402) throw new Error(`${target} answered HTTP ${response.status}, not 402`);
const header = response.headers.get("PAYMENT-REQUIRED");
const required = header ? JSON.parse(Buffer.from(header, "base64").toString()) : await response.json();

// Stands in for a real payment scheme and stops before a signature would be made.
const noSigning = { scheme: "exact", createPaymentPayload: async () => ({ x402Version: 2, payload: { unsigned: true } }) };

for (const cap of [0.05, 0.000001]) {
  const client = new x402Client();
  // Demo only: the stand-in scheme declares no assets, and this demo signs nothing. A real client must keep its spend
  // controls on; the hook does not replace them.
  client.setSpendControls(false);
  client.register(required.accepts[0].network, noSigning as never);
  client.onBeforePaymentCreation(agentTrustCheck({ maxPriceUsd: cap }) as never);
  try {
    await client.createPaymentPayload(required);
    console.log(`cap $${cap}: the check passed; a real client would sign now`);
  } catch (error) {
    console.log(`cap $${cap}: ${(error as Error).message}`);
  }
}
