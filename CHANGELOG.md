# Changelog

[English quick start](README.md) · [繁體中文快速上手](README.zh-TW.md)

## 0.6.0 — One-click video / 一鍵製片

- Choose text or a photo. Render up to four text shots or animate one image. Export MP4 or WebM with optional local Windows narration, subtitles and SRT. [Walkthrough](docs/film.md).
- Start with hardware-based presets for SDXL + Wan 2.2, direct Wan 2.2 or Wan 2.1 Lite. Selectively resume missing files and verify compatible model revisions. Automatic checks for weights are off by default.
- Launch a trusted ComfyUI installation alongside the workbench on Windows. Review partial jobs in the same tab before resuming. The optional shot planner uses a local model or an authorized Codex connection.
- [一鍵製片](docs/film.zh-TW.md)依配備推薦方案，一次完成繪圖、首幀交接、旁白、字幕、剪輯及下載。可選擇只更新這組相容模型，保留舊版。

## 0.5.0 — Image to video

- Pass a reviewed SDXL result to a local Wan 2.2 TI2V 5B node. Choose a separate text role for motion or use the task.
- Preview the center crop and verify the source and temporary PNG before queuing. A standalone first frame can also come from a local PNG, JPEG or WebP.
- Choose a local two-node or a five-role Codex example. Review negative prompts, image guidance and 24 fps output settings. Track native sampler steps where available.

**繁中摘要**　把 SDXL 成圖交給 Wan 2.2 當首幀，核准前看構圖和動作提示。新增本機雙節點與 Codex 五角色範本、圖片引導強度和取樣進度。[圖片轉影片教學](docs/comfy.zh-TW.md)

## 0.4.0 — ComfyUI nodes in agent teams and local video editing

- Attach a ComfyUI node to an agent. Review the exact text, model files and settings before each submission. Send ordered image results to a local editing node and inspect the output in the team.
- Export PNG, JPG and WebP. Edit captions, timings, transitions, narration and framing. Download MP4 or WebM in compatible browsers.
- Generate card backgrounds with built-in ComfyUI nodes. A separate Wan 2.1 path requires compatible local models. Only frame handling and encoding were checked for that path, without weight inference.
- Import [a Codex video brief](examples/codex-video.en.json), [cards without a text model](examples/comfy-cards.en.json) or [two images and a video editor](examples/comfy-montage.en.json). Keep interactive flows in the workbench. Existing text flows still open.
- Updated Traditional Chinese controls, help and billing messages. [Images & video guide](docs/comfy.md)

**繁中摘要**　ComfyUI 已加入代理人組織圖，可逐步確認文案、製作圖片並剪成影片。另可用自己的照片、文字與旁白，在本機輸出 MP4 或 WebM。圖片新增 JPG 和 WebP。調整台灣用語與雲端金鑰提示。[操作教學](docs/comfy.zh-TW.md)

## 0.3.0 — First public release

- Licensed the project under MIT. Bundled the runtime notices and linked provider conditions in both languages.
- Kept Claude Desktop handoffs manual and the Anthropic API separate. The public build includes six fixed cloud API profiles and three local profiles.
- Made public updates opt-in. Seven machine-readable sources replace automated reads of documentation pages.

- **Account access on Windows**. Choose a model in a signed original client, review the billing source and approve individual text handoffs. Codex and Antigravity ran live. Copilot CLI is a preview and still needs authenticated verification. Claude Desktop supports manual copy, paste and approval.
- **Block metered APIs**. Clear cloud keys and disable this tab’s cloud API calls and related bridges. Original clients and local endpoints remain available. Their own usage policies apply.
- **Teams**. Set 1–32 roles, 1–8 concurrent roles and up to eight model connections. Assign connections across branches, inspect final output, download visible completed results and retry affected roles. A tab-specific queue keeps eight concurrent approvals responsive.
- **ComfyUI**. Open an approved result as a palette or prompt. Import a restricted API graph, inspect model requirements, track jobs, download a sanitized PNG or resize one picture to four formats. Palettes and resizing work without model weights.
- **Monitoring**. Check billing labels, quota snapshots where available and handoff status. Include ComfyUI on the desktop widget. The image queue stays separate from token totals.
- **Examples**. Open a [Codex palette team](examples/codex-palette.en.json) in the editor or an [API palette graph](examples/brand-palette.api.json) in ComfyUI. [Detailed guides](docs/apps.md) cover login and review.

**繁中摘要**　新增原廠帳戶、逐份核准、可調分工與並行數、批次下載、ComfyUI 色票與多尺寸輸出，監控補上用量來源及核准狀態。[授權分工教學](docs/apps.zh-TW.md) · [ComfyUI 教學](docs/comfy.zh-TW.md)

## 0.2.0 — Local build

- **Usage.** Inspect requests, successes, problems, reported tokens and elapsed time for the current tab. Local API traffic includes the upstream calls made by individual roles.
- **Desktop widget.** Choose from 12 icons, 8 colors or an in-memory image. Pin connections A–H, hide names or use a compact layout. Picture-in-Picture keeps the widget on top in supported browsers. A separate window is also available.
- **Request history.** Export up to 60 finished calls as CSV. Clearing activity leaves the remaining bridge allowance unchanged. Display preferences exclude tasks, keys and usage history.
- **Examples.** Import the OpenAI Responses workflow in [English](examples/openai-team.en.json) or [Traditional Chinese](examples/openai-team.zh-TW.json). Both pause before the final role and cap each output at 1,400 tokens.

**繁中摘要**　「使用監控」按目前分頁統計模型請求，包含本機 API 轉接的各角色，最近 60 筆已結束請求可匯出 CSV。可替 A 到 H 選圖示、顏色與釘選狀態，桌面小窗支援隱藏名稱及精簡排列。另附中英文 OpenAI 三人團隊流程。

## 0.1.0

- Connected local and cloud text models through ten profiles. Added side-by-side comparison, public model directories and API version selection.
- Added Python and Node.js starter clients, reusable connection files and a short-lived Chat Completions bridge.
- Added role-based workflows with parallel stages, optional pauses, selective retries, flow import and export, CLI execution and a single team endpoint.

**繁中摘要**　支援十種連線、雙模型比較、官方型號目錄、Python 與 Node.js 範例。代理人團隊可分階段執行、指定上游、失敗續跑，也能把流程交給命令列或本機 API。
