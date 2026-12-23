# Send the problem (v1.24)

The owner, 2026-12-22: no server. Send opens the person's **own email**, to the owner, with the problem written in it.

## What the person sees
1. A tool does not finish: a card stands above the page's bar with the tool's name, the error, and **Send the problem**.
2. The sheet: a note (optional), what is in the email, what is never in it, and **Send**, **Open in Gmail**, **Copy**.
3. Send opens a new email in their email program, addressed and written. They read it, may change it, and send it.
4. The sheet says **One step left: press Send in your email**. The panel cannot know whether they did, so it never says "Sent".
   If nothing opened (no email program on that computer), the same sheet offers Gmail in the browser, Copy, and the address.

*Send the result* under Diagnostics > Check the 21 new tools uses the same sheet.

Something a person can put right (a locked layer, nothing selected) shows the plain message only: `EXPECTED` in
`core/report.js`.

## What is in the email
| In it | Never in it |
|---|---|
| The tool and its settings (numbers, switches, menus, colours) | The project and footage |
| The error, or the check's results | Project, comp and layer names: every name this panel has read since it opened becomes `[name]` |
| MOE, After Effects and system versions | File paths `[path]`, addresses `[email]`, API keys |
| The person's note, as they wrote it | A text typed into a tool: only its length. The name of a preset of theirs |

- The owner sees the address it was sent from, as with any email, and can answer it.
- The subject starts with a number such as MOE-7K2F9Q, so reports are easy to find and filter.
- No picture: a link cannot attach a file. A person can add a screenshot to the email themselves.
- A name the panel never read (inside an error about another comp) is not known and cannot be covered.

## How it opens
- `report.mail` writes a `mailto:` link, or a link of Gmail's own compose window. `app/ui/openUrl.js` opens it with CEP's
  `openURLInDefaultBrowser`, which takes `mailto` (`extension/lib/CSInterface.js`).
- Windows opens links of about 2,000 characters, and an Arabic letter is six of them. A longer report (about 250 Arabic
  letters, or a check result) is copied: the email opens with a line that asks to paste it and as much as fits below.
- Reports go to MOE's own address, `keyframe` at moemotion.com (the owner, 2026-12-23). The domain's mail is forwarded by ImprovMX
  (its MX records were read on that day); an email written by `report.mail` and sent from
  Gmail reached the owner on 2026-12-23. The tool
  check's result, sent from the panel in After Effects 26.5.4x3, arrived the same day.
- The address is `TO` in `core/report.js`: in this repository and in every installed copy, seen by everyone who presses Send.
  Changing it later reaches people only with an update.

## Where it stands
- Tested on the mock and in Chromium (`tests/sendproblem.test.js`). **Not yet** opened from inside After Effects: one real
  report, by Send and by Gmail, before 1.24 goes out.
- An earlier version posted to a server of ours. The owner cancelled it before any report was sent: `server/reports` and the
  picture of the panel are gone from the code, and the Vercel project `moe-reports` is paused.
