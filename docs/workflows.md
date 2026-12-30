# Run a team from your app or terminal

[Quick start](../README.md) · [繁體中文教學](quickstart.zh-TW.md) · [Provider maintenance](maintenance.md)

Use this guide for text-only local models and API-key workflows. Native clients and media nodes require interactive review. [Set up app access](apps.md) or [connect ComfyUI](comfy.md) in the workbench.

A team is a list of roles in dependency order. Each role contains instructions, a connection letter and the earlier roles it can read. Each model receives the complete task. Only the selected parents' text accompanies it. If your last role uses a cloud service, those inputs leave the machine even when both parents are local.

## Try the included OpenAI workflow

1. Open **Agent team** → **Import flow**. Choose [openai-team.en.json](../examples/openai-team.en.json) or [openai-team.zh-TW.json](../examples/openai-team.zh-TW.json) from `examples/`. Import replaces the flow and connections, stops this tab's bridge, and clears keys, inputs and replies. Save existing work first.
2. In **Team connections**, check A and B. Both use OpenAI Responses. Replace either model ID if necessary and enter an authorized API key in each connection **after importing**.
3. Enter a public task such as *“Plan a local text search feature and define one acceptance test.”* Choose **Run team** and check the destinations. A handles Design and B handles Risk review in parallel.
4. The flow pauses before Synthesis. Review both answers, then choose **Continue unfinished work** for A to combine them. A full run makes three potentially billable requests with an output cap of 1,400 tokens each.

In version 0.2.0, a live OpenAI Responses check on 2026-12-30 with `gpt-6.3-astra` on A and `gpt-5.4-mini` on B verified parallel execution, both handoffs, Usage and the always-on-top widget. The screenshot records 430 input and 107 output tokens on one short public task. The 537-token total and timings are specific to that run. Check your provider for charges. The 0.3.0 app-account checks for Codex and Antigravity use separate native sessions.

## Build a workflow with your own model

1. In **Models**, set up A. Use **List models** or enter a known text model ID. Send a short, non-sensitive request and check that the answer finished.
2. In **Agent team**, choose **Parallel evaluation**. Open each card. Connect Feasibility to A, Risks to B and Synthesis to A. With only one working model, keep all three on A.
3. Select Synthesis. Under **Receive output from**, check both earlier roles. Leave the other two roles independent.
4. Turn on **Pause after each stage**. Paste a public release brief and ask for a go/no-go recommendation with measurable criteria. Start the team and inspect the destinations and maximum request count.
5. Review each branch. Continue to send the two outputs to the final role. If one branch fails, correct its configuration and continue. Replacing A invalidates every role that uses A and each dependent result.

The team editor and CLI support 1–32 roles, up to eight connections and 1–8 concurrent roles (default 3). Ready roles in a stage fill open slots. Select **Apply team size** to confirm a new layout. **Assign connections** can rotate assignments across selected connections for all roles, start roles or final roles. Some local servers queue simultaneous requests. A stopped, failed or truncated answer blocks its dependents. Changing the task or token limit clears all results. A completed team starts fresh on the next run. These direct text integrations provide no tools to models.

Filter by final results or all roles and choose **Save completed results**. Check the listed roles before saving a text file. Only completed results in the selected view are included. The file contains role names and replies, which may repeat private inputs. When resuming work, review the destinations that receive existing answers.

**Save the right file.** Connections saves A–H plus workbench settings. **Export flow** saves only connections used by the roles, together with names, instructions, edges, token limit, concurrency and pause setting. The file limit is 1 MiB. Both formats omit key fields, questions and replies. Inspect names, role instructions, ports and IDs before sharing. Import stops this tab's bridge, clears keys and inputs, and never starts a run.

The workbench writes `qz-flow/1` for text-only teams. Adding a media node produces `qz-flow/2` with an `IMG` role and its settings. These files require the interactive editor. An `i2v` role requires 0.5.0 or later and exactly one single-image parent on the same port. Selected text roles supply motion instructions. The exported file contains the links, settings and any negative prompt. Image bytes and temporary job IDs stay out of the file. Imported image workflows can contain prompts and model filenames. Inspect them even when the task field is empty. A later text role receives only a written summary of each selected media result.

## Give an existing client one endpoint

Use **Local API** for a single model or **Use as API** in the team editor for a workflow. The bridge is off at startup. Enabling captures the current destinations and token limit. Reopen the bridge to apply later changes. Keep its tab and terminal open. Only one tab can own the active bridge.

| Option | Single model | Workflow |
| --- | --- | --- |
| Model alias | `qz-bridge` | `qz-team` |
| Input | Up to 40 text messages, optional first `system`, last `user` | Exactly one `user` text message |
| Output | Selected model's text | Final role's text only |
| Expiration | 30 minutes or 20 attempts | 30 minutes or `floor(20 / roles)` runs |
| Streaming | Chat Completions SSE | Only the last role streams |
| Limit | Captured when enabled | Per role, one team run at a time, 115 seconds per run |

A bridged workflow can include at most 20 local or API-key roles. It must have exactly one final role and no stage pauses. Multiple upstream calls can incur charges. A three-role team reserves a full round for each accepted request, including the API test button, with a maximum of six rounds. Failed runs count. The team response omits aggregated token usage. Its final model's counts alone would understate the total.

### Compare bridge rounds with actual calls

Open **Usage** in the tab that enabled the bridge. The bridge allowance counts whole rounds. Usage tracks upstream calls that actually started, including those made by roles behind the bridge.

| One accepted `qz-team` request | Rounds used | Calls on A | Calls on B |
| --- | --- | --- | --- |
| Feasibility on A and Risks on B succeed, then Synthesis on A completes | 1 | 2 | 1 |
| Both analyses start, Risks fails and Synthesis stays blocked | 1 | 1 | 1 |

### Read Usage and open the widget

- **Model calls** includes started requests, even those still running. Listing models adds no calls. Changing a model or key starts a new connection total while earlier calls remain in this tab's total.
- **Success rate** uses finished calls. Select **Issues only** in **Request history** for failed, stopped or incomplete requests. **Avg. time** covers successful calls only. Concurrent calls overlap, so their durations can add up to more than the wait.
- **Reported tokens** adds available input and output counts. An asterisk signals partial reporting. Missing values are unknown. Check the provider's records for charges.

In **Connections & icons**, click the icon for A–H or a connected ComfyUI instance, choose from 12 icons and 8 colors, then select **Apply icon**. Pin at least one connection. **Choose image** accepts PNG, JPEG and WebP files up to 2 MB and 4,096 pixels per side. The image stays in this tab's memory until reload. Browser preferences retain built-in styles, pins and display settings only.

In **Desktop widget**, choose **Open widget**. Keep the main tab and terminal open. The browser uses always-on-top Picture-in-Picture when available. If that fails, select **Open a standard window**. Use **Compact** to save space and **Hide names** before screen sharing. Custom images can still identify you. Widget states reflect recent activity in this tab, with no paid availability probes.

The view covers this tab and its bridge. A starter client calling `qz-team` or `qz-bridge` goes through that bridge. Standalone clients calling a provider directly, other tabs and `--flow` CLI runs have separate activity.

**Export CSV** saves up to 60 recent finished or stopped calls, regardless of the visible filters. The file includes UTC timestamps, slot, provider, API, billing and approval categories, channel, role number, outcome, issue category, timing and reported counts. It omits keys, ports, model IDs, prompts, role names and replies. Review the CSV before sharing. **Clear activity** clears the tab's counters and history while preserving answers, icons and the remaining bridge quota. Charges still apply.

### Configure the client

Copy the **Base URL**, temporary key and selected alias from the active page. The URL already ends in `/v1`. The default port is 17852 and the app can choose another when busy. This is a small text-only Chat Completions subset.

- `GET /v1/models` returns just the active alias.
- `POST /v1/chat/completions` accepts `model`, `messages`, optional `stream`, and either `max_tokens` or `max_completion_tokens` up to the configured cap. Use at least 16 tokens. The message contents must be plain strings.
- Both endpoints require `Authorization: Bearer <temporary key>`. There is no cross-origin browser access. Use a local backend, native app or CLI.
- Tool calls, file inputs, image inputs, sampling options, structured responses, additional message fields and the Responses route are outside this local API. The upstream can still be a Responses model.

For Python 3.10+ or Node.js 22+, select **Get starter code** in the active bridge, then **Download starter ZIP**. Extract it, check the contents of `question.txt` and open a disposable terminal in the extracted folder. Set `QZ_BRIDGE_KEY` before running a client. This PowerShell example sends the entire file through the active bridge.

```powershell
$secret = Read-Host 'Temporary bridge key' -AsSecureString
$env:QZ_BRIDGE_KEY = [System.Net.NetworkCredential]::new('', $secret).Password
node .\ask.mjs --file .\question.txt
```

Read the text file before sending it. Environment values are visible to child processes. Close the terminal and stop the bridge after use. A new session issues a different key. For a custom client, a minimal team request body is shown below.

```json
{
  "model": "qz-team",
  "messages": [
    { "role": "user", "content": "Identify two launch risks for a local-only text search feature and propose checks." }
  ],
  "stream": false,
  "max_tokens": 512
}
```

Inspect the HTTP status and `finish_reason`. A broken stream can end with an error event without `[DONE]`. Never assume a partial answer is complete. A `401` can mean an expired or revoked key. A `429` can mean the session cap or an existing team run. Check the active page before retrying.

## Run an exported workflow without the UI

For a read-only review from the project root, start with the supplied file. No keys, task or model calls are needed.

```sh
node app.cjs --flow examples/openai-team.en.json
```

This flow uses `QZ_A_OPENAI_API_KEY` and `QZ_B_OPENAI_API_KEY`. To change IDs, edit the connections in the app and export a new flow. For a run, supply a task and use the app for the default review pause, or explicitly opt into `--all-stages` on the CLI. The example includes cloud connections, so `--offline` blocks execution.

The Windows executable supports the same flags as `node app.cjs`. In PowerShell replace `node app.cjs` with `& '.\QZ ModelBridge.exe'`. Put the exported JSON and a UTF-8 `task.txt` in your working directory. Protect both files if the role definitions or task are private.

```sh
node app.cjs --flow modelbridge-flow.json
```

This prints the roles, instructions, models, destinations, maximum calls and environment variable names. It reads no task or keys and sends no requests. Inspect all of them, including the selected local ports, before authorizing a run.

### Supply keys for this workflow

Each variable is bound to a connection letter and provider. An authenticated local server also includes its port. The names are intentionally separate from the direct starter clients.

| Destination | Variable example |
| --- | --- |
| OpenAI on A | `QZ_A_OPENAI_API_KEY` |
| Anthropic on B | `QZ_B_ANTHROPIC_API_KEY` |
| Gemini on C | `QZ_C_GEMINI_API_KEY` |
| LM Studio on B, port 1234 | `QZ_B_LM_STUDIO_API_KEY_1234`, optional |
| Local compatible endpoint on A, port 8080 | `QZ_A_LOCAL_API_KEY_8080`, optional |
| Ollama | No key supported by this profile |

Use the names in the review output. Keep keys out of the flow, shell history and version control. In a new PowerShell session, change the variable name below to the one you need. Repeat only for required connections.

```powershell
$secret = Read-Host 'Provider key' -AsSecureString
$env:QZ_A_OPENAI_API_KEY = [System.Net.NetworkCredential]::new('', $secret).Password
```

### Choose one execution method

Local-only workflow, with all directly configured cloud providers blocked by ModelBridge.

```sh
node app.cjs --offline --flow modelbridge-flow.json --task task.txt --run
```

Reviewed workflow that may use cloud services, printing all role results in JSON. This can incur charges. Avoid logging sensitive output.

```sh
node app.cjs --flow modelbridge-flow.json --task task.txt --run --json
```

- `--parallel 2` limits this run to two simultaneous calls. Choose 1–8. Older files without a value default to 3.
- `--task -` reads UTF-8 from standard input. `--tokens 1024` overrides the saved per-role limit for this run.
- If the flow requires pauses, use the UI for review. Only use `--all-stages` when you explicitly want to skip every pause.
- Plain output contains only successful final answers. `--json` includes intermediate answers, states, elapsed times, model IDs and available token usage. Progress goes to standard error.
- Exit codes are `0` for successful review or execution, `1` for incomplete execution, `2` for invalid input or configuration, and `130` for interruption during execution.
- Each CLI invocation starts a new run. Selective retries and human checkpoints belong to the interactive session.
- Every assembled input is capped at 64 KiB of UTF-8, including role instructions and upstream data. Each output limit is 16–4,096 tokens. A model may enforce tighter limits or use part of that budget for reasoning.

## Trust boundaries

The app binds only to `127.0.0.1`. Do not expose it through a tunnel, reverse proxy or shared machine. A program with the bridge key can spend the remaining allowance. Loopback services can themselves forward traffic. `--offline` cannot change their behavior or constrain a separately exported client. Check the upstream software before working with confidential text.

Assume generated text and imported instructions may be misleading. Review parent selections and provider terms. Do not put secrets in instructions. Use **Stop bridge** or **Exit app** to revoke access immediately. Closing a browser tab is a best-effort signal and the server process may remain until you quit.
