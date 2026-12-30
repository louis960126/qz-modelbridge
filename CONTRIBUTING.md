# Reporting problems and proposing changes

[Quick start](README.md) · [繁體中文](README.zh-TW.md) · [Security and privacy](SECURITY.md)

## Reproduce an integration issue

Choose **Connection or workflow issue** for a failing request or **Provider or API update** for an upstream change. Include the following details.

- App version from `node app.cjs --version` or the portable executable's `--version` flag, operating system and browser.
- Provider, API selection and a public model ID if appropriate. Say whether the request came from Models, Agent team, Local API, an exported client or the CLI.
- For app access, identify the CLI and version, the billing label and the stage that failed. Do not include sign-in links, login output or session data. For ComfyUI, give the version, workflow mode and relevant built-in node names. Leave out input images, graphs and file paths.
- Minimal steps, a short public prompt, expected outcome, actual outcome and a redacted status code. For provider changes, link the official contract or migration note.
- For a Usage discrepancy, specify the connections used by each role, which stages actually ran and whether the provider reported token counts. For a desktop-window issue, include whether a separate window or Picture-in-Picture opened.

Keep keys, authentication headers, private addresses, logs, original prompts, private workflows and unredacted screenshots out of public reports. Follow [SECURITY.md](SECURITY.md) for sensitive findings.

## Check a change locally

Use Node.js 22.17+ in the project directory. No dependency installation is needed.

```sh
node --test
node app.cjs --flow examples/openai-team.en.json
node app.cjs --offline --no-open
```

The middle command reviews the included workflow without reading keys or sending requests. With the final command, open the printed loopback address in your browser. Stop the process with Ctrl+C. Offline mode blocks app access, direct cloud requests and public checks in this app. It cannot control what a local server forwards.

1. Keep the change focused. Add a regression test using fixtures or loopback HTTP. Tests should run without live provider credentials, model downloads or paid requests.
2. For UI changes, check both languages, keyboard navigation and a narrow window. For usage counters, cover a successful call, a failure, missing counts and a blocked downstream role. Verify that clearing history preserves bridge quota and that CSV output excludes keys, prompts, replies and model IDs. Check **Hide names**, **Compact** and the standard window fallback. Keep the full Usage page usable without a widget.
3. For a provider adapter, check normal, partial, failed and streaming responses, then compare generated Python and Node.js requests. See [provider maintenance](docs/maintenance.md).
4. For team changes, check a 32-role workflow, an eight-call peak, a blocked branch and just its retry. Exercise app and image behavior with deterministic test doubles before any authorized live check.
5. Describe the behavior before and after, which checks ran and what remains unverified. Distinguish fixture results from live model tests. Remove private data and generated build files from proposed changes.

Contributions must be yours to share under this project's [MIT License](LICENSE). Include any applicable third-party notices. Do not commit vendor clients, credentials, model weights or copied provider pages.

## 繁體中文回報要點

請附軟體版本、系統、瀏覽器、服務、API 介面、可公開的最短重現步驟、預期與實際結果。回報用量差異時，請列出角色使用的連線、哪些階段有執行，以及服務是否回報 token 數。小窗問題請註明開啟的是子母畫面或獨立視窗。

請勿公開金鑰、標頭、原始對話、私人網址、完整日誌或未遮蔽的畫面。先以 `node --test` 執行本機測試，並清楚區分模擬回覆與真實模型驗證。提出修改時請列出尚未測過的部分。
