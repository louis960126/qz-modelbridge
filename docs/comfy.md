# Turn a team proposal into a ComfyUI palette

[繁體中文](comfy.zh-TW.md) · [App access and agent teams](apps.md) · [README](../README.md)

Start a trusted [ComfyUI installation](https://docs.comfy.org/installation/desktop/install) on the same computer. ModelBridge connects only to `127.0.0.1` and installs no models. The palette example needs no text model, image weights or API key.

## Get your first PNG

1. Open **ComfyUI**. Enter the port shown by your running ComfyUI instance. ModelBridge starts with `8188`. Choose **Check connection** and look for the version, checkpoint count and queue. Zero checkpoints is fine for a palette.
2. Choose **Color palette**. Keep 1200 × 400 and replace the color field with `#162B38 #FFFAEE #006C61 #D97732 #8FB6C5`. You should see five swatches. Select a swatch to adjust it.
3. Leave **Also save in the ComfyUI output folder** unchecked. Select **Review and queue**, verify the colors, size and temporary preview setting, then confirm. When **Jobs in this tab** shows the job is complete, choose **Download PNG** in **Image preview**.

Check for a 1200 × 400 image with five stripes, each 240 pixels wide. This verifies local communication, built-in nodes, queueing and image retrieval. Text to image still requires compatible model weights.

![The built-in palette nodes produce a local PNG. Adjust colors individually before submitting.](img/comfy.png)

To inspect an actual graph, choose **Import workflow** and load [brand-palette.api.json](../examples/brand-palette.api.json). This is ComfyUI API JSON. Load agent team files separately in the team editor.

## Make four sizes from one image without a model

1. In the palette preview, choose **Resize this image**. Alternatively, select **Resize image** → **Choose image** and pick a local PNG, JPG or WebP file. Input limits are 12 MiB, 32 megapixels and 16,000 pixels per side.
2. Select **Square** 1080 × 1080, **Landscape** 1280 × 720, **Portrait** 1080 × 1920 and **Post** 1080 × 1350. You can substitute **Link card** or **Custom**. Pick one to four distinct sizes, each side 64–2048 pixels, with at most 8,388,608 output pixels combined.
3. Use **Fit and pad** to keep all five swatches. Choose a **Padding and matte** color. **Crop to fill** can cut off the sides. **Stretch to fill** changes proportions. Select **Invert image colors** only if you want a negative.
4. Choose **Review and queue**. Check dimensions and storage before confirming. When complete, use the numbered buttons below the preview to inspect each image and choose **Download PNG** for each one.

The browser uses the first frame, flattens transparency onto the matte and downsamples sources over 4096 pixels per side or 3 megapixels. After confirmation, a re-encoded PNG goes to local ComfyUI temporary storage. Resize restricts `LoadImage` to the image uploaded for this request. Both source and results may remain on disk. Imported API graphs still exclude file readers. Local checks with ComfyUI 0.50.0 covered palette rendering and four-size output using built-in nodes. Model inference was outside those checks.

## Ask your agents for a brand palette

In **Color palette**, choose **Set up palette team**. This replaces the old team and clears its results. It keeps the task text and reuses the connections of the first three roles, falling back to the first role's connection for any missing role. Save your previous workflow first. You can also import [the Codex palette workflow](../examples/codex-palette.en.json) in **Agent team**. Import resets connections and task text. Check sign-in and the model, then enter the brief in **Team task**. Text generation uses your provider's quota.

```text
Design a mobile booking page palette for a coastal bicycle rental shop.
People will use it outdoors. Make the main button easy to distinguish
from a low-availability warning. Aim for a fresh, dependable look.

The first analyst should propose five colors, their uses and text pairings.
The second should check readability and color vision accessibility,
including one cue that works without color.
The editor should choose dark text, primary, secondary, accent
and light background in that order.
Return only five distinct six-digit HEX colors in the final response,
each starting with # and separated by a space.
```

Run the team and approve each result requiring review. On the completed final role, choose **Open in ComfyUI**. Check the color order before queueing. Inspect actual text contrast in the final layout.

- You can transfer a complete model reply or a finished role's output. When editing an imported workflow with a selected prompt node, the text goes to that node first.
- Otherwise, at least two distinct six-digit HEX codes select the palette. It keeps the first eight unique `#RRGGBB` values in order. Other text fills the positive prompt in **Text to image**. Transferring text leaves the job unqueued.

## Choose a rendering route when you have weights

**Text to image** uses one checkpoint. Pick a compatible local `.safetensors` file and fill in **Positive prompt**. Try “A bicycle rental hut by the sea at dawn, teal walls, warm white sky, orange bicycle, empty space on the right.” The negative prompt is optional. Start at 512 × 512, 20 steps and CFG 7. The built-in workflow uses Euler sampling and normal scheduling. Hold seed and settings constant to compare prompts. Both dimensions must be multiples of eight from 64 to 2048. Steps range from 1 to 80 and CFG from 0 to 40. See [ComfyUI's text-to-image tutorial](https://docs.comfy.org/tutorials/basic/text-to-image).

**Import workflow** supports existing graphs and separate weights.

1. Choose **Export (API)** in ComfyUI. If you have a regular canvas JSON file, export it again in API format.
2. In ModelBridge, choose **Import workflow** → **Choose API JSON** and expand **Review nodes**. For multiple `CLIPTextEncode` nodes, check the positive or negative **Prompt destination** before editing. You can change the seed when the graph has one sampler.
3. Check the models and output setting before choosing **Review and queue**. **Export JSON** saves the current configuration separately, leaving the original file untouched. Inspect prompts and model filenames before sharing.

## Queue, cancellation and data retention

After checking the local connection, find ComfyUI in **Usage**. Use the pin to show or hide its status in the **Desktop widget**. Image jobs are counted separately from text model requests and tokens. Use the widget to track queue and rendering status, then return to **ComfyUI** to preview and download images.

- For a **Queued** job, choose **Remove from queue** and confirm the status changes to **Removed from queue**. A job that has started rendering continues. Closing ModelBridge does not stop submitted work.
- Choose **Refresh status** if the state is unclear. If submission was unconfirmed, check ComfyUI's queue and history before retrying to avoid duplicate jobs. Select **Retry image** if a completed image fails to load.
- By default all outputs use temporary previews. With saving enabled, ComfyUI writes files to its output folder with a generated prefix. PNGs downloaded through ModelBridge omit prompt and workflow metadata. ComfyUI may retain original images, prompts and history.
- Imports allow 256 KiB, 48 nodes, one image per batch, one to four image outputs and 120 sampling steps in total. Supported native nodes and parameters only. Custom, external API and file-reading nodes are excluded. Model files must be listed by their respective local loaders. See **Supported workflows and limits** for details. Your local installation and its plugins control their own network access. See [ComfyUI server routes](https://docs.comfy.org/development/comfyui-server/comms_routes).
