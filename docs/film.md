# One-click video

[Home](../README.md) · [Media nodes and manual workflows](comfy.md) · [繁體中文](film.zh-TW.md)

**Try Two shots + voice first.** ModelBridge selects a preset for your computer, checks the files, fits each shot to its narration, renders the frames, joins the shots, adds subtitles and downloads the finished video. The standard workflow needs no cloud key.

![The first screen shows local hardware, the recommended workflow, framing and export details.](img/film.png)

## 1. Open the workbench

Use a trusted [local ComfyUI installation](https://docs.comfy.org/installation/desktop/install) and a desktop browser with WebCodecs, such as a current Chrome or Edge. Install the matching Windows voices if you want offline speech. The ZIP does not include ComfyUI, Python, GPU drivers or model weights.

- **ComfyUI already running**. Extract the full ZIP, run `QZ ModelBridge.exe`, open **Models & updates** and confirm the server port and its matching `models` directory. Select **Apply & check**. The default port is 8188. If no directory is found but the server lists all the expected filenames, you can use those files without file verification or automatic updates.
- **Launch both together**. Drag the trusted ComfyUI installation's `python.exe` onto `Start-with-ComfyUI.cmd`, check the displayed path and press Y. Look under `python_embeded` or `venv\Scripts`. This starts a separate local engine with built-in nodes. If you already have a server running, use the first option to avoid competing for GPU memory.
- **Edit existing images or title cards**. Use **Images & video → Photo video**. This separate editor needs no model downloads.

The combined starter requires Windows, Python 3.10 or newer and ComfyUI support for offline, isolated directory and custom-node switches. With a nonstandard layout, run these PowerShell commands from the portable directory using your actual paths.

```powershell
& 'D:\AI\venv\Scripts\python.exe' -I -B -X utf8 .\comfy-start.py --home 'D:\AI\ComfyUI' --check
& 'D:\AI\venv\Scripts\python.exe' -I -B -X utf8 .\comfy-start.py --home 'D:\AI\ComfyUI'
```

The first command checks paths. The second starts both programs and opens your default browser. With a separately running service, use the following to set the directory and port.

```powershell
& '.\QZ ModelBridge.exe' --models-dir 'D:\AI\ComfyUI\models' --comfy-port 8188
```

## 2. Pick a preset

The header shows the detected graphics device, VRAM, RAM and available model storage. Open **Computer, ComfyUI and model updates** for the CPU and selection criteria. **Use recommendation** restores the workflow, quality and duration. Photo input always uses Wan 2.2. The hardware summary stays local.

| Preset | Generation path | Initial files | Balanced landscape |
| --- | --- | --- | --- |
| Studio | An SDXL first frame for each shot, then Wan 2.2 TI2V 5B | 25.08 GB | 832 × 480 at 24 fps |
| Direct | Wan 2.2 TI2V 5B from text or a single photo | 18.14 GB | 832 × 480 at 24 fps |
| Lite | Wan 2.1 T2V 1.3B from text | 9.83 GB | 512 × 288 at 16 fps |

Studio is suggested from about 14 GiB VRAM and 23 GiB RAM. Direct starts at about 10 GiB VRAM and 15 GiB RAM. Smaller systems start with Lite, with shorter shots below 7 GiB VRAM. The recommendation also considers disk space. Driver support, other GPU workloads and available nodes affect real capacity. Check video support before downloading on systems with limited hardware.

An already installed compatible smaller preset takes priority over a new download. Existing matching files are reused. The estimate covers missing files and keeps an additional 2 GiB free. Allow extra space for previous versions, temporary frames and exported movies. Use a local drive with hard links such as NTFS.

## 3. Make a video

1. Choose **From text → Two shots + voice**. For your own scene, use one line per shot, up to four. English works well for SDXL prompts. Try Direct for Chinese.
2. Pick landscape, portrait or square. Start with Balanced and short shots. High with Wan 2.2 gives 1280 × 704 or 704 × 1280. Square output stays at 640 × 640.
3. In **Subtitles & narration**, enter one short line per shot. Preview the first line. Windows Mandarin and English need matching installed voices. Zhiwei or Yating appear on supported installations. Turn the voice off for captions only. Clear the lines and turn the voice off for a silent clip without titles.
4. Click **Generate video**. When files are missing, check the location, transfer size and terms, then click **Accept download & render**. The remaining stages run in sequence. Keep the tab and terminal open.
5. Verify the download. Use the download link under the player if your browser blocked it. Save any first frames and SRT file separately before completing another video or reloading.

Separate still composition and motion with `||` on the same line. Direct and Lite use just the motion side. Try the following in Studio.

```text
A small orange sailboat on a quiet alpine lake, wide view || The sailboat glides to the right, trailing a thin white wake.
Close-up of the wooden bow and orange sail || The camera follows the bow as small waves break against the hull.
```

**From image** accepts one PNG, JPEG or WebP up to 12 MiB. Use a single motion prompt, for example “Follow the sailboat to the right as a small wake spreads out behind it.” Keep your subject near the center for cropping. Use images you have the right to process. Preview the result to check details and motion direction. Both can differ from the prompt.

**Shot planner** is optional. Set slot A in **Models** to a local text model or an authorized Codex Free or subscription connection. Enter your idea, select the planner, review the destination and decide whether to apply the proposed shots. Codex receives the submitted text, consumes account allowance and needs handoff approval. The standard render does not call this planner. For multiple roles see [ComfyUI and agent workflows](comfy.md).

## 4. Keep compatible models current

Review each source, size, SHA-256 and [license](../THIRD_PARTY.md) in **Models & updates**. Pay particular attention to the [SDXL use restrictions](https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0/blob/main/LICENSE.md).

- **Check latest** requests public Hugging Face metadata. Follow with **Verify files** or **Accept & download**. Without a new check, ModelBridge uses the local record or bundled pins.
- **Automatically update this set** is off by default. Confirm once to check immediately and on startup with the same browser, local origin and folder. A render after 24 hours in an open tab triggers another check. Only one set is remembered. Manually entered paths are not stored in the browser. Use the combined starter or `--models-dir` if the folder is not discovered again. Uncheck to turn updates off. Nothing runs after exit.
- **Scope** is limited to the listed paths and compatible weights for [SDXL](https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0), [Wan 2.2](https://huggingface.co/Comfy-Org/Wan-2.2) and [Wan 2.1](https://huggingface.co/Comfy-Org/Wan-2.1). Changes in license identifiers, unexpected metadata or different tensor layouts stop the update. New architectures, model sizes, client software, drivers and plugins need separate review.
- **Recovery** uses resumable parts. Remaining bytes appear during transfers. Speed and transfer time estimates need a few samples and exclude verification and rendering. A new file goes under `ModelBridge/<SHA-256>/` within its category, preserving earlier versions. The new set is recorded only after all files pass. Size limits are for planned weights. Retries can consume additional data.
- **Offline**. After preparing the complete set, add `--offline` to the Python starter or workbench command. With an existing ComfyUI instance you can also launch `Local-only.cmd`. This blocks app connections, direct cloud calls, updates and downloads by ModelBridge. Review independent servers and external links separately.

The optional setting for framing, duration, quality, style and format excludes prompts, photos, narration, seeds and keys.

## 5. Timing and troubleshooting

The selected duration is a minimum. Each shot can grow to fit speech, up to about five seconds per shot and twenty seconds overall. Excess speech stops before rendering. Subtitles change at shot boundaries. SRT remains available with burn-in disabled. Each shot is generated separately and subject details can vary.

| Symptom | What to check |
| --- | --- |
| Missing engine or models | Check the loopback port and matching models directory. Select Detect again. Save work before restarting a separately managed engine if it cannot see new files. |
| No voice | Verify the installed Windows language voices. Preview another option or turn speech off. |
| Out of GPU memory | Shorten shots, stop unused GPU workloads, choose Balanced or try Lite with text. |
| Checksum mismatch | Preserve the original file. Detect again, review any extra download and use a separate verified copy. |
| Interrupted render | Resume from the same tab to check the existing job first. If submission status is uncertain, check the ComfyUI queue before retrying. Running GPU work may continue after you stop later steps. |
| No MP4 encoder | Auto tries MP4 and then WebM. The browser needs matching video and audio encoders. |

Use **Exit app** after saving. The combined starter closes its own ComfyUI process and cleans its temporary session directory on a normal exit. Separately launched services can retain files and history.
