# Send the problem (v1.24)

The owner approved the screens on 2026-12-22 and wants the reports by **email**.

## What the person sees
1. A tool does not finish: a card stands above the page's bar with the tool's name, the error, and **Send the problem**.
2. The sheet: a note (optional), what goes, what never goes, a switch for a picture of the panel, **Send** and **Copy instead**.
3. **Sent**, with a number such as MOE-7K2F9Q. If it was not sent, the sheet says so, keeps the note, and offers Send again.

*Send the result* under Diagnostics > Check the 21 new tools uses the same sheet.

Nothing leaves before Send is pressed. Something a person can put right (a locked layer, nothing selected) shows the plain
message only: `EXPECTED` in `core/report.js`.

## What goes, what never goes
| Goes | Never goes |
|---|---|
| The tool and its settings (numbers, switches, menus, colours) | The project and footage |
| The error, or the check's results | Project, comp and layer names: every name this panel has read since it opened becomes `[name]` |
| MOE, After Effects and system versions | File paths `[path]`, addresses `[email]`, API keys |
| The person's note, as they wrote it | A text typed into a tool: only its length. The name of a preset of theirs |
| The picture, with the switch on | In the picture: names, typed fields, previews and images are covered before it is drawn |

- CEP has no screenshot call. `app/ui/panelPicture.js` copies the panel's own page, covers it and draws it as a JPEG; it never
  shows After Effects. History, Diagnostics, Scene, Brand and Settings offer no picture. If it cannot be drawn, the report
  goes without one and the sheet says so.
- A name the panel never read (inside an error about another comp) is not known and cannot be covered.

## The way to the inbox
```
panel -- HTTPS --> reports.moemotion.com/api/report -- email service (Resend) --> the owner's inbox
```
- `server/reports/api/report.js` is one Vercel function, a project of its own: a release of updates never touches it. It
  stores nothing, logs only the email service's status number, and accepts only a MOE report (fixed fields, 2.5 MB, 12 an
  hour from one address). The email is plain text with the report as JSON and the picture attached.
- Pressing Send twice after a slow answer is one email (idempotency key = the number + the content).
- **The receiving address is never in this repository, in the panel or in an answer of the server.**

## Set it up (once, the owner)
1. An account on resend.com **with the address that should receive the reports**, and an API key from it. Without a
   verified domain that service delivers only to the account's own address, which is all this needs.
2. The Vercel project `moe-reports` from `server/reports`, with `REPORT_TO` and `RESEND_API_KEY` as secret variables.
3. The domain `reports.moemotion.com` on that project. `SERVER` in `core/report.js` is in every installed copy: keep it.
4. `GET https://reports.moemotion.com/api/report` must answer `{"ok":true,"ready":true}`, then one real report from a panel.

## Where it stands
- Built and tested with a stand-in for the email service (`tests/sendproblem.test.js`) and in Chromium on the mock.
- 2026-12-22, on the owner's word: the server is online. Vercel project `moe-reports` (`prj_VjPmLa5R3YzZfEHTX11UT1kxedPy`),
  deployment `dpl_2f2VPNciAgqNjmXTUnBdUuSzF5bV`, its two files byte for byte the ones of this repository (SHA-1 compared).
  `reports.moemotion.com` is on it and answered `{"ok":true,"ready":false}`: the two variables of step 2 are still missing, so it
  refuses every report for now.
- A variable reaches the server only with a new deployment: after the owner adds the two, redeploy that deployment.
- **Not yet**: no real report was posted, no real email was sent, and the card, the sheet and the picture were not seen inside
  After Effects (its Chromium is older than the one tested here).
- Before 1.24 goes out, step 4 must have passed. Until then Send says it was not sent, and Copy instead works.
- The approved picture said "We answer on the email of your licence". There is no licence yet, so the sheet does not promise
  an answer.
