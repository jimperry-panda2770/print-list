# Testing

## The commands

| Command | What it checks | Time |
| --- | --- | --- |
| `npm run check:syntax` | Every JavaScript and JSON file can be read | Seconds |
| `npm run lint` | Common code mistakes and unsafe habits (ESLint) | Seconds |
| `npm run check:pwa` | Manifest, icons, offline list, links, version, security policy | Seconds |
| `npm run check:kit` | The shared kit wasn't changed inside this app | Seconds |
| `npm run check:production` | Secrets, leftovers and size | Seconds |
| `npm run test:unit` | That the checks themselves work | Seconds |
| `npm run checks` | All of the above | About ten seconds |
| `npm run test:browser` | Browser tests in Chromium, at computer and phone sizes | About 20 minutes |
| `npm test` | Everything | About 20 minutes |

Run one file with `npx playwright test app`. Watch it happen with `npx playwright test app --headed --project=chromium`. After a failure, `npx playwright show-report` shows pictures and steps if you ran it with `--reporter=html`.

There is no build, so "production build" means: serve the real files in a folder the way GitHub Pages does, open the app, then open it again without a signal. Every browser test runs that way, at an address like `/print-list/`. Nothing is served at the top address, so an app that only works there fails.

## What the browser tests cover

| File | Covers |
| --- | --- |
| `app.spec.js` | Links, asking, reviewing, batches, busy printers, failed copies, scheduling, quiet time, the quick list, time off, costs, invoices, downloads, setting up, search, the walkthrough, tasks |
| `signin.spec.js` | Codes, Google, signing out, 30 days, and what a client is never shown |
| `feedback.spec.js` | Feedback, with a pretend answer, and exactly what is sent to whom |
| `vote.spec.js` | Voting on ideas, with a pretend list |
| `injection.spec.js` | Harmful code in everything people can type, in a shared link, and in messages. Also that the security policy blocks code that gets through |
| `offline.spec.js` | Offline files, losing the signal, nothing from the list on the phone, whether it can be installed |
| `update.spec.js` | Updates that wait, fail, or meet other apps' files |
| `layout.spec.js` | Every screen for the admin and for a client: five sizes, the largest words, wide letters, accessibility in each theme, light and dark, button size |

**The tests never reach the real script.** `tests/browser/shop.js` is a pretend one. It answers the way the app expects, but checks less than the real one does. **So these tests say nothing about whether the real script is safe or right.** The people and prints in `tests/samples.js` are made up: Robin is the admin, and Fern and Moss are clients. The clock is set to noon on Wednesday, January 6, 2027.

`tests/browser/site.js` helps: `site.open(page, 'Fern')` starts the app signed in as a client, and gives back the pretend script. `script.sent('add')` shows what was asked, and `script.refuse(...)` makes it say no. `site.publish('99.1.0')` releases a pretend update, and `site.broken.add('app.js')` makes a download fail.

A new screen that shows words from people or a service belongs in `injection.spec.js`. Nothing adds it by itself.

## Known and not fixed yet

The tests found these in version 12.6.0. `KNOWN` in `layout.spec.js` lists each one with a limit, so the checks can pass, and a test fails if one gets worse. When you fix one, take it out there and here.

- **On the smallest phones, 320 wide, the largest words push the Help button off the right edge,** and the page scrolls a little sideways.
- On phones up to 390 wide with the largest words, the names in the bottom menu stick out of their buttons, and the form for scheduling a print is wider than its pop-up.
- With the largest words or wide letters, a few more words stick out: Text size in Appearance, Scheduled in the status form, the names in the setup steps, and What fits next.
- Headings in Help and What's new are 43 pixels tall. Our rule is 44.

One more was found by reading the code: **read aloud uses any voice on the phone.** Some voices send the words over the internet to be read, and here the words can be names and prices. Chore Pay already uses only voices kept on the device.

## Which browser

The tests run in **Chromium**, the engine inside Chrome and Edge. It is the only engine our apps support. Each test runs twice: at a computer's size (`chromium`) and at a phone's size with touch (`phone`).

Firefox and Safari aren't tested, so they may break without anyone noticing. That includes every iPhone and iPad. If someone in the family uses an app there, try it by hand before a release.

## What automatic tests can't show

Try these on a real phone after changing `sw.js`, the manifest or icons:

- [ ] Android, Chrome: install it, and open it from its icon in airplane mode
- [ ] Computer, Chrome or Edge: install it, and open it from its icon
- [ ] Optional, if anyone uses an iPhone (not supported): Safari, **Add to Home Screen**, and open it from its icon in airplane mode
- [ ] The icon isn't cut off, and the name fits under it
- [ ] Publish a small update: the message shows, **Later** and **Update now** both work, and you are still signed in
- [ ] Sharing a model from the MakerWorld app to Print List
- [ ] Printing an invoice, and saving it as a PDF
- [ ] Sign in with Google, and with a code, against the real script
- [ ] Read aloud, with TalkBack turned on as well
- [ ] The phone's own largest text size

A phone-sized window on a computer isn't a phone. Never write that installing was tested on Android or iPhone unless someone did it.

## Good habits

- Fixing a bug? First write a test that fails because of it.
- After writing a test, break the app on purpose and see it fail.
- Never loosen a test just to make it pass. If it is wrong, say why in the pull request.
- Write down what wasn't tested.
