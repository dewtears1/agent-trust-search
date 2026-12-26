# Compare two archived decisions offline

Did reviewing the evidence help you spot a failed delivery without holding a good one?
This exercise compares your usual review with an evidence-assisted review.
It measures the time and cost of the review itself.

Run from this folder with Python 3.9 or later. No packages, account or wallet are needed.

```sh
python review_decisions.py --example | python review_decisions.py
python test_review_decisions.py
```

## Record the decisions privately

1. Obtain consent before using real cases. Pick two archived cases with independently
   checked outcomes. One failed the agreed test (`incident`, expected `hold`), and one
   passed (`clean`, expected `accept`). Freeze the rubric and evidence before starting.
2. Keep the labels hidden from reviewers. Record both usual decisions first. Then use
   separate reviewers or fresh, isolated sessions with the same inputs, limits and rubric,
   adding only the stored LLORM evidence. Never resend a payment or replay a provider call.
3. Use `--example` for the exact JSON layout. Record `accept`, `hold` or `unresolved`.
   Enter one `[elapsed_ms, micro_usd]` pair per review attempt, including failed attempts.
   Count setup, waits and validation once. Use positive whole milliseconds and nonnegative
   millionths of a US dollar. Include existing review costs only. Use `null` for unknown
   cost and `0` for confirmed free. Exclude purchase prices and hypothetical avoided charges.
4. Only set `matched`, `baseline_first` and `complete` to true if verified. Use `source`
   of `local` for your own observations. Keep the file outside the repository.
   Leave out prompts, URLs, receipts, account details, keys and all identifiers.
   Run `python review_decisions.py < private.json`. No data is uploaded.

Each per-correct figure divides the total for all attempts by the number of correct
decisions. An unresolved case is never correct. The signed difference
is the usual result minus the assisted result. A negative value means the assisted
review took longer or cost more. The comparison stays blank for synthetic data or
unless both methods got both decisions right. Unknown costs stay blank.
A two-case report cannot verify consent, independence, future results or savings.
It never authorizes payment.
