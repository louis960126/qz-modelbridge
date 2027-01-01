'use strict';

const LANG = {
  "zh": {
    "workspace": "工作區",
    "guardOn": "本分頁已停用雲端 API 金鑰",
    "guardOff": "本分頁可使用雲端 API 金鑰",
    "guardBlock": "停用雲端 API 金鑰",
    "guardAllow": "允許使用雲端 API 金鑰",
    "guardLimit": "只限制本分頁的雲端金鑰連線。本機轉送、原廠方案或額外用量、其他分頁與匯出的程式仍可能計費。",
    "guardNotice": "清除本分頁的雲端金鑰與帳號模型清單，停止含雲端金鑰的轉接。保留已選模型 ID、分工、結果與原廠授權。已送出的請求仍可能計費。",
    "guardUnlock": "允許重新填入金鑰並呼叫雲端 API。舊金鑰與先前的轉接不會復原。",
    "guardStorage": "瀏覽器無法記住這個設定。重新整理後請確認雲端 API 金鑰是否已停用。",
    "guarded": "本分頁已停用雲端 API 金鑰，仍可查看公開目錄。請到「連線設定」重新允許使用。",
    "teamSize": "代理人數",
    "teamShape": "分工方式",
    "applySize": "套用人數",
    "concurrency": "同時執行上限",
    "jumpRole": "查看角色",
    "distribute": "批次分派連線",
    "distributeHint": "依文字角色順序輪流分配勾選的連線。ComfyUI 節點維持原設定。請先在團隊模型連線填好模型與必要設定。套用前會顯示完整變更，還不會送出任務。",
    "allocateGroup": "分派對象",
    "everyRole": "全部角色",
    "firstRoles": "起始角色，不接收其他成果",
    "finalRoles": "最終成果，不再交給其他角色",
    "allocateNote": "有 {n} 位角色會改用其他連線。變更的角色和使用其成果的後續步驟會清除舊結果，其餘保留。",
    "chooseSlots": "請至少勾選一組可用的連線。",
    "reviewChanges": "查看變更",
    "filterResults": "成果篩選",
    "goResult": "前往個別成果",
    "issuesOnly": "需要處理",
    "countResults": "顯示 {n} / {total} 位角色",
    "saveResults": "下載已完成成果",
    "resultWarning": "將這個檢視中已完成的 {n} 份成果另存成一份純文字檔，內含角色名稱和回覆。請先檢查成果中是否有個資、機密或被引用的任務內容。",
    "resultPrivate": "成果可能含金鑰，已停止下載。請先檢查個別內容。",
    "retained": "本次會將先前已完成的成果交給下列角色，請重新確認接收端。",
    "runSummary": "本次最多派出 {n} 份",
    "assignedBudget": "全隊分配",
    "billingCount": "{kind} × {n}",
    "outputBudget": "API 金鑰計費的輸出上限合計 {n} tokens，另計輸入。實際費用依原廠為準。",
    "pendingSize": "尚未套用新的分工。請先套用，或改回原來的人數與分工方式。",
    "shapeKeep": "保留原有職責",
    "shapeMerge": "先分工再整合",
    "shapeChain": "逐一接力",
    "shapeIndependent": "各自獨立",
    "resizeWarning": "將建立 {n} 個角色，指定的分工方式會更新組織圖並清除舊成果。保留原任務與連線，不會送出請求。",
    "capacityText": "{n} 個角色 · {stages} 階段 · 上限 {cap}，依目前分工最多同時 {peak} 個。角色可共用 A–H。可用額度與速率以原廠為準。",
    "progressText": "已完成 {done}/{total} · 執行中 {active} · 等待 {waiting} · 需處理 {failed}",
    "relaySize": "本機 API 每把臨時金鑰最多呼叫 20 次，超過 20 個角色請在工作台執行。",
    "parallelHint": "同時執行上限 {n}。人數增加可能更快消耗額度，手動交接逐份進行。",
    "film": "一鍵製片",
    "lab": "模型工作台",
    "monitor": "使用監控",
    "desk": "桌面小窗",
    "shortNav": ["製片","模型","授權","團隊","影音","監控","轉接","程式","版本","教學"],
    "comfy": "圖片與影片",
    "applications": "應用程式授權",
    "inviteApps": "連接 Codex 或 Antigravity，或用 Claude 桌面版手動交接，不必填入 API 金鑰。",
    "relay": "本機 API",
    "code": "串接程式",
    "help": "操作教學",
    "host": "僅限這台電腦",
    "hostInfo": "工作台不會把金鑰或提問寫入檔案。使用雲端時會傳送請求給你選的服務。",
    "exit": "結束程式",
    "tagline": "AI 模型串接工具",
    "tour": "快速上手",
    "language": "English",
    "compare": "比較兩個模型",
    "intro": {
      "film": "寫下畫面，或放入一張照片。從第一個鏡頭到輸出影片，都在這台電腦完成。",
      "lab": "選一個服務試問，或用同一道題比較兩個模型。",
      "applications": "先確認用量來源，再選模型與角色。各家程式負責自己的登入與額度。",
      "comfy": "用照片和文字卡製作短片，或連接本機 ComfyUI 生成圖片與影片。",
      "monitor": "檢視這個分頁的模型用量、耗時與執行狀態。點選圖示就能換外觀。",
      "relay": "讓本機程式透過 OpenAI Chat Completions 介面呼叫一個模型，或整組代理人。",
      "code": "用標準函式庫送出第一個文字請求，免裝第三方套件。",
      "help": "學會製作第一支影片、連接模型或安排代理人分工。",
      "agents": "設定角色與交接順序，也能把 ComfyUI 加進團隊製作圖片和影片。",
      "versions": "檢查 API 規格與可用模型，保留已選定的版本。"
    },
    "question": "輸入內容",
    "import": "載入文字檔",
    "prompt": "問題",
    "clear": "清空問題",
    "options": "進階設定",
    "system": "系統提示（選填）",
    "max": "輸出上限",
    "stream": "串流回覆",
    "limitHint": "16～4,096 tokens。部分模型會把推理用量計入上限。",
    "send": "送出",
    "stop": "停止",
    "next": "把這個結果用在程式裡",
    "bridgeTitle": "文字模型轉接",
    "client": "你的程式",
    "from": "轉接來源",
    "enable": "啟用本機 API",
    "disable": "關閉轉接",
    "cap": "每次啟用最多 30 分鐘或 20 次生成請求。失敗的轉送也計次。重新啟用會換新金鑰。",
    "params": "連線參數",
    "model": "模型 ID",
    "temp": "臨時 API 金鑰",
    "testTitle": "實際呼叫一次",
    "testAPI": "測試 API",
    "makeCode": "取得串接範例",
    "apiHint": "僅限同機的文字對話與串流。支援 GET /v1/models 和 POST /v1/chat/completions，需 Bearer 金鑰。這不是完整的 OpenAI API，未支援圖片、工具呼叫或自訂取樣參數。",
    "kitFrom": "範例來源",
    "zip": "下載範例專案 ZIP",
    "noKit": "先準備好連線",
    "copy": "複製",
    "save": "下載",
    "setup": "如何執行",
    "kitHint": "匯出保留模型名稱與目標網址，不含金鑰、系統提示、問題或文件。範例採單輪非串流請求，請先檢查目的地。雲端可能計費。",
    "foot": "使用統計只留在本機 · 更新設定請見「版本與更新」",
    "cancel": "取消",
    "proceed": "確認繼續",
    "eligible": "符合條件並繼續",
    "providerTerms": "原廠條款",
    "local": "本機服務",
    "cloud": "雲端",
    "compatible": "其他本機 OpenAI 相容服務",
    "provider": "模型服務",
    "port": "連接埠",
    "key": "API 金鑰",
    "optional": "選填",
    "required": "僅本次使用",
    "read": "讀取模型",
    "reading": "讀取中…",
    "modelHelp": "輸入或從清單選擇",
    "loaded": "已讀取 {n} 個模型。請選擇文字模型並送出測試。",
    "more": "清單僅顯示部分模型，也可手動輸入。",
    "noModels": "清單沒有可選模型。檢查本機是否已下載，或手動輸入模型 ID。",
    "localHelp": "請先啟動可信任的本機服務。部分服務仍可能將資料轉送到雲端。",
    "cloudHelp": "每次送出都會傳送資料至這個服務，可能產生費用。模型 ID 也可手動填入。",
    "fileHelp": "問題與系統提示合計最多 64 KiB。載入的文字會在送出時一併傳送。",
    "localHint": "只送給所選的本機服務",
    "cloudHint": "包含雲端請求，可能計費",
    "ready": "等待送出",
    "readyDetail": "設定好模型並送出問題，結果會顯示在這裡。",
    "result": "回覆",
    "running": "等待回覆…",
    "done": "完成",
    "copyResult": "複製回覆",
    "labelA": "模型 A",
    "labelB": "模型 B",
    "time": "總耗時",
    "first": "首段文字",
    "usage": "輸入 / 輸出",
    "notReported": "未回報",
    "na": "不適用",
    "truncated": "已達輸出上限，結果不完整。",
    "error": "無法完成",
    "cancelled": "已停止",
    "empty": "尚無回覆",
    "nextAPI": "前往本機 API",
    "cloudNext": "用同一個服務與模型 ID 產生 Python 或 Node.js 範例。金鑰由執行環境提供。",
    "nextCode": "產生串接程式",
    "partial": "回覆中斷，僅保留下列片段。",
    "copied": "已複製",
    "failedCopy": "無法寫入剪貼簿，請選取後手動複製。",
    "confirmLoad": "讀取雲端模型清單",
    "confirmSend": "確認送出文字",
    "confirmRelay": "確認啟用轉接",
    "confirmExit": "結束 QZ ModelBridge？",
    "exitText": "這會關閉本機程式和轉接，並清除目前連線。頁面內容不會儲存。",
    "closed": "程式已結束，可以關閉這個分頁。",
    "loadWarn": "只會將金鑰送至下列服務查詢模型。請確認服務與金鑰相符。",
    "sendWarn": "下列服務會收到問題和系統提示，雲端請求可能計費。若有敏感內容，請先取消。",
    "relayWarn": "取得臨時金鑰的本機程式可用這組連線送出文字。最多 30 分鐘、20 次請求。轉接雲端模型可能計費。",
    "relayOff": "未啟用",
    "relayOn": "轉接中",
    "relayBusy": "其他分頁使用中",
    "exhausted": "次數已用完",
    "expired": "轉接已結束，請重新啟用。",
    "reveal": "顯示或隱藏臨時金鑰",
    "relayDesc": "啟用時會固定指定服務、模型和輸出上限。工作台的系統提示不會自動套用。",
    "liveDesc": "轉接已固定此目標。換模型時須關閉後再啟用。請保留這個分頁，不要分享臨時金鑰。",
    "remaining": "剩下 {n} 次，至 {time}（本機時間）。輸出上限 {max}。",
    "direct": "直接連線",
    "bridge": "本機 API",
    "chooseLab": "回工作台設定",
    "chooseAPI": "啟用本機 API",
    "kitWait": "正在產生範例…",
    "kitRuntime": "準備執行環境",
    "kitKey": "設定環境變數",
    "kitRun": "執行範例",
    "kitEnv": "在新的 PowerShell 視窗執行以下指令，在提示處輸入金鑰。結束後關閉視窗。",
    "kitEnvOpt": "只有本機服務要求驗證時才需要設定。",
    "kitNoKey": "這個範例不需要 API 金鑰。",
    "kitRuntimeText": "需要 {runtime}。下載範例後，在解壓縮的資料夾開啟終端機。",
    "kitRunText": "每條指令各送出一次。以 --file 傳入檔案時會傳送完整內容。",
    "kitLive": "只在這次轉接有效。請填入臨時金鑰。",
    "kitDirect": "直接連往供應商，不需先啟用轉接。",
    "target": "目的地",
    "copyCommand": "複製指令",
    "helpTabs": [
      "第一次連線",
      "接本機模型",
      "接雲端模型",
      "錯誤排查",
      "代理人分工",
      "團隊 API",
      "版本與更新",
      "訂閱與核准",
      "圖片與影片",
      "使用監控",
      "一鍵製片"
    ],
    "lessonAsk": "切換提供者會清空 A 欄的金鑰與模型，並清除先前的回覆。",
    "use": "設定",
    "docs": "官方文件",
    "lessons": [
      [
        [
          "連接現有服務",
          "已有 Codex、Claude 或 Antigravity 時，先看「訂閱與核准」。使用 Ollama 或 LM Studio 可按「偵測本機服務」。若使用計費 API，請選供應商並輸入自己的金鑰。"
        ],
        [
          "驗證實際回覆",
          "按「讀取模型」並選一個可產生文字的模型，或直接輸入 ID。輸入簡短問題並送出，確認收到非空白回答。讀到清單不代表文字生成已成功。"
        ],
        [
          "接到自己的程式",
          "想直接呼叫提供者，可前往「串接程式」下載 ZIP。若你的軟體只接受 OpenAI 對話介面，請先啟用「本機 API」，按「測試 API」驗證轉接。"
        ]
      ],
      [
        [
          "確認服務已啟動",
          "Ollama 可用 ollama ls 查看本機模型，常用連接埠是 11434。LM Studio 請在 Developer 頁面確認服務與連接埠，常見為 1234。其他本機服務需提供 /v1/chat/completions。"
        ],
        [
          "找到真實模型",
          "選服務，按「讀取模型」。若服務開啟認證，請使用它自己的金鑰。只列出模型不等於已測過生成。"
        ],
        [
          "確認能生成文字",
          "輸入短問題並核對答案。需要完全離線時，請先確認模型已下載且服務沒有雲端轉送。本機文字模型請先自行安裝。"
        ]
      ],
      [
        [
          "選對目的地",
          "先備妥該供應商的 API 金鑰與額度。聊天訂閱和 API 計費分開，請勿把金鑰貼入問題或公開程式碼。"
        ],
        [
          "試問一個短問題",
          "選服務，填入金鑰，按「讀取模型」或填入可用的文字模型 ID。送出前請核對畫面上的服務和模型。"
        ],
        [
          "比較再整合",
          "開啟比較後，A、B 各自處理同一題，可能各自計費。核對事實、遺漏與格式，再看耗時與用量。未回報的數值不代表零。"
        ]
      ],
      [
        [
          "沒有模型或連不上",
          "檢查服務是否執行、連接埠是否正確。模型清單可能包括不支援文字的模型，必要時手動輸入型號。"
        ],
        [
          "401、403 或 429",
          "核對提供者、金鑰、權限或額度。轉接金鑰可能已過期。先確認前一次請求是否完成，再決定是否重試。"
        ],
        [
          "回覆被截斷",
          "檢查輸出上限。部分模型會把推理用量計入上限。若伺服器不支援串流，請在進階設定取消串流再測。不要把中斷片段當完整答案。"
        ]
      ],
      [
        [
          "連上第一個模型",
          "先在工作台確認 A 能收到完整文字。再到代理人團隊，選「平行評估與整合」。三個角色可以共用 A，或在「團隊模型連線」選其他服務與版本。"
        ],
        [
          "決定分工與用量",
          "設定 1 到 32 位代理人，選分工方式再按「套用人數」。可同時執行 1 到 8 位，預設 3 位。手動角色逐一交接。「批次分派連線」可讓起始角色輪流使用 A 和 B，再把最終交付指定給 C。"
        ],
        [
          "確認每一步的資料去向",
          "點選角色卡，指定模型、職責和要接收的成果。文字角色會看到完整任務。勾選前面角色時，這些結果也會送到指定的模型服務。"
        ],
        [
          "分段驗收與重跑",
          "勾選階段暫停，填入任務並執行。先讀完第一階段，再繼續整合。可篩選最終交付或需要處理的角色。只重試未完成項目時保留其他成果，重新執行某個角色時，也會更新用到這份成果的後續步驟。"
        ],
        [
          "留下可重用的流程",
          "匯出 JSON 包含職責、模型設定、交接、輸出上限與暫停選項。任務、金鑰欄和回覆不會匯出。匯入別人的流程後，先讀過角色指令和目的地。"
        ]
      ],
      [
        [
          "整理一個終點",
          "僅限使用本機模型或 API 金鑰的純文字團隊，最多 20 個角色。讓最後一位接收各分支。取消階段暫停，再按「轉成本機 API」。原廠應用程式和影音節點需逐次核准，只能在工作台使用。"
        ],
        [
          "從已有的程式呼叫",
          "填入畫面上的 Base URL、qz-team 和臨時金鑰。每次只送一則 user 純文字。也可在「串接程式」匯出轉接用的專案。"
        ],
        [
          "控制次數與資料",
          "每輪會執行整組角色，只有最後一位的答案回傳。每次啟用最多 30 分鐘，三角色可執行六輪，一輪最長 115 秒，失敗照計。用完關閉轉接。"
        ]
      ],
      [
        [
          "選擇模型和 API 版本",
          "從工作台選雲端供應商，按「從清單選擇模型」，免填金鑰即可產生程式碼。要驗證生成，請用自己的金鑰讀取帳號清單並發送短問題。"
        ],
        [
          "固定連線",
          "模型 ID 決定向服務要求哪個模型，API 介面決定用什麼格式呼叫。清單更新不會換掉你的選擇，供應商仍可能調整別名指向。"
        ],
        [
          "更新與離線",
          "開啟每週更新後，每隔七天使用時核對公開規格與候選目錄。已授權的模型清單也會在同一分頁檢查更新。可分別取消勾選，或用 --offline 啟動。"
        ]
      ],
      [
        [
          "先看用量來源",
          "到「應用程式授權」檢查連線。Codex 使用 ChatGPT 登入，Antigravity 依 Google 方案計量。Claude 桌面版限手動交接，免費方案也可使用。請確認原廠額外用量設定。"
        ],
        [
          "只在原廠登入",
          "若未登入，依提示在原廠視窗完成授權，再回來檢查。這裡不需要密碼、驗證碼或權杖。選好模型即可套用到 A–H，或按「建立三人團隊」。同時選用計費 API 時，會多一次確認。"
        ],
        [
          "親自審核交付",
          "逐份確認內容、計費來源和接收角色。若拒絕交付，使用該成果的後續步驟會暫停。核准不會授予檔案或命令權限。工作台不會自動改用其他服務，原廠額度依各帳戶為準。"
        ],
        [
          "Claude 桌面版手動交接",
          "選 Claude Desktop，複製工作到桌面版，再把回覆貼回審核視窗。請移除敏感資訊。若只想結束本頁的原廠連線，可回授權頁按「中斷本頁連線」。"
        ]
      ],
      [
        ["讓代理人接手製作","到「代理人團隊」選「新增 ComfyUI 節點」。勾選要接收的角色，或不勾選，直接使用任務文字。每次送出前都能修改、核准或拒絕。"],
        ["不用模型也能做圖","先啟動本機 ComfyUI。在「配色預覽圖」輸入 1 到 8 組色碼，或用「調整圖片尺寸」製作最多四種尺寸。可下載 PNG、JPG 或 WebP。ComfyUI 可能保留你核准送出的原圖與工作紀錄。"],
        ["照片或文字做影片","在「照片做影片」加入照片或文字卡，調整字幕、順序、停留時間和旁白，選 MP4 或 WebM，再按「輸出影片」。不需 ComfyUI。若從代理人流程做文字卡影片，則由 ComfyUI 製作背景。"],
        ["讓 SDXL 的圖片動起來","到「代理人團隊」套用「SDXL 產圖 → Wan 2.2 圖片轉影片」，或在圖片成果按「用這張圖做 Wan 影片」。勾選一個出圖節點當首幀，動作可交給文字角色設計。核對構圖後再送出。"],
        ["選擇影片模型","「AI 生成影片」可選 Wan 2.1 文字生成影片或 Wan 2.2 TI2V 5B 圖片轉影片。後者也可直接選本機圖檔。請檢查連線及模型。這個分頁會把暫存影格組成影片，重新整理前請先下載。"]
      ],
      [
        [
          "讀懂執行狀態",
          "這裡只算本分頁的模型請求，包含本機 API。團隊每個角色各計一次。圖示反映本次連線最近的活動，沒有額外發送探測問題。"
        ],
        [
          "辨認每個模型",
          "按連線圖示挑選圖案和顏色，也能載入自己的 PNG、JPEG 或 WebP 圖片。自選圖片只留到本次分頁重新整理或關閉。"
        ],
        [
          "開啟桌面小窗",
          "用圖釘挑選連線，按「開啟小窗」並保留工作台。無法置頂時可另開一般視窗。分享螢幕前勾選「隱藏名稱」，也要留意自選圖片。"
        ],
        [
          "對照用量",
          "供應商缺少用量時，總數只含已回報的部分。最近 60 筆明細可匯出 CSV，分享前請檢查服務名稱與時間。清除紀錄不會取消既有費用。"
        ]
      ],
      [
        ["先看配備建議","啟動你信任的本機 ComfyUI，再看工作台上方的建議。想同時開啟兩個程式，可把 ComfyUI 使用的 python.exe 拖到 Windows 包內的 Start-with-ComfyUI.cmd。"],
        ["準備這次要用的模型","按「模型與更新」，確認 models 資料夾、可用空間、預計下載量和授權條款。已有的檔案會先驗證。勾選自動更新後，只會在開啟工作台及隔天再次製片時檢查這組模型的相容版本。"],
        ["試拍第一支短片","按「雙鏡頭旁白」，在「字幕與旁白」試聽第一句，再按「一鍵產生影片」。第一次缺檔時，按「同意下載並製片」就能接著完成。也能用「照片動起來」搭配一句動作描述。"],
        ["拿到成片","影片在本機生成，請保留分頁。完成後確認瀏覽器已下載影片，另存需要的首幀和 SRT 字幕。按工作台的「結束程式」關閉這次工作。"]
      ]
    ],
    "errors": {
      "provider": "請選擇支援的服務。",
      "model": "請輸入有效的文字模型 ID，或重新讀取清單。",
      "port": "請填入 1024～65535 的本機服務埠，避開工作台本身。",
      "key": "金鑰包含空格或無效字元。",
      "missing_key": "請先填入這個服務的 API 金鑰。",
      "consent": "請先確認服務與資料傳送範圍。",
      "messages": "請填入問題，且使用純文字。",
      "large": "文字太長。問題與系統提示合計最多 64 KiB。",
      "limit": "請檢查輸出上限，工作台範圍為 16～4,096。",
      "connect": "連線失敗。檢查服務是否啟動、埠號和網路。",
      "timeout": "等待逾時。確認模型載入完成或縮短問題。",
      "bad_request": "供應商不接受這個請求。請核對模型和格式。",
      "unauthorized": "金鑰無效或本機轉接已關閉。",
      "permission": "請確認專案與模型存取權限。",
      "billing": "請檢查供應商的帳戶額度。",
      "rate": "服務限制請求頻率或額度，請先檢查用量。",
      "busy": "服務忙碌，請稍後再試。",
      "bad_json": "服務未回傳預期格式。請核對連接埠、模型和串流設定。",
      "not_found": "找不到模型或路徑。請核對 ID 及 API 類型。",
      "empty": "沒有可用文字，請確認模型支援對話。",
      "blocked": "供應商未提供一般文字回覆，請檢查內容與服務政策。",
      "tools": "這個模型回傳了工具呼叫。文字對話只接收文字，請到代理人團隊新增 ComfyUI 節點製作圖片或影片。",
      "no_budget": "達到上限但沒有可顯示文字，請檢查輸出額度。",
      "incomplete": "回覆未完整結束。請勿把片段視為完整答案。",
      "too_large": "回覆超出大小限制。",
      "redirect": "為保護金鑰，未跟隨重新導向。",
      "upstream": "服務回報錯誤。請確認模型與提供者狀態。",
      "cancelled": "已取消。已送出的請求仍可能計費。",
      "bridge_required": "請先啟用本機 API。",
      "quota": "本次轉接已用完可用次數或輪數。",
      "in_use": "另一個分頁正在使用轉接。",
      "origin": "工作台已失效，請重新開啟。",
      "options": "不支援這個選項。",
      "internal": "工作台無法完成請求。請核對設定或重開程式。",
      "invalid_flow": "請檢查角色、職責與流程格式。",
      "team_pause": "先在代理人團隊取消勾選階段暫停，才能啟用團隊 API。",
      "team_end": "API 需要一個最終角色。請讓最後一位整合所有分支。",
      "team_input": "團隊 API 只接受一則 user 文字訊息。",
      "offline": "離線啟動已封鎖雲端呼叫與公開資料更新。仍可查閱內附目錄與產生程式碼。請另確認本機模型服務不會對外轉送。"
    },
    "detect": "偵測本機服務",
    "detecting": "正在檢查 Ollama 和 LM Studio…",
    "selectA": "套用至 A",
    "selectB": "套用至 B",
    "hide": "收起",
    "noServer": "未連線",
    "detectedHelp": "只檢查 127.0.0.1 的兩個預設連接埠，不傳送提問或金鑰。",
    "promptHint": "輸入要交給模型的問題，或載入 TXT／MD 檔案。",
    "systemHint": "設定回答語言、角色或輸出格式",
    "firstTitle": "連上你的第一個模型",
    "step1": "選好服務後，按「讀取模型」或輸入模型 ID。",
    "step2": "輸入一個簡短問題，按「送出」。",
    "step3": "取得回答後，可下載程式或開啟本機 API。",
    "firstLink": "查看連線教學",
    "detectedCount": "找到 {n} 個模型",
    "resultWaiting": "送出後會顯示真實回覆及耗時。",
    "listOnly": "已讀到清單，尚未驗證文字生成。",
    "unknown": "未驗證",
    "verified": "已收到文字",
    "codeHelp": "請選一個模型，或在工作台輸入實際模型 ID。匯出不會自動驗證連線。",
    "tryHint": "輸入要交給模型的問題。這會使用一次轉接額度。",
    "noSecret": "請先填入金鑰。",
    "request": "請求",
    "doneTip": "完成後請關閉不再使用的轉接。",
    "uploadHint": "載入檔案會取代問題欄現有的文字。",
    "readFileError": "請使用 UTF-8 格式的 TXT 或 MD 文字檔，大小須在 64 KiB 以內。",
    "noKeyExport": "匯出程式碼不需提供金鑰。",
    "agents": "代理人團隊",
    "versions": "版本與更新",
    "teamSlots": "團隊模型連線",
    "addSlot": "新增連線",
    "tree": "代理人組織圖",
    "addRole": "新增角色",
    "addComfy": "新增 ComfyUI 節點",
    "openFlow": "匯入代理人分工",
    "saveFlow": "匯出代理人分工",
    "task": "交給團隊的任務",
    "pause": "每個階段結束後暫停",
    "clearTeam": "清除結果",
    "runTeam": "執行團隊",
    "resume": "繼續未完成項目",
    "template": "套用流程",
    "tplNames": [
      "撰稿與審查",
      "平行評估與整合",
      "翻譯與校對",
      "品牌配色與 ComfyUI"
    ],
    "stage": "階段",
    "roleName": "角色名稱",
    "duty": "職責與輸出要求",
    "parents": "接收哪些角色的成果",
    "newRole": "新角色",
    "connect": "模型連線",
    "noParent": "起始角色會直接收到任務。",
    "removeRole": "移除角色",
    "unconfigured": "尚未選模型",
    "assign": "先在「團隊模型連線」設定此角色所用的服務、模型與金鑰。",
    "invalidFlow": "請檢查角色、職責與流程格式。",
    "teamConfirm": "確認執行這批代理人",
    "teamNotice": "文字角色會收到任務和你勾選的前一步成果。不同服務間會傳遞這些文字，雲端可能各自收費。最多 {n} 次請求，每次上限 {limit} tokens。",
    "flowSafe": "匯出包含角色名稱、職責、連線與模型 ID，不含金鑰、任務或執行結果。請確認職責沒有機敏資訊。",
    "flowReplace": "將取代目前角色、連線和執行成果。匯入的金鑰一律留空。",
    "templateReplace": "將取代現有角色與執行結果，保留模型連線。",
    "flowPrivate": "內容可能包含金鑰，已停止匯出。",
    "noQuestion": "請填入團隊任務。",
    "reqCount": "{n} 個角色 · 單次上限 {limit} tokens",
    "retry": "重試並更新後續步驟",
    "retryHint": "這個角色和使用其成果的後續步驟都會重新執行。其他分支的結果會保留。",
    "teamEdit": "修改輸入會清空既有結果。",
    "checkFlow": "請檢查這份流程的角色指令和模型目的地再執行。",
    "phases": {
      "waiting": "待執行",
      "running": "執行中",
      "done": "完成",
      "failed": "失敗",
      "blocked": "前一步未完成",
      "truncated": "回覆被截斷",
      "paused": "已暫停，請檢查前一階段再繼續。",
      "partial": "部分步驟未完成。請查看各角色的說明後再繼續。",
      "stopped": "已停止，已送出的請求仍可能計費。"
    },
    "presets": [
      [
        [
          "規劃",
          "釐清交付目標，列出讀者、約束、待確認事項和可執行的提綱。不要虛構資料。",
          []
        ],
        [
          "撰稿",
          "依任務和提綱寫出可交付初稿。不確定的地方請明示。",
          [
            0
          ]
        ],
        [
          "審查",
          "逐項核對初稿與原始任務是否一致。指出不確定的說法，給出修訂後的完整交付稿。",
          [
            0,
            1
          ]
        ]
      ],
      [
        [
          "可行性分析",
          "從資源、時程和可行性分析任務，提出可執行方案與假設。",
          []
        ],
        [
          "風險分析",
          "獨立找出可能失敗的條件、反例和缺少的資料，依優先順序列出。",
          []
        ],
        [
          "整合決策",
          "比較兩份分析，保留分歧與限制，交付有明確驗收步驟的建議。",
          [
            0,
            1
          ]
        ]
      ],
      [
        [
          "翻譯",
          "將任務指定的原文忠實翻成目標語言，保留數字、專名與格式。",
          []
        ],
        [
          "校對",
          "對照原文找出漏譯、誤譯及數字錯誤。只交付校正後的完整譯文。",
          [
            0
          ]
        ]
      ],
      [
        ["色彩設計","依品牌、受眾與使用情境，提出五個不同的 #RRGGBB 色碼，依序為深色文字、主色、輔色、重點色、淺色背景。各用一句話說明。",[]],
        ["易讀性檢查","獨立分析使用情境的對比與色覺風險，提出一組深色文字、淺色背景及可辨識的重點色。用 #RRGGBB 標示。未實測請勿宣稱符合無障礙標準。",[]],
        ["配色整合","綜合設計與易讀性建議，依序選出深色文字、主色、輔色、重點色、淺色背景。只輸出 5 個不同的 #RRGGBB 色碼，以一個半形空格分隔，不加標點或說明。",[0,1]]
      ]
    ],
    "updateTitle": "API 版本與模型目錄",
    "updateInfo": "選用功能，限年滿 18 歲。透過 GitHub、Google 與 OpenRouter 比對四家 API 規格及三家候選清單。共七個固定公開來源，不附金鑰、問題或所選模型。會在此瀏覽器保留公開資料與偏好。新介面需另外驗證。",
    "weekly": "每隔七天，在下次使用時自動更新公開資料",
    "refreshSpecs": "立即檢查",
    "seed": "內附規格 · 2026-12-29",
    "lastCheck": "最近檢查",
    "revision": "文件版次",
    "protocol": "串接版本",
    "live": "已核對",
    "unavailable": "無法取得，沿用上次資料",
    "changed": "規格變更，待相容性確認",
    "accountModels": "帳號與本機的模型清單",
    "accountInfo": "版本清單以服務回傳的完整模型 ID 為準。別名可能由供應商更新。讀取不會自動替換已選 ID。金鑰只留在目前分頁。",
    "checkNow": "重新讀取",
    "notChecked": "尚未讀取",
    "missing": "清單裡沒有目前選用的模型，請再次確認",
    "added": "新增",
    "lost": "未再列出",
    "autoModels": "允許本次分頁每七天在使用時更新已授權的模型清單",
    "updateStorage": "此瀏覽器無法保留更新偏好。",
    "changedModel": "模型或設定變更，請重新送出。",
    "slotHint": "A、B 與工作台共用。可新增至 H。每個角色可指定不同連線與精確模型 ID。",
    "inputVersion": "API 介面",
    "noModel": "尚缺模型 ID",
    "removeSlot": "移除連線",
    "clearKeys": "清除金鑰",
    "clearKeysHint": "清除全部欄位中的金鑰並停止本分頁的轉接。",
    "pinHint": "選定的模型 ID 不隨清單更新自動改變。",
    "pick": "選定模型版本",
    "filter": "依名稱或版本搜尋模型",
    "offlineLabel": "離線啟動 · 限本機服務",
    "reported": "服務回報的型號",
    "reloadStatus": "更新剩餘次數",
    "unlistedVersion": "最新官方資料已未列出這個 API 版本，請先核對。",
    "bundled": "內附目錄",
    "profiles": "連線設定",
    "saveProfile": "匯出連線",
    "loadProfile": "載入連線",
    "profileHelp": "匯出所有連線的服務、模型 ID、API 介面、本機連接埠，以及工作台的比較、串流與輸出上限。檔案不含金鑰、角色、任務或結果。分享前請檢查模型名稱。",
    "badProfile": "連線設定格式有誤，請檢查型號、連接埠與輸出上限。",
    "checkProfile": "已載入連線。請檢查角色指向並重新填入必要金鑰。",
    "importClear": "會停止本分頁的轉接，並清空工作台和團隊的輸入與結果。",
    "replaceProfile": "載入後會停止本分頁的轉接，替換所有連線，清空金鑰、輸入與回覆。既有角色會保留，請重新檢查每個角色的目的地。",
    "autoNotice": "本分頁預設會在滿七天後使用時重查。可到「版本與更新」關閉。",
    "teamBridge": "轉成本機 API",
    "teamSource": "整個代理人團隊",
    "teamTarget": "{n} 個角色 → 最終交付",
    "teamRoute": "每次請求都會執行整組角色，只回傳最後一位的文字。只接受一則 user 訊息，每輪最長 115 秒。使用前請確認只有一個最終角色，並關閉階段暫停。",
    "teamQuota": "共 {n} 個角色，每輪最多 {n} 次生成，這次最多 {rounds} 輪或 30 分鐘。中斷也會扣一輪。同時只處理一輪。",
    "teamRelayWarn": "持有臨時金鑰的程式可執行整組代理人。每個角色會收到請求文字與你勾選的前一步成果，資料可能跨服務傳送並分別計費。團隊任務欄的文字不會帶入。",
    "teamRemaining": "剩下 {n} 輪，至 {time}（本機時間）。每個角色輸出上限 {max} tokens。",
    "teamTest": "這次測試會執行啟用時設定的所有角色，扣一輪額度。包含雲端的流程可能由多家分別計費。",
    "publicPick": "從清單選擇模型",
    "publicTitle": "公開模型目錄",
    "source": "查看官方來源",
    "publicChoose": "候選模型，尚未確認帳號存取權與介面支援。點選後可產生串接程式。",
    "importTaskHint": "載入檔案將取代任務並清除舊結果。",
    "duplicateSlot": "複製連線",
    "copySlotHint": "將服務、模型與金鑰複製到同分頁的新連線 {id}。請選擇第二個模型版本，再指派給角色。",
    "copyAToB": "沿用 A 設定",
    "copyToBHint": "將用 A 的服務、模型與金鑰取代 B。可在 B 再選不同模型。",
    "chooseForRole": "設定此連線",
    "publicHint": "檢查公開清單會更新 OpenAI、Anthropic 和 OpenRouter 候選 ID。Gemini、Groq、Mistral 僅列內建範例。可點選複製。請透過「讀取模型」查詢帳號權限，再用短問題驗證。"
  },
  "en": {
    "workspace": "WORKSPACE",
    "guardOn": "Cloud API keys blocked in this tab",
    "guardOff": "Cloud API keys allowed",
    "guardBlock": "Block metered APIs",
    "guardAllow": "Allow metered APIs",
    "guardLimit": "Applies only to cloud API keys in this tab. Local forwarding, app plans or overages, other tabs and exported clients may still cost money.",
    "guardNotice": "Remove cloud keys and account lists from this tab and stop bridges using cloud keys. Model IDs, roles, results and app sign-ins stay. Already submitted calls may incur charges.",
    "guardUnlock": "Allow this tab to accept cloud keys and call metered APIs again. Previous keys and bridges will stay cleared.",
    "guardStorage": "The browser could not retain this choice. Check the state after reloading.",
    "guarded": "Metered API access blocked. Browse public models or enable cloud keys in Connections.",
    "teamSize": "Agents",
    "teamShape": "Team structure",
    "applySize": "Apply team size",
    "concurrency": "Max concurrent",
    "jumpRole": "View role",
    "distribute": "Assign connections",
    "distributeHint": "Select configured connections for round-robin assignment. Set up models and required fields in Team connections first. Preview the changes before applying them. This will not run any tasks.",
    "allocateGroup": "Assign to",
    "everyRole": "All roles",
    "firstRoles": "Starting roles without inputs",
    "finalRoles": "Final outputs with no dependents",
    "allocateNote": "{n} roles will switch connections. Their results and dependent results will be cleared. Other results stay.",
    "chooseSlots": "Select at least one available connection.",
    "reviewChanges": "Review changes",
    "filterResults": "Filter results",
    "goResult": "Jump to a result",
    "issuesOnly": "Needs attention",
    "countResults": "Showing {n} of {total} roles",
    "saveResults": "Save completed results",
    "resultWarning": "Save {n} completed results in this view as one plain text file with role names and replies. Check for personal data, secrets and task text repeated by a model first.",
    "resultPrivate": "Download blocked. Check the results for possible credentials.",
    "retained": "Review these recipients before forwarding previously completed results.",
    "runSummary": "Up to {n} assignments this run",
    "assignedBudget": "Whole team",
    "billingCount": "{kind} × {n}",
    "outputBudget": "Combined output cap for metered API calls is {n} tokens. Input is billed separately. Actual charges depend on the provider.",
    "pendingSize": "Changes to the team have not been applied. Apply them first or revert the size and team structure.",
    "shapeKeep": "Keep current roles",
    "shapeMerge": "Divide and merge",
    "shapeChain": "Sequential handoff",
    "shapeIndependent": "Independent",
    "resizeWarning": "Set up {n} roles. This updates your team structure and clears old results. Your task and connections stay. No requests will be sent.",
    "capacityText": "{n} roles · {stages} stages · Limit {cap}, up to {peak} in parallel with this structure. Roles can share A–H. Provider limits still apply.",
    "progressText": "{done}/{total} complete · {active} running · {waiting} waiting · {failed} need attention",
    "relaySize": "A local API key allows up to 20 upstream calls. Run larger teams in the workbench.",
    "parallelHint": "Maximum concurrency {n}. Larger teams may use quota faster. Manual steps run one at a time.",
    "film": "One-click video",
    "lab": "Models",
    "monitor": "Usage",
    "desk": "Desktop widget",
    "shortNav": ["Video","Models","Apps","Team","Media","Usage","API","Code","Specs","Help"],
    "comfy": "Images & video",
    "applications": "App access",
    "inviteApps": "Connect Codex or Antigravity, or use Claude Desktop manually. No API key needed.",
    "relay": "Local API",
    "code": "Starter code",
    "help": "Tutorials",
    "host": "This computer only",
    "hostInfo": "The app does not write prompts or keys to disk. Cloud requests go to the provider you select.",
    "exit": "Exit app",
    "tagline": "AI model workbench",
    "tour": "Quick start",
    "language": "繁體中文",
    "compare": "Compare two models",
    "intro": {
      "film": "Describe a scene or choose a photo. Render, narrate and export on this computer.",
      "lab": "Try one provider or send the same question to two models.",
      "applications": "Check the billing source before choosing a model. Each official app handles its own sign-in and limits.",
      "comfy": "Make videos from photos and titles or connect local ComfyUI for image and video generation.",
      "monitor": "Track model calls, tokens and timing in this tab. Select an icon to customize it.",
      "relay": "Connect one model or a team to a client that accepts OpenAI Chat Completions.",
      "code": "Make your first text request with the standard library.",
      "help": "Make a first video, connect a model or organize an agent workflow.",
      "agents": "Pick roles, models and handoffs. Only selected outputs move downstream.",
      "versions": "Check API contracts and available models without changing your selections."
    },
    "question": "Compose",
    "import": "Load text file",
    "prompt": "Question",
    "clear": "Clear question",
    "options": "Advanced options",
    "system": "System instruction (optional)",
    "max": "Output limit",
    "stream": "Stream text",
    "limitHint": "16–4,096 tokens. Some models count reasoning toward the limit.",
    "send": "Send",
    "stop": "Stop",
    "next": "Take it into your app",
    "bridgeTitle": "Text bridge",
    "client": "Your client",
    "from": "Source",
    "enable": "Enable local API",
    "disable": "Stop bridge",
    "cap": "Each session allows up to 30 minutes or 20 generation attempts. Failed forwards count. Enabling again rotates the key.",
    "params": "Connection settings",
    "model": "Model ID",
    "temp": "Temporary API key",
    "testTitle": "Make a real request",
    "testAPI": "Test API",
    "makeCode": "Get starter code",
    "apiHint": "Text chat and streaming on this machine only. GET /v1/models and POST /v1/chat/completions require a Bearer key. This API subset does not support images, tool calls or sampling controls.",
    "kitFrom": "Generate for",
    "zip": "Download starter ZIP",
    "noKit": "Set up a connection first",
    "copy": "Copy",
    "save": "Save",
    "setup": "Run the example",
    "kitHint": "The export includes the destination and model ID. Keys, system instructions, prompts and files stay out. Each example makes one non-streaming request. Check the destination and possible charges first.",
    "foot": "No telemetry · Public checks in Versions",
    "cancel": "Cancel",
    "proceed": "Continue",
    "eligible": "I qualify, continue",
    "providerTerms": "Provider terms",
    "local": "Local server",
    "cloud": "Cloud",
    "compatible": "Local OpenAI-compatible",
    "provider": "Provider",
    "port": "Port",
    "key": "API key",
    "optional": "Optional",
    "required": "Session only",
    "read": "List models",
    "reading": "Loading…",
    "modelHelp": "Type or select a model",
    "loaded": "Found {n} models. Select a text model and test it.",
    "more": "Partial list. A manual ID also works.",
    "noModels": "No compatible entries. Check installed models or enter an ID manually.",
    "localHelp": "Start a trusted server first. Some local servers forward requests to the cloud.",
    "cloudHelp": "Sending shares text with this provider and may incur charges. You may enter a model ID manually.",
    "fileHelp": "Question and system instruction up to 64 KiB. Loaded text is sent with your question.",
    "localHint": "Sends to the selected local server",
    "cloudHint": "Includes cloud use. Charges may apply.",
    "ready": "Waiting for a question",
    "readyDetail": "Set up a model and send your question to see a response.",
    "result": "Response",
    "running": "Waiting for text…",
    "done": "Complete",
    "copyResult": "Copy reply",
    "labelA": "Model A",
    "labelB": "Model B",
    "time": "Elapsed",
    "first": "First text",
    "usage": "In / out",
    "notReported": "Not reported",
    "na": "N/A",
    "truncated": "Output limit reached. This answer is incomplete.",
    "error": "Request failed",
    "cancelled": "Stopped",
    "empty": "No response yet",
    "nextAPI": "Open local API",
    "cloudNext": "Generate a Python or Node.js client for the same model ID. Credentials come from your environment.",
    "nextCode": "Get starter code",
    "partial": "Interrupted. The following text is partial.",
    "copied": "Copied",
    "failedCopy": "Clipboard unavailable. Select and copy the text manually.",
    "confirmLoad": "List models from the cloud?",
    "confirmSend": "Send your text?",
    "confirmRelay": "Enable the local bridge?",
    "confirmExit": "Exit QZ ModelBridge?",
    "exitText": "This stops the app, the active bridge and current connections. Your inputs will not be saved.",
    "closed": "The app has stopped. You can close this tab.",
    "loadWarn": "The key will go to this provider to list models. Check that it matches the destination.",
    "sendWarn": "These services receive your question and system instruction. Cloud calls may incur charges. Cancel if the text contains private data.",
    "relayWarn": "Local clients with the temporary key can use this connection for 30 minutes or 20 requests. Cloud calls may incur charges.",
    "relayOff": "Off",
    "relayOn": "Active",
    "relayBusy": "In another tab",
    "exhausted": "No requests left",
    "expired": "Bridge ended. Enable it again.",
    "reveal": "Show or hide temporary key",
    "relayDesc": "The bridge captures the provider, model and output limit when enabled. Workspace instructions stay out.",
    "liveDesc": "The destination is fixed. Stop the bridge before switching models. Keep this tab open and protect the temporary key.",
    "remaining": "{n} requests left until {time} (local). Output limit {max}.",
    "direct": "Direct",
    "bridge": "Local API",
    "chooseLab": "Configure a model",
    "chooseAPI": "Set up local API",
    "kitWait": "Building the example…",
    "kitRuntime": "Prepare a runtime",
    "kitKey": "Set an environment variable",
    "kitRun": "Run the example",
    "kitEnv": "Run this in a new PowerShell window. Enter the key when prompted. Close that window when done.",
    "kitEnvOpt": "Only needed if your server requires authentication.",
    "kitNoKey": "No key is needed for this example.",
    "kitRuntimeText": "Requires {runtime}. Open a terminal in the extracted folder.",
    "kitRunText": "Each command sends one request. Using --file sends the entire file.",
    "kitLive": "Use this session’s temporary key while the bridge is active.",
    "kitDirect": "Connects directly to the provider. The bridge can stay off.",
    "target": "Destination",
    "copyCommand": "Copy command",
    "helpTabs": [
      "First connection",
      "Local models",
      "Cloud models",
      "Troubleshooting",
      "Agent workflows",
      "Team API",
      "Versions and updates",
      "Subscriptions & review",
      "Images & video",
      "Usage & widget",
      "One-click video"
    ],
    "lessonAsk": "Switching providers clears the key, model and previous response for A.",
    "use": "Set up",
    "docs": "Official docs",
    "lessons": [
      [
        [
          "Connect a service",
          "Use Subscriptions & review for Codex, Claude or Antigravity. Detect local servers finds Ollama and LM Studio on their default ports. For a metered API, select a provider and enter its own key."
        ],
        [
          "Verify a real answer",
          "List models or enter a text model ID manually. Send a short question and look for a real reply. A list alone does not verify generation."
        ],
        [
          "Use your client",
          "Download a direct example under Starter code. If your app only accepts OpenAI Chat Completions, enable the Local API and send a test request."
        ]
      ],
      [
        [
          "Check the server",
          "Use ollama ls to see local models. Ollama normally listens on 11434. Check the Developer page in LM Studio for its port, often 1234. Other local servers must support /v1/chat/completions."
        ],
        [
          "Pick a model",
          "Select a provider and List models. If your server requires authentication, use its own key. A successful list does not verify generation."
        ],
        [
          "Try a real task",
          "Ask a short question. Verify local model availability and forwarding settings if you need offline inference. Install local text models separately."
        ]
      ],
      [
        [
          "Verify the destination",
          "Prepare an API key and confirm your usage allowance. Web chat subscriptions and API access are separate. Never paste keys into prompts or public code."
        ],
        [
          "Make a short request",
          "Select a provider, enter its key and list models or type a text model ID. Check the destination and model before sending."
        ],
        [
          "Compare and integrate",
          "A and B receive the same question separately and may each incur charges. Check accuracy and missing details before comparing time or usage. Missing metrics do not mean zero."
        ]
      ],
      [
        [
          "Missing models or connection",
          "Check that the server is running and the port matches. Lists can include non-text models. Try an exact supported model ID."
        ],
        [
          "401, 403 or 429",
          "Check the provider, key, permissions and limits. A temporary key may have expired. Check whether a previous request completed before retrying."
        ],
        [
          "Cut-off answer",
          "Check the output limit. Some models count reasoning toward it. Turn off streaming under Advanced if the server does not support it. Never treat a partial response as complete."
        ]
      ],
      [
        [
          "Connect one model",
          "Verify a text response on A. In Agent team choose Parallel evaluation. Reuse A for all three roles or add other models under Team connections."
        ],
        [
          "Choose the structure and limit",
          "Choose 1–32 agents and a structure, then Apply team size. Run up to 1–8 simultaneously, with 3 as the default. Manual roles run in sequence. Assign connections can rotate starting roles between A and B and give only final outputs to C."
        ],
        [
          "Review routing",
          "Select a card to edit its instructions, model and parents. Each role receives the full task plus selected parent outputs, including when the next provider is in the cloud."
        ],
        [
          "Review and retry",
          "Enable stage pauses, enter a task and run. Check both branches before the join. Resume unfinished roles or rerun a role with its dependents."
        ],
        [
          "Reuse a workflow",
          "The JSON includes role instructions, model settings, handoffs, limits and pauses. It omits key fields, task and answers. Read all instructions and destinations before using a shared flow."
        ]
      ],
      [
        [
          "Choose one final role",
          "Use up to 20 text roles with local services or API keys. Connect every branch to a single final role and disable stage pauses. Select Use as API. Native apps and media nodes require live review in the workbench."
        ],
        [
          "Call from a client",
          "Use the displayed Base URL, qz-team alias and temporary key. Send one text user message. You can also export the active bridge from Code."
        ],
        [
          "Control usage",
          "A run triggers all roles and returns the last answer only. A three-role team gets six runs in 30 minutes. Each run has 115 seconds and failed attempts count. Stop the bridge when done."
        ]
      ],
      [
        [
          "Select a model and API",
          "Choose a cloud service and open Public models. You can export code without a key. For verification, list models with your own key and send a short question."
        ],
        [
          "Pin your selection",
          "The ID names the model and the interface defines the request format. Updates preserve your selections. Providers may change aliases."
        ],
        [
          "Check for changes",
          "Enable weekly checks to refresh public specifications and candidates on use after seven days. Already authorized lists refresh in the same tab. Disable each check separately or launch with --offline."
        ]
      ],
      [
        [
          "Check billing first",
          "Open App access and check the connection. Codex uses ChatGPT. Antigravity uses your Google plan. Claude Desktop handoffs are manual, including on Free. Check paid overages in each official client."
        ],
        [
          "Sign in with the provider",
          "Use the official window and check the connection again. Never paste passwords, codes or tokens here. Choose a model and a slot, or use Team of three. Adding a metered API requires separate confirmation."
        ],
        [
          "Review each result",
          "Check the content, billing and destination. A decline blocks dependent roles. Approval releases text only. It grants no file or command permissions. Limits come from the provider. There is no automatic fallback."
        ],
        [
          "Use a free Claude account",
          "Choose Claude Desktop, copy the assignment and paste the reply back for review. Remove sensitive details first. Select Disconnect tab to end an app connection without signing out of the provider."
        ]
      ],
      [
        ["Add a node to your team","In Agent team, choose Add ComfyUI node. Select the roles that supply its input or leave them unchecked to use the task. Edit, approve or decline the input before submission."],
        ["Start with no model files","Start trusted local ComfyUI. Preview 1–8 colors or use Resize image for up to four sizes. Download a PNG, JPG or WebP. ComfyUI may retain approved uploads and history."],
        ["Turn photos and text into a video","In Photo video, add photos or title cards, set captions and timing and add narration. Export MP4 or WebM without ComfyUI. In a team, title videos use ComfyUI to render backgrounds."],
        ["Animate an SDXL image","Choose SDXL image → Wan 2.2 video in Agent team, or Animate with Wan on an image. Use one prior image node and optional motion writers. Check the crop before approving."],
        ["Choose a video model","AI video supports Wan 2.1 text to video and Wan 2.2 TI2V 5B image to video, including local files. Check the connection and model files. This tab encodes temporary frames. Download before reloading."]
      ],
      [
        [
          "Read activity",
          "Usage counts model requests for this tab, including the local API. Each agent counts once. Status shows recent activity on that connection. No extra model calls are made to probe availability."
        ],
        [
          "Identify your models",
          "Select a connection icon to pick a symbol and color or load a PNG, JPEG or WebP image. Custom images last until you reload or close the tab."
        ],
        [
          "Open a desktop widget",
          "Pin the connections to show, select Open widget and keep the tab open. Choose a standard window if needed. Before sharing your screen, select Hide names and check custom images."
        ],
        [
          "Check usage",
          "When providers omit usage, totals include only reported tokens. You can export the last 60 events as CSV. Check provider names and timestamps before sharing. Clearing activity has no effect on charges."
        ]
      ],
      [
        ["Check the recommendation","Start a trusted local ComfyUI server and check the preset at the top. On Windows, you can drag its python.exe onto Start-with-ComfyUI.cmd to launch both apps."],
        ["Prepare the models","Open Models & updates. Check the models folder, free space, download size and terms. Existing files are verified. Optional automatic updates check this set at startup and again on use after a day."],
        ["Make a first video","Try Two shots + voice. Preview the first line in Subtitles & narration, then click Generate video. If files are missing, Accept download & render continues the job after setup. Alternatively, select From image and describe a movement."],
        ["Save the result","Keep the tab open during local rendering. Confirm the video download and save any first frames and SRT file before choosing Exit."]
      ]
    ],
    "errors": {
      "provider": "Select a supported provider.",
      "model": "Enter a valid text model ID or list models again.",
      "port": "Choose port 1024–65535, excluding this app’s own port.",
      "key": "The key contains spaces or invalid characters.",
      "missing_key": "Enter a key for this provider.",
      "consent": "Confirm the destination first.",
      "messages": "Enter a nonempty text question.",
      "large": "Question and system instruction may total up to 64 KiB.",
      "limit": "Check the output limit. The playground accepts 16–4,096.",
      "connect": "Connection failed. Check the server, port and network.",
      "timeout": "Timed out. Check model loading or shorten the input.",
      "bad_request": "Provider rejected the request. Check the model and format.",
      "unauthorized": "Invalid key or inactive local bridge.",
      "permission": "Check project and model permissions.",
      "billing": "Check the provider account allowance.",
      "rate": "Rate or usage limit reached. Check the provider.",
      "busy": "Service busy. Try later.",
      "bad_json": "Unexpected response. Check port, model and streaming options.",
      "not_found": "Check the model ID and API path.",
      "empty": "No usable text. Check that the model supports chat.",
      "blocked": "Provider did not return normal text. Check the content and service policy.",
      "tools": "Tool calls are outside this text-only interface.",
      "no_budget": "Limit reached before any visible text. Check the budget.",
      "incomplete": "The stream ended prematurely. Treat the response as partial.",
      "too_large": "Response size limit exceeded.",
      "redirect": "Redirects are disabled to protect credentials.",
      "upstream": "Provider error. Check the model and service status.",
      "cancelled": "Cancelled. Sent requests may still be billed.",
      "bridge_required": "Enable the local API first.",
      "quota": "This session has no requests or team runs left.",
      "in_use": "Another tab is using the bridge.",
      "origin": "This page expired. Open the app again.",
      "options": "Unsupported option.",
      "internal": "Request failed. Check your settings or restart the app.",
      "invalid_flow": "Check role names, instructions and file format.",
      "team_pause": "Disable stage pauses before enabling the team API.",
      "team_end": "The API needs one terminal role. Connect every branch to the final role.",
      "team_input": "Send exactly one user text message to the team API.",
      "offline": "Offline startup blocks cloud requests and public checks. You can browse bundled IDs and export code. Check whether your local server forwards requests."
    },
    "detect": "Detect local servers",
    "detecting": "Checking Ollama and LM Studio…",
    "selectA": "Send to A",
    "selectB": "Send to B",
    "hide": "Dismiss",
    "noServer": "Not connected",
    "detectedHelp": "Checks only two default ports on 127.0.0.1 without a prompt or credentials.",
    "promptHint": "Type a question or load a TXT or Markdown file.",
    "systemHint": "Set a role, response language or output format",
    "firstTitle": "Connect your first model",
    "step1": "Choose a provider and list models or enter an ID.",
    "step2": "Type a short question and press Send.",
    "step3": "Once you have a reply, get starter code or enable the local API.",
    "firstLink": "View setup guide",
    "detectedCount": "Found {n} models",
    "resultWaiting": "Actual replies and timings will appear here.",
    "listOnly": "Listed models. Generation is still unverified.",
    "unknown": "Not verified",
    "verified": "Text received",
    "codeHelp": "Select a model or type the actual ID in the workspace. Exporting does not verify the connection.",
    "tryHint": "Type a question for the selected model. This uses one bridge request.",
    "noSecret": "Enter the key first.",
    "request": "Request",
    "doneTip": "Stop unused connections when done.",
    "uploadHint": "Loading a file replaces your current question.",
    "readFileError": "Choose a UTF-8 TXT or MD file up to 64 KiB.",
    "noKeyExport": "No key is required to generate the code.",
    "agents": "Agent team",
    "versions": "Versions",
    "teamSlots": "Team connections",
    "addSlot": "Add connection",
    "tree": "Agent workflow",
    "addRole": "Add role",
    "addComfy": "Add ComfyUI node",
    "openFlow": "Import flow",
    "saveFlow": "Export flow",
    "task": "Team task",
    "pause": "Pause after each stage",
    "clearTeam": "Clear results",
    "runTeam": "Run team",
    "resume": "Continue unfinished work",
    "template": "Choose workflow",
    "tplNames": [
      "Write and review",
      "Parallel evaluation",
      "Translate and proofread",
      "Brand colors for ComfyUI"
    ],
    "stage": "Stage",
    "roleName": "Role name",
    "duty": "Instructions and expected output",
    "parents": "Receive output from",
    "newRole": "New role",
    "connect": "Connection",
    "noParent": "The first role receives the task directly.",
    "removeRole": "Remove role",
    "unconfigured": "No model selected",
    "assign": "Set up this connection, model and key under Team connections first.",
    "invalidFlow": "Check role names, instructions and file format.",
    "teamConfirm": "Run these agents?",
    "teamNotice": "Each role gets your task and the selected parent outputs. Text may cross providers. Each cloud call may cost money. Up to {n} requests, each limited to {limit} tokens.",
    "flowSafe": "Exports include names, role instructions, connections and model IDs. Keys, task and results are excluded. Check instructions for private text.",
    "flowReplace": "This replaces current roles, connections and results. Imported keys always start empty.",
    "templateReplace": "Replace the current roles and results? Model connections will be kept.",
    "flowPrivate": "Possible key in the export. File not created.",
    "noQuestion": "Enter a team task.",
    "reqCount": "{n} roles · {limit} tokens per call",
    "retry": "Rerun with downstream roles",
    "retryHint": "Clear this result and dependent results? Other branches will be retained.",
    "teamEdit": "Editing inputs clears previous results.",
    "checkFlow": "Review instructions and destinations before running this workflow.",
    "phases": {
      "waiting": "Waiting",
      "running": "Running",
      "done": "Complete",
      "failed": "Failed",
      "blocked": "Waiting on input",
      "truncated": "Truncated",
      "paused": "Paused. Check the previous stage before continuing.",
      "partial": "Some roles are incomplete. Fix the connection and continue.",
      "stopped": "Stopped. Sent requests may still incur charges."
    },
    "presets": [
      [
        [
          "Planner",
          "Identify audience, constraints, open questions and a practical outline. Do not invent facts.",
          []
        ],
        [
          "Writer",
          "Use the task and outline to write a complete first draft. Flag uncertainty.",
          [
            0
          ]
        ],
        [
          "Reviewer",
          "Check the draft against the original request. Identify unsupported claims and return a complete revision.",
          [
            0,
            1
          ]
        ]
      ],
      [
        [
          "Feasibility",
          "Assess resources and timing. Propose a practical plan and state assumptions.",
          []
        ],
        [
          "Risks",
          "Independently identify failure conditions, counterexamples and missing facts. Prioritize risks.",
          []
        ],
        [
          "Synthesis",
          "Reconcile both analyses. Preserve disagreements and provide testable next steps.",
          [
            0,
            1
          ]
        ]
      ],
      [
        [
          "Translator",
          "Translate the supplied text as requested. Preserve names, numbers and formatting.",
          []
        ],
        [
          "Proofreader",
          "Compare the translation to the source. Correct omissions and errors. Return the complete revised text.",
          [
            0
          ]
        ]
      ],
      [
        ["Color designer","Use the brand, audience and context to propose five distinct #RRGGBB colors for dark text, primary, secondary, accent and light background. Explain each in one sentence.",[]],
        ["Readability review","Independently consider contrast and color vision risks. Suggest dark text, light background and a visible accent using #RRGGBB colors. Avoid unverified accessibility claims.",[]],
        ["Palette editor","Use both recommendations. Choose dark text, primary, secondary, accent and light background in that order. Output only five distinct #RRGGBB codes on one line separated by single spaces. No explanation or extra punctuation.",[0,1]]
      ]
    ],
    "updateTitle": "API versions and model directories",
    "updateInfo": "Optional, age 18+. Check four API contracts and three model lists across seven fixed public sources at GitHub, Google and OpenRouter. Checks omit keys, prompts and selected models. Public data and preferences stay in this browser. New interfaces require review.",
    "weekly": "Refresh public metadata on next use every seven days",
    "refreshSpecs": "Check now",
    "seed": "Bundled metadata · 2026-12-29",
    "lastCheck": "Last checked",
    "revision": "Spec revision",
    "protocol": "API version",
    "live": "Checked",
    "unavailable": "Unavailable, previous data retained",
    "changed": "Review required before adopting this change",
    "accountModels": "Account and local models",
    "accountInfo": "Use exact IDs returned by each service. Providers may retarget aliases. Refreshing never replaces a selected ID. Keys stay in this tab.",
    "checkNow": "Refresh list",
    "notChecked": "Not checked",
    "missing": "Selected ID missing. Verify availability.",
    "added": "Added",
    "lost": "No longer listed",
    "autoModels": "Refresh previously authorized lists on use every seven days in this tab",
    "updateStorage": "Browser cannot retain update preferences.",
    "changedModel": "Settings changed. Send again.",
    "slotHint": "A and B are shared with the workspace. Add up to H. Assign an exact model per connection.",
    "inputVersion": "API interface",
    "noModel": "Model ID needed",
    "removeSlot": "Remove connection",
    "clearKeys": "Clear keys",
    "clearKeysHint": "Clear all key fields and stop this tab’s bridge?",
    "pinHint": "Refreshing the list will not change this ID.",
    "pick": "Choose model ID",
    "filter": "Search model or version",
    "reported": "Provider-reported ID",
    "reloadStatus": "Refresh usage",
    "unlistedVersion": "This API version is absent from the latest check. Verify support.",
    "bundled": "Bundled IDs",
    "profiles": "Connections",
    "saveProfile": "Export connections",
    "loadProfile": "Load connections",
    "profileHelp": "Save providers, model IDs, interfaces, local ports and the comparison, streaming and token settings. Keys, roles, prompts and answers stay out. Check model names before sharing.",
    "badProfile": "Invalid settings. Check model IDs, local ports and output limit.",
    "checkProfile": "Connections loaded. Check role destinations and re-enter required keys.",
    "importClear": "This stops the current tab’s bridge and clears both team and workspace inputs and results.",
    "replaceProfile": "This stops the current bridge, replaces connections, and clears keys, inputs and replies. Roles stay in place. Review their destinations before running.",
    "offlineLabel": "Offline · Local services only",
    "autoNotice": "This tab will recheck the list on use after seven days. Turn it off in Versions.",
    "teamBridge": "Use as API",
    "teamSource": "Entire agent team",
    "teamTarget": "{n} roles → final answer",
    "teamRoute": "Run the entire team and return only the last role’s text. Send a single user message. Each run has a 115-second deadline. Choose one terminal role and disable stage pauses first.",
    "teamQuota": "{n} roles, up to {n} calls per run. Up to {rounds} runs or 30 minutes. Incomplete runs count. One run at a time.",
    "teamRelayWarn": "Clients with the temporary key can run the entire team. Every role receives the input and selected parent results. Text can cross providers and each call may incur charges. The task field stays out of the request.",
    "teamRemaining": "{n} runs left until {time} (local). Limit of {max} tokens per role.",
    "teamTest": "This test triggers all active roles and consumes one run. Several cloud providers may charge for it.",
    "publicPick": "Public models",
    "publicTitle": "Public model directory",
    "source": "Official source",
    "publicChoose": "Public candidates only. Confirm endpoint and account access before use. Select one to generate client code.",
    "importTaskHint": "Replace the task and clear previous results?",
    "duplicateSlot": "Duplicate",
    "copySlotHint": "Copy this provider, model and key to connection {id} in this tab. Choose a different model before assigning a role.",
    "copyAToB": "Copy A settings",
    "copyToBHint": "Replace B with the provider, model and key from A? You can then select a different model in B.",
    "chooseForRole": "Configure connection",
    "publicHint": "Public checks refresh candidates for OpenAI, Anthropic and OpenRouter. Gemini, Groq and Mistral show bundled examples. Click an ID to copy. Load the account list and test a short request to confirm availability."
  }
};
