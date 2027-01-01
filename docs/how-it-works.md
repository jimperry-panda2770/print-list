# How Print List works

General guides, such as branches, versions, publishing and recovery, are in [PWA-Template](https://github.com/jimperry-panda2770/PWA-Template/tree/main/docs). This page covers only what is particular to this app.

## Three separate parts

| Part | Where | Who can see it |
| --- | --- | --- |
| The app | This public repository, published by GitHub Pages | Anyone. It has no names, requests or prices |
| The script, `Code.gs` | A private Google account | Only Jim |
| The records | A private Google Sheet | The admin. Clients see their own requests, through the script |

The app sends every change to the script, and gets everything that person may see in return. **The script decides who may do what.** It isn't in this repository, so nothing here tests it. A mistake there isn't found by these checks.

## What is on the phone

**Nothing from the list.** It is asked for each time the app opens, and is gone when it closes.

| Name | Holds |
| --- | --- |
| `printlist.token` | The sign-in: a long random number the script knows. For the admin it is gone when the window closes, unless "Keep me signed in" was ticked. After 30 days without opening the app it is removed |
| `printlist.draft` (this window only) | A request that is half typed |
| `printlist.look`, `printlist.look.` with a role and name, `printlist.lookFor` | Colors and text size, for each person who uses this phone |
| `printlist.tour11.` with a role and name, `printlist.setup`, `printlist.ver` | Who saw the walkthrough, Hide this, and an older version mark |
| `printlist.feedback.` with a name | When a client last looked at their answers |
| `printlist.stops` | Cancellations the admin has seen, with the reason that was given |
| `printlist.askLater` | Prints the app shouldn't ask about for a while |
| `print-list.version`, `.used`, `.tasks` | The version last opened, the last day it was used, and finished tasks |
| `print-list.phone`, `.stars`, `.outbox` | A random number for feedback, the last rating, and feedback waiting to be sent |
| `print-list.voter`, `.votes`, `.votes.draft`, `.votes.wait`, `.ideas` | Voting |

So a first name can be in the name of a setting, and a reason for canceling can be in `printlist.stops`. There are two beginnings, with and without a hyphen. Both stay. A renamed `printlist.token` would sign everyone out.

## What the script sends back

```
{ ok, version, today, me, use, colors, limits, items, printers, printTypes, down, feedback, older,
  settings, licenses, memberships, clients, invoices }
```

- `version` is 7. With any other number the app stops and says which side is older.
- `me` says who is signed in. `use` says which parts are turned on.
- `items` are requests: `Requested`, `Approved`, `Done` or `Declined`. Each has `prints`, one for each batch: `Queued`, `Scheduled`, `Printing`, `Printed` or `Failed`. Batches that were queued together share a `group`.
- `settings`, `licenses`, `memberships`, `clients` and `invoices` are only for the admin. A print's `cost` and `invoice` are too.

### Rules that protect it

- New things have a number made on the phone. Trying again sends the same one, so it is saved once.
- One save runs at a time, with the screen covered. When the connection drops in the middle, the app gets the list again and asks people to check it.
- Each printer is held for a print's estimated time, at least 30 minutes, plus the minutes between prints. Quiet time counts too. The app works this out only to show it. The script refuses overlaps.
- The cost of a print is worked out in the app while typing, and again by the script. **Both have to use the same formula,** `workOut()` in `app.js`.

### Changing it is high risk

1. Say what changes in the app, and what changes in the script. They are published separately.
2. Agree with Jim on the order. While the two have different versions, nobody can use the app.
3. Teach the pretend script in `tests/browser/shop.js` the same change, and write a test.
4. Before the real script changes, make a copy of the Google Sheet: **File**, then **Make a copy**.

## What leaves the phone

| To | When | What is sent |
| --- | --- | --- |
| The private script (Google) | At opening, every 45 seconds while the app is on the screen, and with every change | The sign-in number and the change |
| Google sign-in | On the sign-in screen | What Google's own button sends. The app gets back a signed note |
| MakerWorld | When someone taps Preview or Find a print | Only the ordinary visit to that page |
| The App Feedback script (Google) | When someone sends feedback | Stars, kind, comment, the version, whether it was the admin, and a random number for the phone. Which screen and look, unless that is unticked. A covered picture of the screen, only if its box is ticked. No name |
| The App Feedback script (Google) | When someone opens or sends Vote on ideas | To open it, only the app's name. To vote, the thumbs and a random number |

The tests check these, except MakerWorld. A new address needs Jim's approval, and goes in both `hosts` in `scripts/app-facts.js` and the policy in `index.html`.

A model shared from the MakerWorld app arrives in the app's address. The app reads it and cleans the address right away.

A comment also goes to the private script, so the admin can answer it. That copy has the person's name, and a number of its own, so the two copies can't be matched. It goes first. If it can't be saved, nothing is sent, and the words stay.

## The picture for feedback

Everything is covered unless it's marked `data-safe`. `markFixed()` in `app.js` marks a heading, button or progress word only when its whole text is in the list `FIXED`. Anything else is covered, so a new one is safe by default. **Never add a name, a print, an amount, a date or anything a person typed.** Choices that can be ticked always stay covered. `APP.context` names a pop-up from the same list. `tests/browser/standards.spec.js` opens every screen with made-up names, prints and prices, and fails if one is painted.

## The phone's Back button

`goBack()` goes from the quick list to Approved, from an invoice to Invoices, and from any other screen to the first one. That is Review for the admin and My requests for a client. The kit closes pop-ups, and asks before something typed is lost. A half-typed request is kept, so nothing is asked about it. On the first screen and when signing in, it needs a second press to leave.

## Offline use and updates

`sw.js` keeps a copy of every file under the app's version. Without a signal the app opens and says it can't get the list. `config.js` is always asked for fresh first, so a new address arrives without an update.

A new version downloads in the background and waits for **Update now**. A download that fails is dropped, and the old version keeps working. Any change to a file people download needs a higher version. Otherwise it never reaches their phones.

## How it differs from the template

- It uses the shared kit since version 12.7.0, with `buttons: 'k'`. The screen for colors and text size is the app's own, in `app.js` and `theme.js`, because each person on a phone keeps their own.
- No `saves.js`, no `data.js` and no backup file: the records are in the Google Sheet, which has its own copies.
- The policy lets in Google's sign-in button, and the inline styles it needs.
- Search engines are asked to stay away, and there is no share button.
- Feedback is also kept in the app, because the admin answers it there. The form is the kit's. The answers are in All feedback and My feedback.
