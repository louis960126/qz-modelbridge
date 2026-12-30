# QZ ModelBridge

[下載 Windows x64 免安裝版](https://github.com/louis960126/qz-modelbridge/releases/tag/v0.3.0) · [三人實作教學](https://chichigame.cc/app-modelbridge.html) · [MIT 授權](LICENSE) · [服務條款與限制](THIRD_PARTY.md)

[English](README.md) · [繁中操作手冊](docs/quickstart.zh-TW.md) · [原廠登入與權限](docs/apps.zh-TW.md) · [ComfyUI 教學](docs/comfy.zh-TW.md) · [隱私說明](SECURITY.md)

**兩位代理人分頭處理同一份需求，你逐份核准，再由第三位整合。** 把最終配色帶到本機 ComfyUI，就能取得一張可下載的 PNG。也可以整批下載團隊的文字成果。

在同一台電腦選模型、看分工、管理資料交給誰。多個角色可以共用一個帳戶，不必申請 ModelBridge 帳號。軟體沒有附模型、原廠帳戶或金鑰。

![兩個模型分頭評估，再交給第三位角色整合。](docs/img/team-zh.png)

## 先選最適合你的入口

**Windows x64**　完整解壓縮，按兩下 `QZ ModelBridge.exe`，保留啟動視窗。離線操作手冊在 `Start.html`。這份可攜版尚未簽章，請先核對來源與檔案指紋。

**原始碼**　在專案資料夾使用 Node.js 22.17 以上版本執行下列指令，不用安裝其他套件。

```sh
node app.cjs
```

| 你手邊的工具 | 第一步 |
| --- | --- |
| 已用 ChatGPT 登入 Codex，或用 Google 登入 Antigravity | 開啟「應用程式授權」→「檢查連線」。確認用量來源並選模型，再按「建立三人團隊」。[看完整授權流程](docs/apps.zh-TW.md) |
| Claude 桌面版免費方案 | 選手動角色，把任務複製到 Claude，貼回回覆再核准。付費訂閱也採手動交接。自動派工請另用 Anthropic API。[看方案差異](docs/apps.zh-TW.md) |
| 本機 ComfyUI | 先啟動它，進「ComfyUI 繪圖」確認連接埠，製作[五色色票](examples/brand-palette.api.json)。色票與圖片套尺寸不需繪圖模型或金鑰。[看操作步驟](docs/comfy.zh-TW.md) |
| Ollama 或 LM Studio | 先啟動本機服務，在「模型工作台」按「偵測本機服務」並選一個文字模型。其他相容服務可手動填連接埠。 |
| 供應商 API 金鑰 | 選擇介面與模型 ID，確認計費再送出。可以匯入[兩人分析、一人整合](examples/openai-team.zh-TW.json)的流程，也可匯出 Python 或 Node.js 串接程式。 |

**想限定原廠帳戶和本機工具**，打開「連線設定」→「封鎖計費 API」。確認後清除本分頁的雲端金鑰，停止使用這類金鑰的轉接。原廠方案及本機轉送仍可能計費。重新整理後請確認頁面上方的封鎖提示。

只使用本機模型和 ComfyUI 時可用 `Local-only.cmd` 或 `node app.cjs --offline`。這會關閉工作台的雲端直連、應用程式連線與公開查新。本機服務及其他程式仍可自行連網。

## 用三個角色完成一組品牌色票

1. 在「應用程式授權」確認 Codex 的原廠登入與用量標示，選一個模型。到「代理人團隊」按「匯入流程」，開啟 [codex-palette.zh-TW.json](examples/codex-palette.zh-TW.json)。範本不含帳號或固定模型 ID，確認連線後使用你選的模型。匯入會取代現有連線、任務和成果，請先另存需要保留的資料。
2. 填入簡短需求，例如「設計海邊自行車租借站的手機預約頁，旅客會在日照下使用，要分得清主按鈕與剩餘車輛不足的提醒」。核對三個角色的接收端並執行。
3. 逐份核准色彩設計與易讀性檢查。拒絕其中一份，整合者就會等待。補跑未完成部分後，整合者會依要求列出五個 HEX 色碼。
4. 在最終成果按「帶到 ComfyUI」。核對色碼後選「檢查並排隊」，確認才送出。完成後檢視預覽並下載 PNG。

想用其他模型，先設好文字連線，再到「ComfyUI 繪圖」→「品牌色票」按「套用配色三人組」。有現成色碼也可以直接填入。

![使用 ComfyUI 內建節點做出的五色色票。](docs/img/comfy-zh.png)

## 掌握分工、費用與核准

- 全隊 **1 至 32 個角色**，共用 A 到 H 最多 **8 組連線**。同時執行上限可選 **1 至 8**，預設 3。相依順序、硬體和原廠限制會影響實際並行數。手動角色會在同階段自動工作結束後逐份處理。
- 每個角色都會收到完整任務、自己的職責與勾選的直接上游成果。若整合者連雲端，上游的本機結果也會送給它。每次組合輸入上限 64 KiB。
- 檢查「訂閱版」、「免費方案」、「API 金鑰計費」或「待確認」標示。原廠訂閱可能另有額度及加購設定，混用計費 API 會多一次確認。原廠連線失敗不會自動改走 API。
- 原廠程式交付的文字需要你核准。Codex 在這裡使用受限的文字交付工具。Codex 登入限本機開源用途，不可用於商業或託管服務。Antigravity 及預覽中的 Copilot CLI 各有自己的限制。[查看權限與登入教學](docs/apps.zh-TW.md)
- 在「成果篩選」選擇要看的角色，再按「下載已完成成果」另存成一份純文字檔。若下次想沿用分工，請按「匯出流程」，檔案不含任務、金鑰欄與回覆。

![連線前可以看到各個原廠程式及訂閱、待確認和手動標示。](docs/img/apps-zh.png)

## 接到自己的程式

本機文字服務及 API 金鑰連線可轉接到 `127.0.0.1` 上相容 Chat Completions 的端點。單模型在「本機 API」使用 `qz-bridge`。團隊保留一位最終交付者，關閉階段暫停後按「轉成本機 API」，使用 `qz-team`。只會回傳最後一位的文字。訂閱與手動交接限在互動頁使用。

每次啟用最長 30 分鐘或 20 次單模型請求。團隊每輪保留全隊的次數，所以最多 20 人，可跑輪數是 20 除以人數後無條件捨去。失敗也計入。互動頁與本機或 API 金鑰的命令列流程仍可使用 32 人。

| 文字服務 | 介面 |
| --- | --- |
| Ollama | 原生 `/api/chat` |
| LM Studio、其他本機 OpenAI 相容服務 | 視伺服器支援選 Chat Completions 或 Responses |
| OpenAI、OpenRouter、Groq | Responses 或 Chat Completions |
| Anthropic Claude | Messages，可選 `anthropic-version` |
| Google Gemini | `v1beta` 或 `v1` 的 `generateContent` 與串流介面 |
| Mistral AI | 限商務客戶使用 Chat Completions |

使用前請核對[服務資格與資料去向](THIRD_PARTY.md)。Gemini API 限開放地區、年滿 18 歲的專業或商務開發者使用，免費額度不可傳送個資和機密。僅限同一人於同一台電腦使用本機 API，請勿分享帳戶或金鑰。

「串接程式」可匯出 Python 3.10+ 和 Node.js 22+ 用戶端，內附 `ask` 函式。下列指令只檢查流程，不讀取金鑰或派工。

```sh
node app.cjs --flow examples/openai-team.zh-TW.json
```

[操作手冊](docs/quickstart.zh-TW.md) · [API 與命令列](docs/workflows.md) · [規格與型號更新](docs/maintenance.md)

## 回到桌面看進度

「使用監控」顯示請求、原廠回報的 token、核准狀態與耗時。可釘選 A 到 H 和 ComfyUI 圖塊，挑圖示或載入自己的圖片。支援的瀏覽器可用置頂子母畫面，也能改開一般小窗。分享畫面前可隱藏名稱，使用中請保留原分頁。

![先前 0.2.0 使用 OpenAI Responses 的實測，兩人平行啟動，第三人在兩份分析完成後接手。](docs/img/monitor-zh.png)

**實測範圍**　開發期間，Codex、Antigravity 已用原廠帳戶完成文字派工和核准。Claude 桌面版手動交接用受控文字驗證，Copilot CLI 尚未用已登入帳戶驗證。ComfyUI 0.50.0 已完成色票與圖片套尺寸，未驗證繪圖模型推論。32 人壓力測試使用本機 HTTP 測試端。上圖是 0.2.0 的 OpenAI API 實測。

**版本查新**　公開資料預設不查新。開啟後每隔七天在下次使用時檢查。公開資料與授權模型清單分開控制，保留你選的模型 ID。原廠可能改變別名指向。新協定需要另行驗證與改版。

## 開發與發行

以 `node --test` 進行本機測試。建置可攜版請用 Node.js 26 執行 `node build.cjs`。Windows 包附執行環境的授權說明。原廠應用程式需自行安裝與登入。

[問題回報](CONTRIBUTING.md) · [資料與隱私](SECURITY.md) · [版本紀錄](CHANGELOG.md)

本工具的自有程式採 [MIT 授權](LICENSE)。[各家服務與 Node.js 執行環境](THIRD_PARTY.md)另有使用條件。如果工具替你省下串接時間，歡迎在 GitHub 按星，幫助其他開發者找到它。
