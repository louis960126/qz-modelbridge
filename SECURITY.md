# Data handling and scope

QZ ModelBridge is a single-user local tool. Run it on a trusted computer. It does not provide isolation from other processes or users on that machine. Do not forward the loopback port or expose it over the internet.

| Action | What can leave the machine |
| --- | --- |
| Browse bundled candidates or generate client code | No model request. A separately enabled public check can run when due. |
| Public update | Requests to the [fixed public sources](docs/maintenance.md). These servers can see ordinary connection metadata, such as IP address. |
| Read an account list | The selected service receives its key if required. No question is sent. |
| Send a prompt or compare models | The selected services receive the prompt, system instruction and included file text. |
| Run a team | Every selected service gets its role instruction and the entire task. Selected upstream outputs can be passed between providers. |
| Connect a Windows app | The original CLI checks its login, billing method, available models and any reported quota with its own service. It can keep its own history and diagnostics. |
| Approve a handoff | The calling provider may already have processed the task. Approval lets the workbench release the reviewed text to the result view and the chosen downstream roles. |
| ComfyUI | A trusted loopback server receives a reviewed graph or a freshly encoded image on confirmation. The server and its plugins can access network and disk. |
| Open One-click video | ModelBridge reads a local hardware summary, checks likely ComfyUI model folders and contacts the configured loopback port. No device report is uploaded by ModelBridge. |
| Prepare or update weights | Public Hugging Face repositories and download hosts receive file identifiers, revision or byte ranges and standard network metadata. No prompt, photo, key or directory is included. |
| Narrate or preview | A fixed Windows speech helper receives the text on standard input. The optional shot planner separately sends your idea to a confirmed local model or Codex. |
| Local movie editor | Selected photos, titles and narration are decoded in this tab. Media previews use local object URLs. Save output before reloading. |
| Use a local model server | ModelBridge sends the request to loopback. The server can forward it elsewhere according to its configuration. |

The UI uses a loopback server, per-page capability, origin and host checks. Cloud destinations are fixed in the source. User-configured local targets use numeric ports on `127.0.0.1` only. Trusted loopback software is required. Keys are held in memory for the current tab and, if enabled, its bridge session. The app does not intentionally log prompts or API keys. Browser extensions, clipboard history, password managers, terminal capture, crash dumps and provider retention are outside its control.

## Block metered APIs in one tab

**Connections → Block metered APIs** clears the tab's configured cloud keys and account lists and stops its bridge if any upstream uses a cloud key. The local server refuses cloud model listing, generation and single or mixed cloud bridge setup for that page. The original model IDs and completed work remain. Previously submitted calls and charges cannot be recalled.

Session storage keeps the boolean choice across same-tab reloads when available. Always check the banner. Enabling API access again needs confirmation and does not restore credentials or an old bridge. This optional control does not restrict native clients, provider overages, local servers, other tabs, exported programs or public metadata checks. Use `--offline` to disable ModelBridge's app connections and public checks as well.

## Native clients and handoffs

- Use an original Windows CLI. Discovery checks known locations. The workbench checks the publisher of a supported executable and starts jobs in temporary directories with a restricted environment. Only sign in through official windows. Never paste a password, token, OAuth redirect or one-time code into a role, issue or task.
- Native sign-in is handled by the provider. The browser gets a short-lived connection reference. Disconnecting the workbench does not sign you out of the original app. Recheck after 30 idle minutes. A changed executable, billing mismatch or expired reference can require reconnection.
- The Codex route offers a single text submission tool. Antigravity and the Copilot preview still depend on their own isolation and policies. The app declines extra tool requests. An approval authorizes a text result. It cannot grant general desktop control. This does not provide an operating system sandbox around third-party clients.
- Review requests expire individually after 150 seconds. Claude Desktop uses user-initiated copy and paste with up to 15 minutes per handoff. Clipboard managers may keep copied text. Declined results are withheld from dependents. Completed replies can remain in the tab after disconnect. Review routing again before resuming a workflow. Reloading loses the in-memory work.
- Concurrent work can use a short-lived, tab-bound result queue. After two minutes without polling, outstanding queue entries expire. No automatic retry is sent. Stopping a local request cannot retract a task already received by the provider or refund quota.
- Built-in account routes cannot issue an API endpoint, export sign-in material, generate a client for an app session or run through the flow CLI. API-key requests are separate. A subscription label describes the detected account. It does not guarantee unlimited or zero-cost usage. Review overage and credit settings at the provider.

## Local ComfyUI and video

Only connect to software you trust. An imported workflow is parsed as a restricted graph. Custom and hosted API nodes, file readers and arbitrary paths are rejected. The server can still substitute implementations or retain files. The [One-click video](docs/film.md) page has a separate, opt-in path for a limited list of model weights. ModelBridge does not install ComfyUI, clients, plugins or drivers.

For resizing, the browser decodes the selected image, scales large sources and encodes a new PNG. Only a confirmed upload can be used by the fixed resize graph. The file loader is limited to the newly returned temporary image reference. Downloads omit PNG metadata chunks, but visible text, faces or other private details can remain in the pixels. An exported graph may include prompt text and model names.

For image to video, a manually selected file follows the same rasterization rules. An image produced in this session uses an opaque receipt scoped to its tab and local port. The fixed Wan 2.2 recipe rechecks the selected PNG against the reviewed SHA-256 and reads back the temporary upload before queuing a job. A missing or changed source stops submission. The file loader accepts only a freshly generated temporary name. Imported graphs cannot use this loader. Use a trusted local installation because the server controls its own storage and model execution.

A read-only loopback WebSocket may supply the sampler step counter. Only the expected job and sampler node can update it. HTTP history and queue checks determine completion. Unavailable progress messages never trigger a new submission.

Preview files, uploaded sources, job history and optional saved output can remain on the ComfyUI machine. Clear them there if needed. Removing a queued job addresses that specific ID only. Closing this program does not cancel an accepted render or clear ComfyUI's history. Check the original queue after a timeout before submitting again.

The optional combined Windows starter launches the selected existing Python environment and ComfyUI with custom nodes disabled. It uses a temporary working directory and ends its own engine when the workbench exits. This is not a security sandbox. Check the interpreter, engine and configuration first. Unexpected interruption can leave local temporary files.

In One-click video, the render button approves the selected local sequence as a whole. Speech, shot timing, subtitle layout and codec selection are checked before GPU submission. Film prompts and optional narration stay in memory in the tab. The optional planner calls the selected text provider only on confirmation. A running job can outlive a stop request. Resumption uses the same tab and known job references. An uncertain submission is never replayed automatically.

Agent team media nodes require an interactive review of their destination, prompts and settings. A title-card job sends colors and sizes to ComfyUI and renders the lettering locally. A Wan job sends the prompt, model settings and the approved first frame for image to video. It retrieves a bounded sequence of temporary frames. A sequence editor takes selected image results in order. Only text summaries of media are included in subsequent text calls. Those summaries, the task and any other selected text may go to a cloud role.

The media team format `qz-flow/2` is for the interactive editor only. The exported file can contain model filenames and every prompt in an imported graph. Review those fields and any visible content before sharing. A downloaded clip or image can contain identifying information even after metadata removal.

## Model downloads and device settings

- The device summary reads CPU, memory, GPU data and free bytes on the model volume. It uses operating system APIs, a fixed local NVIDIA utility when present and the selected ComfyUI server. Use a trusted local folder and verify that it belongs to that server. If you rely only on the names returned by a separately managed server, the workbench cannot verify its files.
- A scoped plan sets the expected transfer size. A direct download requires acceptance. Optional automatic updates authorize one folder and set for that browser origin, with an immediate check, a check on startup and a further check on use after 24 hours. Clearing the preference stops future checks for this set. The separate public provider directory and API-key lock do not control weight downloads. Use `--offline` to block them.
- The local catalog fixes repositories, relative paths, license identifiers, model families and expected tensor layouts. The updater permits public, ungated same-path revisions from Hugging Face over HTTPS, checks lengths, verifies the published SHA-256 and checks the safetensors layout. Checksums verify the bytes against the selected source. They cannot establish model behavior or protect against a compromised publisher, local administrator or untrusted engine.
- Partial files stay under the selected models tree for resumption. Verified files use a digest-specific subfolder. A changed set gets a local version record after complete verification. Old checkpoints are retained. Review disk usage and back up files before manual cleanup.
- Optional local storage contains a hash of the folder with the chosen set, or the chosen framing, quality, style, format and duration. It does not store the folder path, media, seeds, narration or prompts in these preferences. A folder hash can still identify a known path. Different browser profiles and local ports have separate settings.

## Usage and desktop display

Usage is local to the tab. The app keeps aggregate counts, recent connection summaries and up to 60 finished requests in memory. No paid health probes run. The widget reads this local state and needs its parent tab. A separate tab gets separate counters. Clearing history does not refund model calls or restore a bridge's quota.

- The optional CSV includes UTC time, slot letter, provider, API variant, billing source, approval outcome, channel, role number, outcome, error category, timing and reported input/output counts. It omits keys, ports, model IDs, prompts, role names and replies. Review it before sharing.
- The desktop window can show provider and model information. Turn on **Hide names** before screen sharing. Each status reflects a recent action in this tab. It cannot verify service availability.
- Built-in icon selections, colors, pins and widget display settings are browser preferences. The image picker accepts PNG, JPEG and WebP locally. A chosen image is rendered in memory for this tab and is not stored with presets. A screen capture can still reveal it.
- The public directory and update preferences are also browser-local. On a shared device clear site data after closing the app.

## Before sharing anything

- **Save completed results** writes visible completed role names and replies to a plain text file. A reply may contain quoted inputs and secrets. Check before saving or sharing. Graph and image downloads have separate controls.
- Profile exports contain provider choices, model IDs, local ports and workbench settings. Flow files also contain role instructions. Treat both as potentially sensitive.
- The app excludes designated credential fields, task text and responses from those exports. It cannot reliably detect secrets you type into instructions, names or other free text. Review the actual file.
- Starter clients include the selected endpoint and model ID. Environment variables are plaintext within the process and can be inherited by child processes.
- An imported workflow cannot specify an arbitrary remote host or execute shell commands, but its text can steer model output and its selections can route information to multiple services. Review each destination and all instructions.
- The bridge's temporary bearer key authorizes requests until expiration, revocation or exhaustion. Stop it when finished. Close the app explicitly on a shared computer.
- `--offline` applies to the running ModelBridge process. It does not block external links, provider behavior, separately launched scripts or exported clients.
- Updates to public metadata do not install code. Review new executable versions separately.

## Privacy and service terms

The project does not operate a forwarding service, analytics endpoint or ad service inside the app. The local program handles the account keys you supply in memory. Use a trusted browser profile without untrusted extensions. A browser or OS can retain clipboard entries, backups, downloads and crash data. Automatic public checks are off by default. When you choose one, GitHub, Google and OpenRouter receive normal network metadata. Browser storage may retain public model IDs and preferences.

Read [service requirements](THIRD_PARTY.md) and review your provider's privacy policy before submitting anything. Each cloud role can receive the full task, role instructions and selected upstream replies. The providers, installed clients and local servers you choose control their own data processing, retention and billing. To avoid direct cloud calls, launch with `--offline` and verify that local software will not forward the data. Keep the temporary API for your own use on the same machine.

## Reporting a problem

Do not put credentials, live private prompts, private addresses, personal information, screenshots with secrets, or exploitable details in a public issue. For routine integration problems provide a redacted status code, application version, provider name and synthetic public input. For a sensitive report use a private channel designated by the project owner when available.
