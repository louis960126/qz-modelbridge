# QZ ModelBridge

[Download for Windows x64](https://github.com/louis960126/qz-modelbridge/releases/tag/v0.3.0) · [Three-agent walkthrough](https://chichigame.cc/app-modelbridge.html) · [MIT](LICENSE) · [Service terms](THIRD_PARTY.md)

[繁體中文](README.zh-TW.md) · [App access](docs/apps.md) · [ComfyUI](docs/comfy.md) · [API and CLI](docs/workflows.md) · [Privacy](SECURITY.md)

**Give two models the same brief, review their work and let a third model combine it.** Open the approved result in a local ComfyUI workflow or save the team's work as plain text.

QZ ModelBridge runs on your machine. Pick a model for each role, check who will receive each answer and track progress in a desktop widget. You can use a single account for multiple roles. No ModelBridge account, bundled models or embedded provider keys.

![A two-branch workflow in the agent editor. Each branch has its own connection and passes its result to the final role.](docs/img/team.png)

## Start with what you have

**Windows x64** — Extract the whole ZIP, open `QZ ModelBridge.exe` and keep the terminal open. Read `Guide.html` offline. This portable build is unsigned. Verify the source and checksum before running it.

**From source** — Use Node.js 22.17 or later in the project folder. No package installation is needed.

```sh
node app.cjs
```

| You already have | Your first step |
| --- | --- |
| Codex with ChatGPT or Antigravity with Google | On Windows, go to **App access** → **Check connection**. Check your plan, choose a model, then select **Team of three**. [Review a real handoff](docs/apps.md) |
| Claude Desktop on Free | Use the manual role. Copy an assignment into Claude, paste its reply back and approve it. All Claude.ai plans use this manual path. For automation, choose the separately billed Anthropic API. [See provider requirements](docs/apps.md) |
| ComfyUI on this computer | Start it, open **ComfyUI**, check the port and render a [five-color palette](examples/brand-palette.api.json) with built-in nodes. No image weights or API key required. [Make a PNG](docs/comfy.md) |
| Ollama or LM Studio | Start the local server, click **Detect local servers** and select a text model. Use **Local OpenAI-compatible** for other loopback servers. |
| A provider API key | Choose the API and model ID. Review billing before sending. Try [two branches and a final review](examples/openai-team.en.json) or export a Python or Node.js starter client. |

**Want to use only your app accounts and local tools?** Open **Connections → Block metered APIs**. Confirm to clear cloud keys and stop cloud-key bridges in this tab. App subscriptions and local forwarding can still have costs. The block applies to this tab, including eligible reloads. Check the banner before dispatch.

Use `Local-only.cmd` or `node app.cjs --offline` for local models and ComfyUI. This disables app connections, public updates and direct cloud calls in ModelBridge. Other software can still access the network.

## Make a brand palette with three agents

1. In **App access**, check your installed Codex client, confirm the billing label and select a model. In **Agent team** → **Import flow**, open [codex-palette.en.json](examples/codex-palette.en.json). The template has no credentials and keeps the model field empty until you connect. Import replaces connections, tasks and results, so save your work first.
2. Enter a short brief. Try “Design a booking page for a bicycle rental shop. It must work in bright sunlight. Make a low-availability warning easy to spot.” Review all three destinations and run the team.
3. Review the color proposal and readability review separately. Declining blocks the dependent editor. Resume to run only the unfinished work. The editor returns five HEX colors.
4. Choose **Open in ComfyUI** on the approved final reply. Review the swatches and click **Review and queue**. Check the preview and download the PNG. Sending text to the image editor alone never queues an image.

Prefer another model? Set up your text connections, then choose **ComfyUI → Color palette → Set up palette team**. You can also enter your own colors directly.

![Five colors rendered by a local ComfyUI server with built-in nodes.](docs/img/comfy.png)

## Control each handoff

- Create **1–32 roles** on up to **8 connections**. Choose **1–8 concurrent roles**, default 3. Dependencies, service limits and hardware can reduce throughput. Manual roles run one at a time after automatic work in each stage.
- Each role receives the full task, its instructions and selected parent replies. A cloud role can receive text from a local role. The assembled input limit is 64 KiB per call.
- Check the **Subscription**, **Free plan**, **Metered API key** or unverified label. App plans can have limits or paid overages. Mixed runs need extra confirmation. There is no automatic fallback to a paid API key.
- Native clients require interactive text approval. Codex offers a narrowly scoped text submission tool. Codex app-server sign-in is for local, open-source use and cannot be used in a commercial or hosted service. Antigravity and the Copilot CLI preview have their own controls. [Read limitations and sign-in steps](docs/apps.md).
- Filter by final output or issues. **Save completed results** writes visible completed replies and role names to a text file. **Export flow** saves the reusable setup and leaves out task, keys and replies.

![Windows app checks and billing labels before connecting.](docs/img/apps.png)

## Connect your own program

Local text services and API-key connections can run through a short-lived Chat Completions interface on `127.0.0.1`. For one model, choose **Local API** and `qz-bridge`. For a team, keep one final role, turn off stage pauses and select **Use as API** with `qz-team`. Only the final role's text is returned. App subscriptions and manual handoffs stay in the interactive UI.

A bridge lasts up to 30 minutes or 20 single-model attempts. Teams reserve a whole round of calls, so the bridge accepts at most 20 roles and `floor(20 / roles)` runs. Failed runs count. The CLI and interactive editor support all 32 roles for local and API-key workflows.

| Text service | Interface |
| --- | --- |
| Ollama | Native `/api/chat` |
| LM Studio, local OpenAI-compatible | Chat Completions or Responses, subject to server support |
| OpenAI, OpenRouter, Groq | Responses or Chat Completions |
| Anthropic Claude | Messages with selectable `anthropic-version` |
| Google Gemini | `generateContent` and streaming on `v1beta` or `v1` |
| Mistral AI | Chat Completions for business customers |

Bring your own credentials and check the [service requirements](THIRD_PARTY.md) before connecting. Gemini API access is for professional or business developers aged 18+ in supported regions. Keep private information out of unpaid requests. Use the local bridge only for your own programs on this computer. Never publish a key or share an account.

**Starter code** generates Python 3.10+ and Node.js 22+ clients with an `ask` function. Review your saved team without loading a key or sending a task with the following command.

```sh
node app.cjs --flow examples/openai-team.en.json
```

[Run a workflow, use the streaming endpoint or inspect JSON](docs/workflows.md) · [Version checks and model IDs](docs/maintenance.md)

## Know what ran

Use **Usage** to review calls, available token counts, handoff decisions and elapsed times. Pin A–H and the ComfyUI tile, choose icons or add your own image. The desktop widget uses Picture-in-Picture where available and has a standard window fallback. **Hide names** helps during screen sharing. Keep the parent tab open.

![A prior 0.2.0 OpenAI Responses run with two parallel calls followed by one synthesis.](docs/img/monitor.png)

**Test scope** — In development, signed-in Codex and Antigravity clients completed text assignments with approval. Claude Desktop's manual path was exercised with controlled replies. Copilot CLI has not been verified with an authenticated account. Local ComfyUI 0.50.0 produced palettes and resizes. Checkpoint inference remains unverified. The 32-role concurrency check used a local HTTP fixture. The OpenAI API screenshot above is from a separate 0.2.0 check.

**Updates** — Public checks are opt-in. When enabled, checks run on use after seven days. Public metadata and account model lists have separate controls. Your selected model IDs stay pinned. Providers can retarget aliases. New protocols require a reviewed software change.

## Development and distribution

Run `node --test` for local checks. Build the portable executable with Node.js 26 and `node build.cjs`. Runtime notices travel with the Windows package. Official clients and their credentials stay with their providers.

[Report an issue or propose a change](CONTRIBUTING.md) · [Security and privacy](SECURITY.md) · [Changelog](CHANGELOG.md)

Our code is available under the [MIT License](LICENSE). [Third-party services and the Node.js runtime](THIRD_PARTY.md) have their own terms. If this saved you time, a GitHub star helps other developers find it.
