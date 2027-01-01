# QZ ModelBridge

[查看已公開的 Windows 版本](https://github.com/louis960126/qz-modelbridge/releases/latest) · [網站教學](https://chichigame.cc/app-modelbridge.html) · [MIT 授權](LICENSE) · [服務條款與限制](THIRD_PARTY.md)

[English](README.md) · [一鍵製片教學](docs/film.zh-TW.md) · [繁中操作手冊](docs/quickstart.zh-TW.md) · [原廠登入與權限](docs/apps.zh-TW.md) · [圖片與影片](docs/comfy.zh-TW.md) · [隱私說明](SECURITY.md)

**輸入一段畫面描述，或選一張照片。讓本機電腦把它做成短片。** ModelBridge 會依配備建議模型和畫質，核對缺檔，自動完成生成、旁白、字幕和剪輯。需要多人分工時，還能把 ComfyUI 放進代理人組織圖。

本手冊適用 **0.6.0**。請先核對左上角版本。準備好本機 ComfyUI，按「雙鏡頭旁白」試聽，再按「一鍵產生影片」。第一次缺檔時，確認模型條款及下載量後即可接著製片。模型自動更新可另行開啟。直接製片免註冊、免 API 金鑰。

![一鍵製片會顯示配備、建議、模型狀態與製作進度。](docs/img/film-zh.png)

## 先選最適合你的入口

**Windows x64**　完整解壓縮，按兩下 `QZ ModelBridge.exe`，保留啟動視窗。離線操作手冊在 `Start.html`。這份可攜版尚未簽章，請先核對來源與檔案指紋。

**原始碼**　在專案資料夾使用 Node.js 22.17 以上版本執行下列指令，不用安裝其他套件。

```sh
node app.cjs
```

| 你手邊的工具 | 第一步 |
| --- | --- |
| 本機 ComfyUI 與 Windows | 把該環境的 `python.exe` 拖到 `Start-with-ComfyUI.cmd`，或連到已在運作的本機服務。先看[一鍵製片](docs/film.zh-TW.md)，離線手冊是 `Film-zh.html`。 |
| 已用 ChatGPT 登入 Codex，或用 Google 登入 Antigravity | 開啟「應用程式授權」→「檢查連線」。確認用量來源並選模型，再按「建立三人團隊」。[看完整授權流程](docs/apps.zh-TW.md) |
| Claude 桌面版免費方案 | 選手動角色，把任務複製到 Claude，貼回回覆再核准。付費訂閱也採手動交接。自動派工請另用 Anthropic API。[看方案差異](docs/apps.zh-TW.md) |
| 照片、文字或旁白 | 到「圖片與影片」→「照片做影片」。可直接輸出 MP4 或 WebM，不用連接模型。 |
| 本機 ComfyUI | 先啟動它。在「代理人團隊」選「新增 ComfyUI 節點」，或匯入[兩張圖剪成影片](examples/comfy-montage.zh-TW.json)的分工範本。[看操作步驟](docs/comfy.zh-TW.md) |
| Ollama 或 LM Studio | 先啟動本機服務，在「模型工作台」按「偵測本機服務」並選一個文字模型。其他相容服務可手動填連接埠。 |
| 供應商 API 金鑰 | 選擇介面與模型 ID，確認計費再送出。可以匯入[兩人分析、一人整合](examples/openai-team.zh-TW.json)的流程，也可匯出 Python 或 Node.js 串接程式。 |

**想限定原廠帳戶和本機工具**，打開「連線設定」→「停用雲端 API 金鑰」。確認後會清除這個分頁的雲端金鑰，停止使用這類金鑰的轉接。原廠方案及本機轉送仍可能計費。重新整理後請確認頁面上方的提示。

只使用本機模型和 ComfyUI 時可用 `Local-only.cmd` 或 `node app.cjs --offline`。這會關閉工作台的雲端直連、應用程式連線、公開資料更新及模型下載。本機服務及其他程式仍可自行連網。

## 從一張圖開始做影片

在 **代理人團隊** 選 **SDXL 產圖 → Wan 2.2 圖片轉影片**。先讓 SDXL 產圖，確認首幀和動作，再交給本機的 Wan 2.2 TI2V 5B。已經有圖時，按圖片成果旁的 **用這張圖做 Wan 影片**，或到 **圖片與影片 → AI 生成影片 → 圖片轉影片 · Wan 2.2** 選取圖檔。

- [兩個本機節點](examples/comfy-i2v.zh-TW.json) 由你自己寫提示詞。第一次先用 832 × 480、49 格。
- [Codex 五角色範本](examples/codex-i2v.zh-TW.json) 由兩位角色分別設計構圖和動作。SDXL 交圖給 Wan，最後一位文字角色整理規格。三次文字派工使用原廠額度。範本使用燈塔與海浪當例子，換題材時記得調整角色指令和負向提示詞。
- [檢查模型、首幀和重試方式](docs/comfy.zh-TW.md)。圖片和影片需在離開分頁前分別下載。預覽與匯出只在本機處理，文字角色只收到成果摘要。

## 把三句話做成 9 秒短片

1. 在同一台電腦啟動 ComfyUI。到「代理人團隊」→「匯入代理人分工」，開啟 [codex-video.zh-TW.json](examples/codex-video.zh-TW.json)。匯入會取代舊連線、任務和成果，請先另存要保留的資料。
2. 在「應用程式授權」檢查 Codex 登入狀態，核對用量來源和模型。回到組織圖，點選直式影片節點，確認「本機連接埠」與 ComfyUI 相同。範本預設為 `8188`。
3. 交代任務，例如「為週末海岸單車活動寫三句邀請，每行一句，依序介紹集合、出發和看海」。執行團隊，先核准文案。下一步會列出文字卡內容。可修改成三行，每行一張，每張 3 秒，再按「核准並送出」。
4. 點選影片節點播放並下載 MP4。想加旁白或改長度，按「編輯文字卡與旁白」。影片在這個分頁合成，離開前請先下載。

**不用文字模型也能做**。有 ComfyUI 可匯入[純文字卡範本](examples/comfy-cards.zh-TW.json)，直接填入三行任務。只用瀏覽器則到「照片做影片」，每行輸入一句，按「加入文字卡」→「輸出影片」。[查看圖片格式、影片模型和操作限制](docs/comfy.zh-TW.md)。

![在本機調整文字卡順序、字幕、時間和畫面比例，預覽後下載影片。](docs/img/movie-zh.png)

## 掌握分工、費用與核准

- 全隊共 **1 至 32 個角色**，每個 ComfyUI 或剪輯節點也占一個名額。文字角色可用 A 到 H 共 **8 組連線**。同時執行上限 **1 至 8**，預設 3。手動交接及影音製作會逐一核准，實際速度也受交接順序、硬體和原廠限制影響。
- 每個文字角色會收到任務、自己的職責與勾選的前一步成果。若它連到雲端，本機產生的文字也可能送出。圖片和影片只提供文字摘要。每次組合輸入上限 64 KiB。
- 檢查「訂閱版」、「免費方案」、「API 金鑰計費」或「待確認」標示。原廠訂閱可能另有額度及加購設定，混用計費 API 會多一次確認。原廠連線失敗不會自動改走 API。
- 原廠程式交付的文字需要你核准。Codex 在這裡使用受限的文字交付工具。Codex 登入限本機開源用途，不可用於商業或託管服務。Antigravity 及預覽中的 Copilot CLI 各有自己的限制。[查看權限與登入教學](docs/apps.zh-TW.md)
- 「下載已完成成果」會另存文字。圖片可選 PNG、JPG 或 WebP，影片可選 MP4 或 WebM，請分別下載。「匯出代理人分工」不含任務欄、金鑰和回覆，但會保留角色指令與匯入的圖片工作流程。分享前請檢查提示詞和模型檔名。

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

[操作手冊](docs/quickstart.zh-TW.md) · [API 與命令列](docs/workflows.md) · [規格與模型更新](docs/maintenance.md)

## 回到桌面看進度

「使用監控」顯示請求、原廠回報的 token、核准狀態與耗時。可釘選 A 到 H 和 ComfyUI 圖塊，挑圖示或載入自己的圖片。支援的瀏覽器可用置頂子母畫面，也能改開一般小窗。分享畫面前可隱藏名稱，使用中請保留原分頁。

![先前 0.2.0 使用 OpenAI Responses 的實測，兩人平行啟動，第三人在兩份分析完成後接手。](docs/img/monitor-zh.png)

**實測範圍**　已用 Codex 訂閱、ComfyUI 0.50.0 與 RTX 5070 Ti 跑通五角色分工。SDXL 的 1280 × 704 圖片經確認後成為 Wan 2.2 的首幀，輸出 121 格、每秒 24 格的無聲 MP4。這是單機實測，其他環境的速度和可用格式可能不同。舊版另測過 Wan 2.1 文字生成影片、Antigravity 原廠帳戶、Claude 桌面版手動交接與 32 角色本機測試。Copilot CLI 尚未用已登入帳戶驗證。

**版本更新**　公開資料預設不自動檢查。開啟後每隔七天在下次使用時檢查。公開資料與授權模型清單分開控制，保留你選的模型 ID。原廠可能改變別名指向。新協定需要另行驗證與改版。

## 開發與發行

以 `node --test` 進行本機測試。建置可攜版請用 Node.js 26 執行 `node build.cjs`。Windows 包附執行環境的授權說明。原廠應用程式需自行安裝與登入。

[問題回報](CONTRIBUTING.md) · [資料與隱私](SECURITY.md) · [版本紀錄](CHANGELOG.md)

本工具的自有程式採 [MIT 授權](LICENSE)。[各家服務與 Node.js 執行環境](THIRD_PARTY.md)另有使用條件。如果工具替你省下串接時間，歡迎在 GitHub 按星，幫助其他開發者找到它。
