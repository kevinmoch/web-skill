# Scheduled Tasks and Automation

Scheduled tasks let the assistant execute an instruction at an agreed time and leave the result in a conversation. You can run once, repeat with a preset or Cron expression, or use a fixed interval. Results currently land in Chatbot sessions, with in-app unread markers and execution history.

## What you can do

- Create, edit, enable, disable, and delete tasks.
- Choose one-time, preset frequency, Cron, or fixed interval, with an explicit time zone.
- Produce fixed text or let the current model and enabled tools complete an agent task.
- Run now, stop an active run, and inspect execution history.
- Deep-link from history to the run inspector or target session and review unread results.

## Start from the empty state or an example

Open **Console → Runs → Scheduled Tasks**. With no tasks, the page shows three example cards. Selecting an example opens a prefilled creation dialog, or you can click **Create task** directly.

![The scheduled-task empty state, examples, and creation entry](/docs-assets/schedules/en/S-schedules-01-empty-examples.png)

Examples only prefill the form; you can change every value before saving. On the extension, the host-status bar also reports whether the side-panel executor is online and how many items are queued, coalesced, or dropped.

## Create a task

The creation dialog contains basic information, the execution plan, and task content:

1. **Name and enabled**: a name is required, up to 80 characters. New tasks are enabled by default, and the page estimates the first execution.
2. **Execution plan**: choose one method, then verify the next execution and time zone.
3. **Task content**: the default is **Agent**, with **Fixed text** as the alternative. The instruction is required and limited to 2000 characters.
4. **Session routing**: an agent task can create a fresh session each time or write into the latest active or selected existing session. Fixed text is useful for deterministic reminders.
5. Save and return to the list to verify the plan and state.

![The scheduled-task creation dialog with schedule, time zone, and content](/docs-assets/schedules/en/S-schedules-02-create-plan.png)

The parsed schedule and time zone are visible before saving; invalid expressions and nonexistent local times produce form errors.

### Choosing among four schedule types

| Type | Use it for | Current rule |
| --- | --- | --- |
| One-time | A reminder or action at one date and time | Must be a valid future time when enabled; an expired task cannot appear enabled |
| Preset frequency | Every 5 minutes, hourly, weekdays at 9 AM, and other common schedules | Ten presets fill the corresponding Cron expression |
| Cron | A custom recurring schedule | Five fields, with a next-run preview |
| Fixed interval | A precise elapsed duration | 60–2147483647 seconds, with minute/second input modes |

The default time zone is the device's IANA zone, with common alternatives available per task. Daylight-saving gaps, repeated local times, and UTC offsets follow deterministic rules; trust the form's preview when reviewing them.

## Manage tasks in table or card view

The page offers table and card views, both paginated. The toolbar shows the total, host status, refresh, and creation controls. Approaching or reaching the task quota produces a visible notice.

![The scheduled-task table with schedule, time zone, last status, and actions](/docs-assets/schedules/en/S-schedules-03-table.png)

The table is useful for comparing schedules, states, and next-run times across tasks.

![The scheduled-task card view with state, schedule, and inline actions](/docs-assets/schedules/en/S-schedules-04-cards.png)

Cards work better in narrower windows; both views operate on the same task data.

Each entry can be enabled, disabled, run immediately, edited, or deleted; an active task offers **Stop**. When you edit an active task, the current run keeps its initial configuration snapshot and changes affect later executions.

## Chat-based management needs an explicit switch

**Scheduled task tools** are on by default for this host. You can confirm or change the switch in **Settings → Agent Runtime → Agent capabilities**. The assistant can query and manage tasks, while creation, material field changes, deletion, and immediate execution still require human confirmation.

![The human-confirmation card before creating or changing a scheduled task in chat](/docs-assets/schedules/en/S-schedules-06-agent-confirm.png)

The card identifies the task, schedule, and action. Denial means no write; limited changes such as a name-only edit follow the current policy.

Scheduled execution is non-interactive: it cannot leave a confirmation card waiting indefinitely. An operation that requires interactive approval but is not allowed in a non-interactive run receives a structured refusal and an audit record. Scheduled agent runs inherit the current interaction **max turns** setting when no override is set (the system default is 1000 turns); a run has no overall time limit and can be cancelled manually. Per-tool timeouts and cancellation still apply.

## Run now, history, and unread results

**Run now** asks for confirmation first. Once active, the task can be stopped from the list or its detail. The detail sheet contains:

- The creation source and current instruction source, with a visible warning when the Agent changed the instruction.
- Current plan, time zone, next/previous execution, and localized errors.
- The latest 20 history records, including running, success, failure, missed, skipped, and their reasons.
- **View run details** and **View conversation result** deep links.

![Task details and execution history with run and session entries](/docs-assets/schedules/en/S-schedules-05-detail-history.png)

History connects one schedule to its actual run and conversation result, making “why did it not run” and “where did the result go” answerable.

A completed task can add an unread marker to its target session. Follow the history or reminder to the result instead of searching the session list manually.

![The in-app unread marker and result entry after a scheduled task finishes](/docs-assets/schedules/en/S-schedules-07-result-unread.png)

The unread marker and history share the same task, run, and session link, so a reminder never leads nowhere.

## Stop and delete

- **Stop** cancels the current execution without changing future schedules.
- **Disable** prevents future scheduling and clears queued items that have not started.
- **Delete** asks first and explains schedule removal and execution-history cleanup; existing chat records follow the confirmation text. Deleting an active task also sends cancellation so a late callback cannot resurrect it.

![The confirmation dialog before deleting a scheduled task](/docs-assets/schedules/en/S-schedules-08-stop-delete.png)

Stopping one run, disabling the schedule, and deleting the task are separate actions with different scopes.

## Browser and extension availability

- A regular web host can connect the web scheduler runtime, usually while the page remains alive. Availability in this site's Demo follows its actual wiring.
- The reference extension uses MV3 alarms, persistent storage, and the side-panel executor. Browser shutdown, extension termination, or an offline side panel can delay execution.
- The current version does not promise OS-level always-on execution, cross-device cloud sync, automatic retry, or proactive scheduled results pushed to external IM platforms.
- One executor currently serializes agent runs; later messages can queue or be cancelled before sending. The list and history remain the authoritative states.

## When something goes wrong

- **Chat-based creation is missing**: enable scheduled-task tools and confirm the current model supports tools.
- **A task does not fire**: check executor availability, one-time expiry, interval validity, and queued/dropped counts in the host-status bar.
- **The result cannot be found**: follow the task's execution history to its target session or run inspector.
- **A task keeps running**: stop it first; disable or delete it when future executions should also stop.
- **Cron or time-zone validation fails**: use the next-run preview instead of guessing local time around a daylight-saving transition.
