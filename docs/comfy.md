# Make pictures and videos with your agents

[繁體中文](comfy.zh-TW.md) · [App access and reviews](apps.md) · [README](../README.md)

## Start in the team editor

1. Start a trusted [ComfyUI installation](https://docs.comfy.org/installation/desktop/install) on this computer. ModelBridge connects to `127.0.0.1`. Match the port to your server. The initial setting is `8188`.
2. In **Agent team**, select the role that will supply text and click **Add ComfyUI node**. Pick an output and check the input roles below it. Clear the selection to use the task directly. An image sequence needs at least one image source. Image to video needs exactly one single-image source.
3. Choose **Check connection & models** to inspect the selected port and available weights. The local editing node only needs your browser. Each node takes one of the team's 32 places. Media reviews run one at a time.
4. Run the team. Inspect each node's actual text, settings and destination after the text roles finish. Edit this submission, then choose **Approve and queue** or **Approve and edit**. A declined job pauses dependent work.
5. Select a completed node to see its output. Use **Preview & export** for image formats. You can play and download videos directly. Save your work before leaving or reloading the tab.

| Output | Input | Requirements |
| --- | --- | --- |
| Title card video | One to four short lines, optional six-digit colors | Built-in ComfyUI nodes, no weights |
| Color preview | One to eight distinct `#RRGGBB` colors | Built-in ComfyUI nodes, no weights |
| Text to image | A scene description | A compatible image checkpoint |
| Image API workflow | Select one prompt to replace | A ComfyUI API graph and its models |
| Image to video · Wan 2.2 | One earlier image and a motion prompt | Wan 2.2 TI2V 5B, UMT5 XXL and Wan 2.2 VAE |
| Text to video · Wan 2.1 | A visual description with motion and camera direction | Compatible T2V weights, text encoder and VAE |
| Image sequence | Earlier image nodes and optional text roles for captions | Completed images. Editing queues no more renders. |

![Two ComfyUI nodes create the images for a local video editing node.](img/node.png)

## Import a working example

Use **Agent team → Import flow**. Save anything you need first. Import replaces the current connections, task and results. All three examples need local ComfyUI. They run without image or video weights. Only the first needs a text model.

- [Codex copy to portrait video](../examples/codex-video.en.json). Check your app account and usage source, ask Codex for three lines about an event, then review the text and the video submission. The three cards each last three seconds. The output is a 720 × 1280 MP4. Use **Edit cards & narration** to continue.
- [Your own script to landscape video](../examples/comfy-cards.en.json). Paste the three lines below into the task. Only the background colors and dimensions go to ComfyUI. Once the backgrounds arrive, the browser adds titles and motion. Each card lasts 1–10 seconds at 24 fps.
- [Two images to local video](../examples/comfy-montage.en.json). Enter `#193977 #2661D4 #00A5BA` as the task and approve the first image. For the second, change the colors to `#762970 #EF7752 #FFBF68`. Once you see both thumbnails, enter “The coast at dawn” and “The city at sunset” on separate lines. The result follows selection order. Allow at most one caption per picture, 20 pictures and 60 seconds total. If you have a checkpoint, switch the first two nodes to text to image.

```text
#164DB6 Meet us on Saturday
#12746B Follow the cycle path
#6730A1 Catch the first light by the sea
```

Text roles receive summaries of media. They cannot inspect the actual pictures or clips. Exported flows keep role instructions, chosen model filenames and imported graphs. Check all prompts before sharing. Workflows with media require interactive review and cannot run through the terminal or local text API.

## Edit photos, titles and narration without ComfyUI

1. Open **Images & video → Photo video**. Add photos or paste the three lines above into **Title cards** and choose **Add title cards**. Use PNG, JPG or WebP files up to 12 MiB each.
2. Edit captions, use the arrows to reorder scenes and set each duration from 0.5 to 10 seconds. Allow at most 20 scenes and 60 seconds overall. Use **Fit whole image** to preserve the entire photo.
3. Choose **Add narration** for a recording you have the right to use. MP3, M4A and WAV are supported up to 20 MiB and three minutes, mono or stereo. Audio starts at zero. Excess audio is trimmed and a short track leaves a silent tail.
4. Choose landscape, portrait or square at 720p or 1080p and 24 or 30 fps. Play the preview, choose **Export video** and download when ready. MP4 uses H.264 with optional AAC. WebM uses VP8 with optional Opus.

![Reorder photos and titles, add narration and choose shape, timing and transitions.](img/movie.png)

Local encoding uses browser [WebCodecs](https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API). Actual support depends on the browser and operating system. If encoding fails, switch formats, try a recent Chrome or Edge or lower the resolution to 720p. Photos, captions, narration and unsaved video in this editor stay in the current tab.

## Animate a generated image with Wan 2.2

Wan 2.2 TI2V 5B conditions the video on the first frame you approve. Try 832 × 480, 49 frames and 25 steps first. To preserve the full composition at the larger size, set both SDXL and Wan to 1280 × 704.

| Starting point | How to proceed |
| --- | --- |
| A completed image | Click **Animate with Wan**. In Agent team this appends a linked node and keeps completed results. In the image preview it opens the video tool with this picture selected. |
| A photo on disk | Choose **Images & video → AI video → Image to video · Wan 2.2 → Choose first frame**. Select a PNG, JPEG or WebP up to 12 MiB and 32 megapixels. |
| Local models only | Apply **SDXL image → Wan 2.2 video** in Agent team or import the [local two-node flow](../examples/comfy-i2v.en.json). |
| A Codex subscription | Check your plan and allowance, select the Codex model, then import the [lighthouse team](../examples/codex-i2v.en.json). Two roles plan composition and motion independently. SDXL creates the image. Wan animates it. A third text role summarizes the resulting specifications. The three text calls use the provider allowance. |

Save existing work before importing a team. For a different subject, adjust the lighthouse example's composition instructions and negative prompt.

![Choose Image to video in AI video. The first frame preview updates as the output size changes.](img/i2v.png)

### Model files

Follow [ComfyUI's Wan 2.2 guide](https://docs.comfy.org/tutorials/video/wan/wan2_2) and the [SDXL model card](https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0). No weights are bundled. Skip SDXL when you already have an image.

| ComfyUI directory | Recommended filename |
| --- | --- |
| `models/checkpoints` | `sd_xl_base_1.0.safetensors` |
| `models/diffusion_models` | `wan2.2_ti2v_5B_fp16.safetensors` |
| `models/text_encoders` | `umt5_xxl_fp8_e4m3fn_scaled.safetensors` |
| `models/vae` | `wan2.2_vae.safetensors` |

The encoder can also be `umt5_xxl_fp16.safetensors`. Keep these filenames to enable matching. Wan 2.1 T2V weights and VAE are incompatible. Check your ComfyUI version if the `Wan22ImageToVideoLatent` first-frame input is missing.

### Review a handoff and retry

1. Use **Check connection & models**. Both image and video must use the same local port. Try “A red and white lighthouse on the right headland at sunrise, waves crashing on dark rocks in the foreground, camera gliding slowly forward.”
2. Approve the image and wait for SDXL. Select exactly one prior image node with one output. Other selected text roles supply the motion prompt. With no text role, the task is prefilled.
3. Inspect the first-frame crop. Try “Waves roll in from the left, white spray erupts over the rocks, then foam recedes. The lighthouse stays steady.” Decline to hold the video. Retry the video alone with the same image. Rerunning SDXL invalidates dependent results.
4. After approval a linked PNG is checked against its SHA-256 and passed through a private temporary `LoadImage` to `Wan22ImageToVideoLatent.start_image`. Changed or expired images stop the job. Selected local files are rasterized in the tab, with downscaling for large inputs and a white background for transparency. Local ComfyUI may retain images and prompts.
5. Use 17, 33, 49, 65, 81, 97 or 121 frames at 24 fps and 1–50 steps. Sizes are 832 × 480 or 1280 × 704 in either orientation, or 640 × 640. At 121 frames the clip lasts about 5.04 seconds. Larger settings use more memory. Download a silent MP4 or WebM. The VAE and video encoding can change first-frame pixels.

The sampler count comes from ComfyUI. Decode, frame retrieval and browser encoding follow sampling. If progress messages are unavailable, the workbench still polls the queue and history. **Re-encode** changes the format while temporary frames are available. Download both files before closing the tab.

## Generate new frames with Wan 2.1

Check [ComfyUI's Wan 2.1 guide](https://docs.comfy.org/tutorials/video/wan/wan-video) and [model license](https://huggingface.co/Comfy-Org/Wan-2.1) before choosing your files. Weights are separate. Use [One-click video](film.md) to review terms, download supported files and enable compatible updates. Use a text-to-video model, compatible UMT5 encoder and Wan VAE. The list shows candidates. Check compatibility separately.

1. Choose **Text to video · Wan 2.1** in the team editor and click **Check connection & models**. For a standalone job, use **Images & video → AI video → Check connection**.
2. Choose the three corresponding `.safetensors` files. Start small with 512 × 288, 17 frames and a prompt such as “Static camera, morning light on the coast, small waves rolling onto sand.” The supported lengths are 17, 33, 49, 65 and 81 frames at 16 fps. Choose 1–50 steps. Time and VRAM requirements depend on the model and settings.
3. Check the files, prompts, dimensions and steps before approving. The browser retrieves the temporary frames in order and encodes a silent clip. If encoding fails while frames remain readable, try building in another format without rerunning the model.

**Verification** — Local ComfyUI 0.50.0 and an RTX 5070 Ti ran SDXL image generation, Wan 2.1 text to video and Wan 2.2 image to video. Other weights, GPUs and browser combinations require separate checks.

## Preview a color palette

1. In **Images & video → Image tools**, enter your local port and select **Check connection**. The palette works even when the checkpoint count is zero.
2. Select **Color palette**, keep 1200 × 400 and enter `#162B38 #FFFAEE #006C61 #D97732 #8FB6C5`. Select a color to adjust it.
3. Select **Review and queue** and confirm. Download PNG, JPG or WebP. JPG uses a white matte for transparency. Browser conversion needs no extra ComfyUI job.

![A five-color preview rendered with built-in nodes.](img/comfy.png)

The palette team shortcut keeps your task and connections, clears prior results and sets up three text roles plus an image node. The older [three-role Codex workflow](../examples/codex-palette.en.json) also works. **Open in ComfyUI** from a text reply only fills in the form. A selected prompt field in an imported workflow takes priority. Otherwise at least two distinct six-digit colors fill the palette with the first eight unique codes. Other text goes into a positive image prompt.

To inspect an actual graph, choose **Import workflow** and load [brand-palette.api.json](../examples/brand-palette.api.json). This is ComfyUI API JSON. Load agent team files separately in the team editor.

## Make four sizes from one image without a model

1. In the palette preview, choose **Resize this image**. Alternatively, select **Resize image** → **Choose image** and pick a local PNG, JPG or WebP file. Input limits are 12 MiB, 32 megapixels and 16,000 pixels per side.
2. Select **Square** 1080 × 1080, **Landscape** 1280 × 720, **Portrait** 1080 × 1920 and **Post** 1080 × 1350. You can substitute **Link card** or **Custom**. Pick one to four distinct sizes, each side 64–2048 pixels, with at most 8,388,608 output pixels combined.
3. Use **Fit and pad** to keep all five swatches. Choose a **Padding and matte** color. **Crop to fill** can cut off the sides. **Stretch to fill** changes proportions. Select **Invert image colors** only if you want a negative.
4. Choose **Review and queue**. Check dimensions and storage before confirming. When complete, use the numbered buttons below the preview to inspect each image and choose a download format for each one.

The browser uses the first frame, flattens transparency onto the matte and downsamples sources over 4096 pixels per side or 3 megapixels. After confirmation, a re-encoded PNG goes to local ComfyUI temporary storage. Resize restricts `LoadImage` to the image uploaded for this request. Both source and results may remain on disk. Imported API graphs still exclude file readers. Local checks with ComfyUI 0.50.0 covered palette rendering and four-size output using built-in nodes. Model inference was outside those checks.

## Choose a rendering route when you have weights

**Text to image** uses one checkpoint. Pick a compatible local `.safetensors` file and fill in **Positive prompt**. Try “A bicycle rental hut by the sea at dawn, teal walls, warm white sky, orange bicycle, empty space on the right.” The negative prompt is optional. Start at 512 × 512, 20 steps and CFG 7. The built-in workflow uses Euler sampling and normal scheduling. Hold seed and settings constant to compare prompts. Both dimensions must be multiples of eight from 64 to 2048. Steps range from 1 to 80 and CFG from 0 to 40. See [ComfyUI's text-to-image tutorial](https://docs.comfy.org/tutorials/basic/text-to-image).

**Import workflow** supports existing graphs and separate weights.

1. Choose **Export (API)** in ComfyUI. If you have a regular canvas JSON file, export it again in API format.
2. In ModelBridge, choose **Import workflow** → **Choose API JSON** and expand **Review nodes**. For multiple `CLIPTextEncode` nodes, check the positive or negative **Prompt destination** before editing. You can change the seed when the graph has one sampler.
3. Check the models and output setting before choosing **Review and queue**. **Export JSON** saves the current configuration separately, leaving the original file untouched. Inspect prompts and model filenames before sharing.

## Queue, cancellation and data retention

After checking the local connection, find ComfyUI in **Usage**. Use the pin to show or hide its status in the **Desktop widget**. Media jobs are counted separately from text model requests and tokens. Use the widget to track queue and rendering status, then return to **Images & video** to preview and download files.

- For a **Queued** job, choose **Remove from queue** and confirm the status changes to **Removed from queue**. A job that has started rendering continues. Closing ModelBridge does not stop submitted work.
- Choose **Refresh status** if the state is unclear. If submission was unconfirmed, check ComfyUI's queue and history before retrying to avoid duplicate jobs. Select **Retry image** if a completed image fails to load.
- By default all outputs use temporary previews. With saving enabled, ComfyUI writes files to its output folder with a generated prefix. PNGs downloaded through ModelBridge omit prompt and workflow metadata. ComfyUI may retain original images, prompts and history.
- Imports allow 256 KiB, 48 nodes, one image per batch, one to four image outputs and 120 sampling steps in total. Supported native nodes and parameters only. Custom, external API and file-reading nodes are excluded. Model files must be listed by their respective local loaders. See **Supported workflows and limits** for details. Your local installation and its plugins control their own network access. See [ComfyUI server routes](https://docs.comfy.org/development/comfyui-server/comms_routes).
