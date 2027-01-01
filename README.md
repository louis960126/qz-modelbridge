# QZ ModelBridge

[Latest public Windows build](https://github.com/louis960126/qz-modelbridge/releases/latest) · [Website walkthrough](https://chichigame.cc/app-modelbridge.html) · [MIT](LICENSE) · [Service terms](THIRD_PARTY.md)

[繁體中文](README.zh-TW.md) · [One-click video](docs/film.md) · [App access](docs/apps.md) · [Images & video](docs/comfy.md) · [API and CLI](docs/workflows.md) · [Privacy](SECURITY.md)

**Turn a scene description or a photo into a short video on your own computer.** ModelBridge recommends settings, checks local files and handles rendering, optional narration, captions and editing. You can also connect a ComfyUI node to an agent team.

This guide covers **0.6.0**. Check the version at the top left. Start with local ComfyUI, try **Two shots + voice** and click **Generate video**. Review any missing files, download size and terms on first use. Compatible automatic updates are optional. The standard render needs no registration or API key.

![One-click video shows hardware, a recommended workflow, model availability and progress.](docs/img/film.png)

## Start with what you have

**Windows x64** — Extract the whole ZIP, open `QZ ModelBridge.exe` and keep the terminal open. Read `Guide.html` offline. This portable build is unsigned. Verify the source and checksum before running it.

**From source** — Use Node.js 22.17 or later in the project folder. No package installation is needed.

```sh
node app.cjs
```

| You already have | Your first step |
| --- | --- |
| ComfyUI on Windows | Drag its `python.exe` onto `Start-with-ComfyUI.cmd` or connect to an existing local server. Read [One-click video](docs/film.md) or open `Film.html` offline. |
| Codex with ChatGPT or Antigravity with Google | On Windows, go to **App access** → **Check connection**. Check your plan, choose a model, then select **Team of three**. [Review a real handoff](docs/apps.md) |
| Claude Desktop on Free | Use the manual role. Copy an assignment into Claude, paste its reply back and approve it. All Claude.ai plans use this manual path. For automation, choose the separately billed Anthropic API. [See provider requirements](docs/apps.md) |
| Photos, titles or a voice recording | Open **Images & video → Photo video**. Export an MP4 or WebM directly in your browser. No models required. |
| Local ComfyUI | Start the server, open **Agent team → Add ComfyUI node** or import [two images into a video](examples/comfy-montage.en.json). [See all steps](docs/comfy.md) |
| Ollama or LM Studio | Start the local server, click **Detect local servers** and select a text model. Use **Local OpenAI-compatible** for other loopback servers. |
| A provider API key | Choose the API and model ID. Review billing before sending. Try [two branches and a final review](examples/openai-team.en.json) or export a Python or Node.js starter client. |

**Want to use only your app accounts and local tools?** Open **Connections → Block metered APIs**. Confirm to clear cloud keys and stop cloud-key bridges in this tab. App subscriptions and local forwarding can still have costs. The block applies to this tab, including eligible reloads. Check the banner before dispatch.

Use `Local-only.cmd` or `node app.cjs --offline` for local models and ComfyUI. This disables app connections, public updates, weight downloads and direct cloud calls in ModelBridge. Other software can still access the network.

## Animate a generated image

In **Agent team**, choose **SDXL image → Wan 2.2 video**. Review the generated image, crop and motion before Wan 2.2 TI2V 5B receives the first frame. Already have an image? Use **Animate with Wan** on a result or open **Images & video → AI video → Image to video · Wan 2.2** and select a file.

- [Two local nodes](examples/comfy-i2v.en.json) use your own instructions. Start at 832 × 480 and 49 frames.
- [Five-role Codex team](examples/codex-i2v.en.json) has separate composition and motion writers, an SDXL image node, a Wan video node and a delivery editor. Three text calls use your provider allowance. Adjust the lighthouse example’s instructions and negative prompt when changing subjects.
- [Check weights, the first frame and retries](docs/comfy.md). Download the image and movie separately before closing the tab. Media previews and encoding run locally. Text roles receive written summaries of media.

## Make a nine-second video from three lines

1. Start ComfyUI on the same machine. In **Agent team → Import flow**, open [codex-video.en.json](examples/codex-video.en.json). Save any work you need first. Import replaces existing connections, tasks and results.
2. In **App access**, check your Codex sign-in, billing source and model. Back in the workflow, select the video node and match the local port to your ComfyUI server. The example uses `8188`.
3. Try “Write three short lines for a coastal bike ride. Cover meeting up, setting off and reaching the sea.” Run the team and approve the copy. Review the three lines again in the node, edit as needed, and choose **Approve and queue**. Each line gets three seconds.
4. Select the finished video node to play or download the portrait MP4. Use **Edit cards & narration** to add a voice track or change the timing. Download before leaving the page.

**No text model?** With ComfyUI you can import [the card-only workflow](examples/comfy-cards.en.json) and enter three lines yourself. To work entirely in the browser, open **Photo video**, type a line per scene, click **Add title cards**, then **Export video**. [See file formats, video models and limits](docs/comfy.md).

![Edit the order, timing, captions and aspect ratio before saving the movie.](docs/img/movie.png)

## Control each handoff

- Build a team of **1–32 roles**, including media nodes. Text roles can share **8 connections**. Choose **1–8 concurrent roles**, default 3. Dependencies, hardware and service limits can reduce throughput. Manual and media reviews run one at a time.
- Each text role receives the full task, its instructions and selected parent results. A cloud role can receive text from a local role. Media results reach text roles as summaries only. The assembled text limit is 64 KiB per call.
- Check the **Subscription**, **Free plan**, **Metered API key** or unverified label. App plans can have limits or paid overages. Mixed runs need extra confirmation. There is no automatic fallback to a paid API key.
- Native clients require interactive text approval. Codex offers a narrowly scoped text submission tool. Codex app-server sign-in is for local, open-source use and cannot be used in a commercial or hosted service. Antigravity and the Copilot CLI preview have their own controls. [Read limitations and sign-in steps](docs/apps.md).
- **Save completed results** exports text. Download images as PNG, JPG or WebP and videos as MP4 or WebM separately. **Export flow** omits task fields, credentials and replies. It preserves role instructions and imported image graphs. Check prompts and model filenames before sharing.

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

**Test scope** — A signed-in Codex subscription, local ComfyUI 0.50.0 and an RTX 5070 Ti completed the five-role flow. Wan 2.2 received the approved 1280 × 704 SDXL still and generated 121 frames for a silent 24 fps MP4. Performance and codec availability depend on your setup. Earlier checks covered Wan 2.1 text to video, signed-in Antigravity, controlled manual replies from Claude Desktop and 32 roles on a local HTTP fixture. Copilot CLI has no authenticated check yet.

**Updates** — Public checks are opt-in. When enabled, checks run on use after seven days. Public metadata and account model lists have separate controls. Your selected model IDs stay pinned. Providers can retarget aliases. New protocols require a reviewed software change.

## Development and distribution

Run `node --test` for local checks. Build the portable executable with Node.js 26 and `node build.cjs`. Runtime notices travel with the Windows package. Official clients and their credentials stay with their providers.

[Report an issue or propose a change](CONTRIBUTING.md) · [Security and privacy](SECURITY.md) · [Changelog](CHANGELOG.md)

Our code is available under the [MIT License](LICENSE). [Third-party services and the Node.js runtime](THIRD_PARTY.md) have their own terms. If this saved you time, a GitHub star helps other developers find it.
