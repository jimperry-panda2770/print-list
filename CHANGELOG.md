# Changelog

What changed in each version, for developers. People using the app see the notes in `version.js` instead.
The newest version is first, and must match `version` in `version.js`. The checks fail if it doesn't.

Use these headings when they apply: Added, Changed, Fixed, Removed, Security, **Saved data** (any change to what is stored, and how it is upgraded).

Versions up to 12.6.0 were copied from `version.js` when this file was started.

## [12.9.0] - 2027-01-01

### Added
- **Print guide** for the admin: `guide.js` (the app's own words and drawings, checked January 1, 2027), opened from Help and from a waiting print.
- `npm run check:standards`, with this app's answers in `scripts/standards-here.json`.

### Changed
- Shared kit 2.2.3 to **2.3.1**. The walkthrough uses `Kit.walk()`. The app's own rule for `#ktoast` and `#backnote` is gone, as the kit places them.
- `scripts/check-kit.js` and `scripts/project.js` match PWA-Template.

### Saved data
- No change. The walkthrough's mark keeps its name, so it doesn't show again by itself.

## [12.8.0] - 2027-01-01

### Added
- **Print it again**, for clients and the admin, on finished prints. `printAgain()` fills in the Add form as a draft. It is sent as an ordinary new request.
- **How many came out?** `countPrinted()` is asked everywhere the admin marks two or more copies printed: Queue, Quick list, a busy printer, prints that should be done by now, and Change status. Missing copies go back to Approved (`failed`), or are canceled as well (`stop`).
- Help says how to move one batch to another printer.
- `tests/browser/printed.spec.js`.

### Changed
- The admin's Print again approved a copy right away. Print it again opens the form first, so the app no longer sends `again`.
- Stop there is offered only when no other copies of that request are waiting for a printer, because the script would cancel those too.
- The pretend script in the tests answers `failed` and `stop` more like the real one: a repeated number changes nothing, and canceling needs something to cancel.

### Saved data
- No change to what is stored, and nothing new is asked of the private script. A half-filled Add form, kept until the window closes, also remembers that it came from Print it again. The app still expects version 7 of the script's answer.

## [12.7.0] - 2027-01-01

### Added
- The phone's Back button, with `back.js`. It closes what's open, asks before something typed is lost, goes back to the first screen, and needs a second press to leave from there.
- Feedback on every screen and form, also when signing in and when the list can't load. It opens on top of what's there, and can send another.
- An optional picture of the screen in feedback, with `snapshot.js`. It is covered except for the fixed words in `FIXED`.
- The screen and look in feedback, which can be unticked.

### Changed
- Moved to the shared kit 2.2.3. `olderKit` is gone from `scripts/app-facts.js`. What the older kit's styles held for this app is in `style.css`.
- The feedback form is the kit's. The admin's list and a client's replies are under More, in All feedback and My feedback.
- Appearance is called Colors and text size, and says System in place of Match my phone.
- Help says what feedback sends, including the random number for the phone that it already sent.

### Saved data
- No change to what is stored, or to what the private script is asked. The app still expects version 7 of its answer.

## [12.6.1] - 2026-12-31

### Security
- Read aloud uses only English voices stored on the device (`ownVoice()` in `kit.js`, the same as Chore Pay). Some others send the words over the internet, and here they can be names and prices. Without such a voice, the button is hidden.

### Fixed
- With the two largest text sizes on phones up to 480 wide: the buttons at the top, the menu at the bottom, the scheduling form, setup, What fits next and the status form fit, and nothing scrolls sideways.
- A column in a form or list is never wider than what is around it.
- Text size choices keep their words and tick inside.
- Headings in Help and What’s new are 44 pixels tall.

### Saved data
- Nothing changed in what is kept or sent to the script.

## [12.6.0] - 2026-12-30

### Changed
- Vote on ideas, under More: give a thumbs up or a thumbs down to ideas for the app. You have only a few thumbs up, so pick the ones you want most.
- The same screen shows what’s planned and what’s already here. The list can change every Sunday.
- Votes send your thumbs and a random number for your phone, so each phone counts once. No name or email.
- For developers: rules, automatic checks and tests. No file that people download changed for this.

## [12.5.0] - 2026-12-29

### Changed
- Under Feedback, choose Comment when it isn’t an idea, a problem or a question.

## [12.4.0] - 2026-12-27

### Changed
- Prints waiting for a printer are printed in a set order.
- Queued prints are numbered for each printer. Number 1 is next.
- Change order moves them with arrows, or tap a number to pick its place. Print next, under the three dots, puts one first.
- What fits next follows your order too.

## [12.3.0] - 2026-12-27

### Changed
- What’s shown as printing should now match the printers more closely.
- When you open the app and a print should be done by now, it asks: Finished, Still printing or It failed. Several can be answered together.
- If a printer is busy when you start another print, you can mark the old one finished or failed right there. This now works from Move and start now and from Change status too.

## [12.2.0] - 2026-12-26

### Changed
- Every save now ends with a tick and what happened, in the same place as the Saving message.
- Feedback and checking for updates show the same message.

## [12.1.0] - 2026-12-26

### Changed
- When you add a request, a notice says if a printer is unavailable, why, and when it should be back.
- You can still ask. Your request waits its turn.
- Mark a printer unavailable in Settings, under Printers. Give a reason, and a start and end if you know them.
- It comes back by itself at the end time, or tap Available again on Queue.
- Scheduling skips the time a printer is unavailable.

## [12.0.3] - 2026-12-26

### Changed
- More of our apps is now its own choice in the menu. It opens the list of all our apps.
- Credits is now called About this app. It still shows who made it.

## [12.0.2] - 2026-12-26

### Changed
- The read aloud button is now a letter A with sound waves, so it doesn’t look like a volume switch.

## [12.0.1] - 2026-12-26

### Changed
- The Google sign-in button now shows its colored logo.

## [12.0.0] - 2026-12-26

### Changed
- You can sign in with Google once your address has been added. Codes still work.
- Add your own Google address in Settings, under Your sign-in. Your PIN stays on until Google has worked once.
- For each client, choose Google, a code, or either one. Only people you list can get in.

## [11.3.0] - 2026-12-26

### Changed
- Give the app 1 to 5 stars, with or without a message, from the speech bubble at the top.
- Help has a search box that looks through past updates too, and shows the version at the top.
- The speaker button reads the screen aloud.
- Four text sizes and high contrast, under More, in Appearance.
- The update message is shorter. It shows your version, the new one and the main change.
- If you don’t open the app for 30 days, it asks for your code again.
- If an update needs you to do something, a card shows the steps when you open the app.

## [11.2.0] - 2026-12-26

### Changed
- Pick your own color theme: Workshop, Ocean, Sunset, Grape, Graphite or Fantastic. It’s under More, in Appearance.
- Choose light, dark, or match your phone.
- Your choice is only for you. Status colors stay the same in every theme.
- Invoices stay plain black on white in every theme.

## [11.1.0] - 2026-12-25

### Changed
- Help has a Credits button that shows who made the app.
- The speech bubble at the top is now there for you too. Use it to save your own ideas and problems.
- All feedback is on that one screen, instead of under Settings. A yellow dot means a client wrote something new.

## [11.0.0] - 2026-12-25

### Changed
- The menu is now at the bottom, in reach of your thumb. More has Refresh and Sign out.
- Each print takes less room. Tap its name to see the details.
- Three dots on a print open its other choices, such as Change and Cancel.
- Your name is larger, and Help and Feedback are icons at the top.
- Filter is a small link next to the title. Nothing was removed.
- Calendar, Finished, Costs, Invoices and Settings are under More. Search is the magnifying glass at the top.
- Queue shows Start printing and Copy number. Schedule and Change printer are under the three dots.
- What fits next, Could start sooner and Quick list are one line each until you tap them.

## [10.3.0] - 2026-12-25

### Changed
- You can cancel a request after it’s approved or queued, until it starts printing.
- Canceled requests stay on your list, marked Canceled, with the reason if there is one.
- Cancel is on every Approved and Queue card. Only copies that aren’t printed yet are canceled.
- When a client cancels something, a note shows at the top of Review, Approved and Queue until you dismiss it.
- Back to review in Finished brings back a canceled request.

## [10.2.0] - 2026-12-25

### Changed
- A clear “Saving” message shows while something saves, and the screen waits until it’s done.
- A green message confirms what was saved.
- If something goes wrong, a red message says why and stays until you close it. What you typed is kept.
- If the connection drops while saving, the app reloads your list so you can check before trying again.

## [10.1.0] - 2026-12-25

### Changed
- Updates now tell you what’s new before you install them. Choose Update now or Later.
- Help has a What’s new list, so you can look back at earlier changes.
- Put it on your phone: step-by-step install help for Android, iPhone, iPad and computers.
- The version number and update notes now live in one file, version.js.

## [10.0.0] - 2026-12-25

### Changed
- Feedback: send an idea, a problem or a question about the app, and see the reply.
- Search your own requests by name or number on My requests.
- Quick list shows every approved print by number, with one tap to pick a printer or mark it printed.
- Search finds any request by name, number or MakerWorld link.
- Printed before shows when a model was already printed.
- Approve all on the Review screen.
- Fix name and Change have the print time for one copy.

## [9.0.0] - 2026-12-24

### Changed
- Fixes and smaller improvements.
- Suggestions for moving a print to another printer that could start it sooner.
- A copy limit for each printer, with larger orders split into batches.
- Quiet time, and What fits next on the Queue screen.
- Settings sections open like drop-downs, and What you use hides parts you don’t need.
