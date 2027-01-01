# Provider updates and release checks

[Project](../README.md) · [User guide](quickstart.zh-TW.md) · [Workflow API](workflows.md)

The provider updater has three separate jobs. A public directory suggests IDs. A provider's authenticated listing reflects account access at that moment. API contracts describe how to send a request. Only a successful text request verifies generation for the chosen model, interface and account.

## Local video model updates

The [video workflow](film.md) uses an independent opt-in control and six weight records in `lib/weights.json`. A provider check cannot change the weights. The video updater reads Hugging Face public metadata for the selected set only. It uses a fixed repository, path and license identifier and restricts accepted size changes to at most 1% or 4 MiB, whichever is smaller. A new revision with identical content needs no repeat download. A changed digest is verified against the metadata and the bundled tensor layout before activation.

For a new family or architecture, verify the publisher, model terms, filenames, license identifier, byte lengths, hashes and all tensor shapes. Confirm matching native nodes and dimensions in ComfyUI. Check low-space handling, interrupted download, previous versions, both offline and connected startup, file integrity and real video output before updating the catalog. Run `node --test` and rebuild the Windows executable with `node build.cjs` for distribution.

## Check the current installation

Public checks are off by default. If eligible, including OpenRouter's minimum age of 18, use **Versions → Check now**. The initial public snapshot is bundled with the app. When enabled, an automatic check is due seven days after the later of that snapshot and the last public check. Opening the app, changing sections or returning to the tab triggers a due check. Public lookups are coalesced for one minute per process.

Public lookup uses seven fixed HTTPS GET destinations. No question, credential, user-selected ID or local port is included. The application reads documents as data. Response bodies are capped, redirects are refused and external schema references are never followed. Unexpected fields cannot become routes. An unknown contract, failed source or sharp drop in coverage leaves the previous usable metadata in place.

| Reviewed contract | Exact public input | Checks |
| --- | --- | --- |
| OpenAI | [OpenAPI description](https://raw.githubusercontent.com/openai/openai-openapi/main/openapi.json) | Server, models listing, Chat Completions and Responses methods, selected request and response fields |
| Anthropic Claude | [Official SDK client](https://github.com/anthropics/anthropic-sdk-typescript/blob/main/src/client.ts) | Read one header date, require an exact match to the reviewed default and flag other dates. Check the [version history](https://platform.claude.com/docs/en/api/versioning) manually before changing the code |
| Google Gemini | [v1 discovery](https://generativelanguage.googleapis.com/$discovery/rest?version=v1) and [v1beta discovery](https://generativelanguage.googleapis.com/$discovery/rest?version=v1beta) | Both channels, method paths, listing and content-generation fields |
| OpenRouter | [OpenAPI description](https://openrouter.ai/openapi.json) | API host, model list and selected Chat Completions and Responses fields |

The OpenAPI document version and the Gemini discovery revision describe published documents. The actual path or date sent by the app is shown separately. These checks cover selected fields only. They cannot test a provider's runtime, rate limits, prices, region rules, retirement policies or every model-specific option.

Three public candidate lists refresh. OpenAI model IDs come from the same OpenAPI response used for schema checks, Anthropic IDs come from the [SDK's published type definitions](https://github.com/anthropics/anthropic-sdk-typescript/blob/main/src/resources/messages/messages.ts) and OpenRouter IDs come from its [model endpoint](https://openrouter.ai/api/v1/models). Only text candidates are sought. None of these checks executes downloaded code. Some IDs can be obsolete, restricted or unsuitable for text. Missing IDs do not establish retirement. Gemini, Groq and Mistral show a few example IDs until you load your own account list.

Public metadata and the public check preference live under `qz-specs-v2` in this browser's storage for the loopback origin. A different browser, a new port, clearing site data or private browsing can reset that preference. Use `--offline` to block ModelBridge's direct cloud and public calls from startup.

**List models** is a separate operation. It sends the appropriate key directly to the selected service through the local process when authorized. In that tab, successful lists can refresh again on use after seven days. The tab-only option can be disabled. Changing provider, key, interface or local port invalidates the old authorization. The app never stores authenticated lists in browser storage.

## Weekly maintainer check

Run the following from a clean source checkout. No package installation or API keys are needed. The first command only checks public metadata and prints JSON to standard output.

```sh
node scripts/refresh.cjs
```

Review `contracts`, `changes` and `blocked`. Compare field changes against the official documents. An exit code of 1 flags a failed or unresolved check. An exit code of 2 indicates a file or argument error. Healthy sources can still change over time.

If all checks pass and you want to ship refreshed public model IDs, run the explicit write command.

```sh
node scripts/refresh.cjs --write-models
node --test
```

This changes only `lib/models.json`. It updates the OpenAI and Anthropic candidate lists and the check time. It preserves the curated examples for the other services, including OpenRouter. Its full directory stays out of the source distribution. It refuses to write when a source fails, an interface falls outside the supported set, or more than half of a previous list of at least four entries disappears. Inspect the diff before building. No command installs a scheduled job or publishes files.

## Review breaking changes

1. Read the provider's migration guide. Confirm auth headers, stable paths, model-list pagination, token limits, text extraction, stop reasons, error bodies and streaming framing.
2. Update `lib/catalog.cjs`, `lib/transport.cjs` and, if needed, `lib/kit.cjs`. Preserve previously supported explicit pins when feasible. Add fixture tests for both the new and previous contracts. Update `lib/specs.cjs` only after review.
3. Check that the corresponding Python and Node.js exports use the correct route and headers without storing credentials. Compare a normal result with a truncated result. Check the UI in both languages and the flow CLI.
4. If authorized credentials or an existing local model are available, verify one short public prompt, streaming and the team API. Record only non-sensitive outcome metadata. Keep missing real-model coverage explicit.
5. Refresh the displayed snapshot date if the bundled contract baseline changes. Run `node --test` before building.

## Check native clients before distribution

The public API checker covers the listed HTTP contracts and model candidates. It does not patch installed clients, replace a signed executable, update a ComfyUI server or test a personal subscription. For each CLI upgrade, check detection, publisher, required flags, authentication status, model selection, permission handling and cancellation. Stop on ambiguous billing. Test a refusal, a resume and a final handoff separately. Avoid recording identifiers or account details.

- [Codex authentication](https://developers.openai.com/codex/auth/) and [app server](https://developers.openai.com/codex/app-server/) govern the provider's supported interfaces.
- Keep the Claude Desktop path manual. This build does not run Claude Code. See [Anthropic's conditions](https://code.claude.com/docs/en/legal-and-compliance).
- Check [Antigravity plans and credits](https://antigravity.google/docs/plans/) for model pools and overage settings and the [Copilot CLI ACP reference](https://docs.github.com/en/copilot/reference/copilot-cli-reference/acp-server) for supported controls.
- Review [ComfyUI server routes](https://docs.comfy.org/development/comfyui-server/comms_routes) against the installed version. Start with a weight-free palette, verify known pixels, then check a resize, queue removal and an unsupported node. Confirm model inference separately with a compatible local checkpoint.
- Import a media-only team. Decline a submission and resume without rerunning completed work. Check that a missing model stops the workflow before text dispatch, and that neither the CLI nor the text bridge accepts media roles.
- Decode exported MP4 and WebM files with an independent decoder. Check timestamps, frame counts, captions, first and last frames, order, narration timing and all three image formats. Record any simulated transport separately from actual weight inference.

No third-party app binary or model is included. Keep the project [MIT license](../LICENSE), the [third-party notices](../THIRD_PARTY.md) and the runtime license intact. Check provider terms before redistribution. A local smoke test alone cannot establish distribution rights.

## Build the portable binary

Use the intended platform and architecture. The included build script targets Node.js 26 and uses [Node's single executable application builder](https://nodejs.org/api/single-executable-applications.html). Run `node build.cjs`. The app, local modules, model metadata and UI assets are embedded in the output in `dist/`. No dependency download is required.

Check the binary with `--version`, `--help` and `--offline --no-open`. Test the extracted package on the target platform. Include the complete notices for the exact runtime used, such as the [Node 26.14.0 license](https://github.com/nodejs/node/blob/v26.14.0/LICENSE), and retain checksums. This build process does not sign binaries or publish a release.
