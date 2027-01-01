# Service requirements and licenses · 服務條款與授權

[繁體中文操作手冊](docs/quickstart.zh-TW.md) · [English guide](README.md) · [Privacy](SECURITY.md) · [MIT](LICENSE)

QZ ModelBridge 0.6.0. Provider connection notes were checked on 2026-12-30. Video weight sources and the installed Windows speech interface were reviewed on 2027-01-01. Check current provider terms, regional availability, workspace permissions and charges before using a service. Provider names identify compatible interfaces. This is an independent project.

## 先選擇資料要去哪裡

- **只用本機**。以 `--offline` 啟動。確認本機模型伺服器與自訂節點是否會另外連網。使用模型與輸出前，另查其權重、資料、素材及用途授權。
- **照片剪輯與影片模型**　編碼沿用瀏覽器及作業系統的功能。SDXL、Wan 2.1 和 Wan 2.2 模型需依各自授權取得。模型權重不隨本程式散布。請確認照片、旁白及生成素材的使用權。
- **下載模型與使用旁白**。一鍵製片可在你同意後，直接從 Hugging Face 取得指定模型。平台條款與各模型授權分別適用。Windows 語音由已安裝的系統提供，分享或商用前請確認適用的語音及輸出使用條件。
- **用原廠帳戶**。各自在原廠登入。每次派工可能消耗額度，請先核對付費超量設定。工作台只接受互動式文字交接，禁止將帳號或訂閱額度轉租、共用或轉作模型代理。Claude 桌面版各種方案均須手動複製貼上。
- **用自備 API 金鑰**。僅供有資格的使用者在自己的電腦上連線。模型服務另計費。請勿共用金鑰、臨時轉接或公開架站。命令列可用連線專用的環境變數，瀏覽器欄位只在可信任的本機使用。任何一位雲端角色都可能收到任務全文、職責與選定的上游回覆。
- **使用前請查核**。滿 18 歲才使用 Gemini API、Groq、OpenRouter 或公開查新。Gemini API 另限專業或商務開發用途及開放地區，不可提供給未成年人使用。歐洲經濟區、英國及瑞士請只用付費服務。免費用量可能由人工檢閱，請勿送入個資或機密。Mistral API 限商務客戶。任何模型都可能出錯，重要內容請獨立查證。

## What the project license covers

The [MIT License](LICENSE) applies to the project's own code, documentation and original examples. Preserve the copyright and permission notice in copies and substantial portions. Copyright (c) 2026 QZ ModelBridge contributors. No provider grants, account access, trademarks, models, model weights, training data or third-party software rights are conveyed through this license.

The Windows x64 ZIP includes an executable built with [Node.js 26.14.0](https://github.com/nodejs/node/blob/v26.14.0/LICENSE). Keep the complete `Node-v26.14.0-LICENSE.txt` with the portable application, including all third-party notices. Retain `LICENSE.txt` for QZ ModelBridge. The source build has no npm package dependencies. Installed clients, servers and model weights are not shipped with it.

## Interactive Windows connections

| Connection | Requirements |
| --- | --- |
| [Codex app-server](https://learn.chatgpt.com/docs/app-server) · [ChatGPT sign-in](https://learn.chatgpt.com/docs/auth) | Local open-source integration with a user-installed client. App-server authentication cannot be used for a commercial or hosted service. Only interact with your own account, follow [OpenAI terms](https://openai.com/policies/terms-of-use/) and check your workspace limits. No unattended subscription endpoint. |
| [Google Antigravity](https://antigravity.google/terms/) · [FAQ](https://antigravity.google/docs/faq/) | Uses the unmodified CLI via [ACP](https://antigravity.google/docs/ide/extensions/acp/) for individual assignments. Never extract credentials, pool accounts or repurpose the client as an inference proxy. Check quotas and extra credits. |
| [GitHub Copilot CLI](https://docs.github.com/en/copilot/reference/copilot-cli-reference/acp-server) · [Product terms](https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features) | Optional ACP preview. Your plan and organization must permit use. Confirm the billing source separately. Authenticated operation was not verified for this release. |
| [Claude Desktop](https://www.anthropic.com/legal/consumer-terms) | Manual copy and paste only, including paid accounts. No desktop automation, session token import or Claude Code execution. [Claude Code product integration](https://code.claude.com/docs/en/legal-and-compliance) has separate conditions. |

## Direct API connections

The local app makes each request to the specified service for the key owner. No shared gateway or subscription-to-API conversion is provided. Do not run this as a public proxy. Provider and model policies apply separately, including restrictions on training, competing products and resale.

| API | Before you send text |
| --- | --- |
| [OpenAI](https://openai.com/policies/services-agreement/) | Use a project key you control. Do not transfer keys or share access. [Key safety](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety). API usage is billed separately from ChatGPT. |
| [Anthropic](https://www.anthropic.com/legal/commercial-terms) | Messages requires its own API key and a supported region. Follow the [usage policy](https://www.anthropic.com/legal/aup). Verify output independently. |
| [Google Gemini](https://aistudio.google.com/docs/terms) · [Google APIs](https://developers.google.com/terms) | Professional or business developers aged 18+ only, in supported regions. No distribution to minors. Paid services only in the EEA, UK and Switzerland. Unpaid requests may be used for product improvement and reviewed by people. Omit personal or confidential data, including upstream replies. Never sublicense access. |
| [Groq](https://console.groq.com/docs/legal/services-agreement) | Age 18+. Check the terms of each model. Retain required attribution and generated-content notices. |
| [OpenRouter](https://openrouter.ai/terms) | Age 18+. A request can be routed to a separate provider. Check the actual route, model terms, retention settings and regional availability. |
| [Mistral AI](https://legal.mistral.ai/terms/commercial-terms-of-service/) | API and Studio are limited to business customers. Review [EEA](https://legal.mistral.ai/terms/eu-consumers-terms-of-service/) or [other regional terms](https://legal.mistral.ai/terms/row-consumer-terms/). |

## Local services and optional checks

| Component | How it connects |
| --- | --- |
| [ComfyUI](https://github.com/Comfy-Org/ComfyUI/blob/master/LICENSE) | Separately installed GPLv3 server via its [HTTP routes](https://docs.comfy.org/development/comfyui-server/comms_routes). The examples are original workflow instructions. No server code, nodes or checkpoints are bundled. Review custom nodes before use. |
| [SDXL Base 1.0](https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0) | Optional image model. Its [OpenRAIL++ terms](https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0/blob/main/LICENSE.md) include use restrictions. No weights are bundled. |
| [Wan 2.2 TI2V 5B](https://huggingface.co/Wan-AI/Wan2.2-TI2V-5B) | Optional first-frame conditioning. The upstream model and [ComfyUI weight repository](https://huggingface.co/Comfy-Org/Wan-2.2) list Apache-2.0. Check each selected file. The MIT grant for this workbench does not relicense the weights. [Setup guide](https://docs.comfy.org/tutorials/video/wan/wan2_2) |
| [Wan 2.1](https://huggingface.co/Comfy-Org/Wan-2.1) | Optional local text-to-video workflow. The referenced model card lists Apache-2.0. Check the terms for your exact weights, encoder and VAE. No model files are redistributed. [Setup guide](https://docs.comfy.org/tutorials/video/wan/wan-video) |
| [Hugging Face](https://huggingface.co/terms-of-service) | Optional [downloads](https://huggingface.co/docs/huggingface_hub/en/guides/download) come directly from the selected public model repositories. Follow the platform terms, repository conditions and applicable traffic limits. ModelBridge does not include an access token or redistribute the files. |
| [Windows speech synthesis](https://learn.microsoft.com/en-us/uwp/api/windows.media.speechsynthesis.speechsynthesizer.allvoices) | Local synthesis uses installed system voices. No voices or speech model files are bundled. Check the terms for your Windows installation and selected voice before publishing or reusing speech. |
| [WebCodecs](https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API) | The browser and platform supply codecs. The project writes MP4 and WebM containers locally. No third-party codec library or FFmpeg binary is bundled. Format support depends on the user’s installation. |
| [Ollama](https://github.com/ollama/ollama/blob/main/LICENSE) | Separately installed MIT software via its [local API](https://docs.ollama.com/api/introduction). Each model has its own rights and cloud routing may apply. |
| [LM Studio](https://lmstudio.ai/app-terms) | Proprietary, separately installed. Uses [published compatibility endpoints](https://lmstudio.ai/docs/developer/openai-compat). Check the license for the loaded model. |
| Other compatible servers | Only the local loopback address is accepted. Check the operator and destination of any forwarding service. |

The optional [metadata check](docs/maintenance.md) uses seven fixed public URLs on GitHub, Google and OpenRouter. Enable it only if eligible, including OpenRouter's minimum age of 18. It checks protocol fields and model identifiers only. It never installs remote software. Model listings indicate possible IDs, not guaranteed access or permissions.

See [privacy and reporting](SECURITY.md) for data flows and safe feedback.
