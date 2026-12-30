# Run two analysts and one decision maker with your own app account

[繁體中文](apps.zh-TW.md) · [Back to the README](../README.md) · [Use results in ComfyUI](comfy.md)

On Windows, QZ ModelBridge can start official command-line clients or let you transfer Claude Desktop replies by hand. **One eligible account can run all three roles.** Each request you send can consume quota. The workbench supports **1–32 roles** sharing up to eight connections (A–H). Set concurrency from **1 to 8**, with a default of 3. Start normally. The `--offline` option disables app connections.

![App access shows client detection, billing labels and account checks.](img/apps.png)

Use Codex app-server sign-in only in this local open-source application. It is unavailable for commercial or hosted services. Each person must use their own original client. Never pool account access.

## Check which account pays

1. Open **App access**. Select **Scan again** if you just installed a client. **Found** means the executable was detected.
2. For a CLI, select **Check connection** on its card and confirm. The client may contact its service to check sign-in and model options. This step sends no task.
3. If prompted, choose **Sign in with ChatGPT** or **Open official sign-in**. Complete verification in the provider's window. Return to ModelBridge and select **Check connection** again if needed. Once connected, check the plan before choosing a model.

| App | What to check |
| --- | --- |
| [Codex](https://developers.openai.com/codex/auth/) | Sign in with ChatGPT. Choose a model from its list. Any quota bar is a provider snapshot taken on connection or before a call. |
| [Claude Desktop](https://claude.com/download) | Chat is available on Free. Use a manual handoff to copy the assignment and paste the reply. |
| [Antigravity](https://antigravity.google/docs/ide/extensions/acp/) | Requires `agy`. Pick a model and reasoning level from the available options. The workbench uses plan mode. |
| [GitHub Copilot](https://docs.github.com/en/copilot/reference/copilot-cli-reference/acp-server) | Preview. Requires Copilot CLI. The protocol may omit billing details. Check the provider and any custom key settings. |

To avoid sending a cloud API key, choose **Block metered APIs** on this page or in **Connections**. Confirm the change and look for the banner. The workbench clears cloud API keys and account lists and revokes any bridge in this tab that uses those keys. You can still browse public IDs, use original app accounts and call local services. **Allow metered APIs** requires a separate confirmation. Enter keys again to resume cloud calls.

A per-tab boolean can survive reload if the browser allows session storage. Check the banner in each tab. Other tabs, native account charges, locally forwarded requests and external clients are outside this guard.

**Subscriptions can have limits and paid overages.** Free plans can have limits too. If a plan is unverified, check it in the provider's app. Only select the acknowledgment box once you have checked extra usage settings and confirmed that no custom key is active. If the connection is blocked, resolve the sign-in or billing method with the provider first.

To stay on subscriptions, check each role and avoid **Metered API key** options. For example, choose Codex with ChatGPT. OpenAI API calls are billed separately. Mixing native and metered connections triggers a separate cost confirmation. ModelBridge never falls back to an API key when a quota runs out.

**Using Claude through Antigravity** draws on your Google plan when Claude is available in your Google AI Pro model list. This quota is separate from a Claude.ai subscription. The workbench shows provider snapshots when available. Check the appropriate **Claude / GPT** or **Gemini** pool. In the Antigravity CLI, use `/usage` to check your balance and `/config` to review **Use AI Credits**. Leave overages off to avoid automatic credit use when the included quota runs out. See [Google plans and AI credits](https://antigravity.google/docs/plans/).

### Use Claude Free through a manual desktop handoff

1. On the **Claude Desktop** card, select **Include a manual role in Team of three**. If you only use Desktop, handle each role manually. To assign just one connection, choose a letter and select **Use**.
2. When running the example below, inspect the assignment and any upstream text in the handoff dialog. Select **Copy assignment**. Start a new Claude Desktop chat, pick an available model and send the text yourself.
3. Paste the reply into ModelBridge. Remove sensitive details, verify the recipients and select **Approve pasted text**. The workbench cannot read your desktop chats or send messages for you.

Within each stage, automated roles finish first. Manual handoffs follow one at a time, each with its own **15-minute** timer. When using **Compare two models** in **Models**, choose **Switch review, keep draft** to handle another pending result first. Switching does not restart either timer.

### I already pay for Claude

Use the same manual handoff in Claude Desktop. This version never runs Claude Code or accepts a Claude.ai session token. For automated text generation, use a separate Anthropic API key in **Connections**. [Review service limits](../THIRD_PARTY.md).

## Decide what fits in six hours

Save your current work. In **App access**, choose your models, select **Team of three** and check the three assignments before confirming. This replaces the roles and assigned connections, clears previous results and keeps the task text. To set just one connection, choose a letter from A to H on its card and select **Use**.

In **Agent team**, expand **Team connections** to verify the models on A, B and C. Select **Synthesis** and check that it receives both **Feasibility** and **Risks**. Turn on **Pause after each stage**. Paste this into **Team task**.

```text
One engineer has six hours left today. The first release must import CSV files,
preview columns and flag duplicates. Import takes two hours, preview two hours,
duplicate detection one hour and acceptance testing one hour. An optional
export feature takes another 1.5 hours. The requirements do not specify which
field defines a duplicate. Never delete records automatically.

Feasibility should calculate required and total hours and propose an order.
Risks should identify the most dangerous assumption and give a false positive.
Synthesis should use both analyses to list what ships today, what to defer,
one question to resolve, and one acceptance test with input and expected output.
Keep each role's response under 120 words.
```

1. Choose **Run team** and review the destinations before confirming. Each text role receives the full task and the results of its selected parents. Text may cross providers. Remove sensitive details first.
2. Check the sender, model, recipients and full text in each review. Required work should total **6 hours**, or **7.5 hours** with export. Risks should flag the unspecified duplicate rule. Two people with the same name might have different member IDs.
3. Choose **Approve once** or **Approve pasted text** for each result you accept. After the first stage, choose **Continue unfinished work**. Check that Synthesis preserves the open question and its acceptance test keeps all records. Approve the final text to make **Save text** available.

## Change the team size and handoffs

In **Agent team**, choose **Agents** and **Team structure**, then select **Apply team size**. Review the assignments before confirming. Your task and connections stay, and previous results are cleared. Use **View role** to check each role’s instructions, connection and direct inputs.

- **Keep current roles** helps resize an existing team. Review the remaining roles and links after reducing the count.
- **Divide and merge** assigns a final editor. From 10 roles upward, group editors summarize the work first. The final editor receives those summaries.
- **Sequential handoff** passes only the previous role’s result. Ask each role to carry forward essential facts. **Independent** lets you compare separate proposals without an automatic merge.

**Max concurrent** applies to roles that can work in parallel. A sequential chain still runs one role at a time. Each stage completes automated roles before handling manual assignments individually. Each role has a 64 KiB input limit including instructions, task, direct parent results and formatting. Request shorter outputs or add a summary role if the input is too large.

Use **Add ComfyUI node** to pass approved text to a local image or video job. Each node occupies one role. Check the selected inputs and actual destination at approval time. Download media directly from the completed node. [See the video examples](comfy.md).

### Split work across connections

1. Configure A, B and C under **Team connections**. Open **Assign connections**. Set **Assign to** to **Starting roles without inputs**, then check A and B. Choose **Review changes** and confirm that the starting roles alternate between A and B.
2. Open the dialog again. Choose **Final outputs with no dependents** and check only C to put C in charge of the final result. Choose **All roles** to reassign the whole team. Only changed roles and their dependents lose previous results. Assigning connections sends no task.
3. After a run, use **Filter results** to show only final outputs. Select **Needs attention** to find failed, stopped, truncated or blocked roles. Use **Jump to a result** to inspect an individual role.

Chrome and Edge each completed a 32-role workflow with eight concurrent requests at peak against a local HTTP test endpoint. Provider limits still apply. The workbench uses a tab-specific in-memory queue for app roles and for team runs with concurrency set to 5–8. Keep the tab and the program open. After two minutes without polling, outstanding entries expire. There is no automatic replay.

## Decline, fix and resume

**Decline** or a timeout blocks roles that depend on that result. Independent branches can finish. An automated role allows up to 150 seconds from its request for approval. If an analyst assumes that identical names mean duplicates, decline that result and wait for the round to finish. Select the role and add “Compare two possible matching fields. Flag identical names for review only” under **Instructions and expected output**. Select **Continue unfinished work**. Unaffected completed branches stay intact.

For a completed result, choose **Rerun with downstream roles**. Changing the shared task or length clears all results. Declining, timing out or choosing **Stop all** does not refund usage. **Usage** shows requests and approvals for this tab. Check the provider for actual charges.

Select final outputs or **All roles**, then choose **Save completed results**. This text export contains role names and completed replies in the current view. Declined, truncated or unfinished replies stay out. Replies can quote the task or personal information. Review the file before sharing it. Approved text remains available for download after disconnecting the app in this tab. Refreshing the tab clears it.

## What approval covers

- Each approval releases one text result. Codex has a text submission tool only. Antigravity and Copilot follow their native sandbox and local policies. ModelBridge declines extra tool requests. Native clients may retain history and diagnostics.
- Native accounts require interactive approval here. Output length is a target. **Export flow** saves roles, instructions, connections and settings. It omits sign-in credentials, key fields, tasks and results. Inspect instructions, model filenames and prompts inside imported graphs before sharing. Native sessions cannot be turned into a **Local API**, starter kit or unattended workflow.
- The team API accepts text-only teams using local models or API keys. Turn off stage pauses and keep exactly one final role. Each temporary key allows up to 20 upstream calls, so a team can have at most 20 roles. A three-role team allows six full runs. App and manual roles stay in the workbench.
- Reconnect after 30 minutes of inactivity. **Disconnect tab** leaves the official account signed in. Follow your plan and organization policies and the [terms for the selected connection](../THIRD_PARTY.md).
