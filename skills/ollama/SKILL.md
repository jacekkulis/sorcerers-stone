---
name: ollama
description: 'Send a task to the local Ollama model (Qwen3 30B-A3B on this machine, nothing leaves it) and return its answer. Use for bulk classification or summarisation over private, client or NDA material that must not leave the machine, for a free first-pass review of a diff, or when the user types /ollama. Not for test generation or judgement-heavy work.'
---

# Ollama - local model seat

Calls the local `qwen3:30b-a3b-instruct-2507-q4_K_M` through Ollama's HTTP API and puts its answer
next to yours. The limits below were measured against Claude on paired runs.
It is weaker than you on judgement and cannot write working tests; its reason to exist is that the
data never leaves the machine and a call costs no tokens.

## Data boundary

All data is allowed - private, client, NDA - because the model runs on this machine and nothing is
sent anywhere. That holds only while all three of these do; check them when the call fails or
behaves oddly, and stop if one is false:

- The model is a local one: `ollama list` shows it, and its name does not end in `-cloud`
  (cloud models run on ollama.com).
- The server listens on loopback only: `lsof -nP -iTCP:11434 -sTCP:LISTEN` shows `127.0.0.1`.
- The request carries no `tools`, so the model has no function, MCP server or network access. The
  command below sends none; do not add any.

## Steps

1. **Package** the task into an empty folder in your scratchpad: `prompt.md` holds the material
   inline (the model has no file access) plus the question, the output format and a word limit
   (400 default). For a list task, number the items and fix the label set in the prompt.
   Done when the prompt is self-contained and under about 25k tokens (4 characters a token).
2. **Run** (stats go to `stats.txt`; `done_reason` must be `stop`):

   ```sh
   cd "<folder>" && jq -n --rawfile p prompt.md \
     '{model:"qwen3:30b-a3b-instruct-2507-q4_K_M",stream:false,
       options:{num_ctx:32768,num_predict:4000},
       messages:[{role:"user",content:$p}]}' \
     | curl -s -m 900 localhost:11434/api/chat -d @- > out.json \
     && jq -r .message.content out.json > answer.md \
     && jq -r '"done_reason=\(.done_reason) prompt_tok=\(.prompt_eval_count) gen_tok=\(.eval_count) gen_tok_s=\(.eval_count/(.eval_duration/1e9)|round)"' out.json | tee stats.txt
   ```

   - Do not use `qwen3:30b-a3b` (the thinking model): its reasoning cannot be switched off and
     consumed a 6000-token cap with no answer.
   - `done_reason=length` means the answer is cut off (a code block with no closing fence is the
     tell): shorten the task or split it; raising `num_predict` is the last resort.
   - Keep `num_ctx` at 32768: the model alone takes about 21 GB of the 32 GB.
   - The first call after idle loads the model (about 40 s); the server unloads it after 5 minutes.
   - `curl` fails with connection refused: the server is down, start `ollama serve` and retry.
   Done when `answer.md` exists and `done_reason=stop`.
3. **Compare**: for judgement tasks form your own answer first, then report both side by side -
   agreement, differences, points only one raised. Verify its claims against the material before
   repeating them. For labelling tasks spot-check a sample against the source text and report the
   disagreement rate; expect about a quarter of the labels to be wrong.

## Where it suits

| Task | Use it |
| ---- | ------ |
| Bulk labelling, summarising, extraction over private data | Yes, when about 70% accuracy with a spot check is enough |
| Code review of a small diff | As a cheap extra pass; it misses what you catch |
| Design question | No - shallow; ask a stronger model |
| Test generation | No - tests did not run |
