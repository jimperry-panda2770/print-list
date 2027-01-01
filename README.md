# Print List

A small app for family and friends to ask for 3D prints from MakerWorld, and for the person with the printers to keep up with them. It installs on a phone, and the list lives in a private Google Sheet.

**For clients**
- Share a MakerWorld model, then pick a quantity and color
- Follow each request from review to printed, cancel it before it starts printing, or ask for it again with changes
- Send feedback about the app from any screen, and see the replies

**For the admin**
- Approve requests, queue them on a printer, and schedule around quiet time
- Mark a printer unavailable for maintenance, and clients see a notice
- See everything on a calendar, and search by name or number
- Track costs, licenses, invoices and packing slips
- Turn off the parts you don't use

**For everyone**
- Star ratings, searchable help, read aloud, four text sizes and high contrast
- Help on every screen, a walkthrough, a Print guide for queuing in Bambu Handy, and install steps for Android, iPhone and computers
- A message that says what's new before each update
- Clear messages while saving, when it's saved, and if something goes wrong

The version number, update notes and any steps for the admin are in `version.js`. `google.js` shows Google's sign-in button. `kit.js`, `working.js`, `back.js`, `snapshot.js`, `vote.js` and their styles are the shared kit, the same in every app, and are never edited here: Help, feedback with its covered picture, updates, messages while saving, the phone’s Back button and voting.

## Checking it

Every change goes on its own branch and through a pull request. Merging into `main` publishes the app.

With [Node.js](https://nodejs.org) 22 or newer: `npm ci`, then `npm run checks` for the quick checks, or `npm test` for everything. They use a pretend script and made-up people, and never reach the real ones. See [Testing](docs/testing.md), [How it works](docs/how-it-works.md) and, for Claude, [CLAUDE.md](CLAUDE.md). The files in `scripts/`, `tests/`, `docs/`, `.github/` and `.claude/` are for the people working on it. The app never downloads them.

# First-time setup

Do this once, on a computer. The Google script, `Code.gs`, is kept out of this repository. You need your own copy of it.

- `Code.gs` goes into a Google Sheet.
- The files in this repository are the website.

## Part 1: The Google Sheet

1. Go to sheets.google.com and make a blank Sheet. Name it **Print List**.
2. Choose **Extensions > Apps Script**.
3. Delete what is in the editor, paste in all of `Code.gs`, and save.
4. Close the Sheet's browser tab and open the Sheet again. After a few seconds, a **Print List** menu appears next to Help. Choose **Print List > Set up tabs**.
5. Google asks for permission. You may see "Google hasn't verified this app", because the app is your own script. Choose **Advanced**, then continue to your project, then **Allow**. If no tabs appear afterward, choose **Set up tabs** once more.
6. You should now see new tabs, including People, Colors and Requests. In **People**, replace the sample names and codes.

Rules for the People tab:

- Every code needs at least 6 letters or numbers, and no two people can share one.
- Pick codes that aren't birthdays, and make your admin PIN 8 or more.
- To add a client later, use **Settings > Add a client** in the app. It makes the code for you.
- First names or nicknames are enough.

**Never share this Sheet with clients. It shows every code.**

## Part 2: Turn the script on

1. In Apps Script, choose **Deploy > New deployment**.
2. Click the gear and choose **Web app**.
3. Set **Execute as** to **Me** and **Who has access** to **Anyone**. (Not "Anyone with Google account". The codes do the protecting.)
4. Press **Deploy** and copy the **Web app URL**. It ends in `/exec`.

## Part 3: The website

1. Open `config.js` in a text editor. Paste the URL between the quotes and save.
2. On GitHub, make a new public repository called `print-list`.
3. Choose **uploading an existing file** and drag in every website file. Leave out `Code.gs`, and never upload your codes.
4. Go to **Settings > Pages**. Set the branch to **main** and the folder to **/ (root)**, then save.
5. After a minute or two, your app is at `https://YOUR-NAME.github.io/print-list/`

## Part 4: Each phone or tablet

Open the app's address and tap **Put it on your phone**. It has steps for Android, iPhone or iPad, and computers.

- **Android:** once it's installed, tap **Share** on a MakerWorld model and pick **Print List**. If it isn't listed, tap **More**. It can take a minute to appear.
- **iPhone or iPad:** Apple doesn't let web apps appear in the Share menu. Copy the link, then tap **Paste link** in the app.

# Publishing an update

1. If the update has a new `Code.gs`, do that first. In the Google Sheet, choose **Extensions > Apps Script**, paste in the new code and save. Then choose **Deploy > Manage deployments**, tap the pencil, set Version to **New version**, and **Deploy**. The address stays the same.
2. In `version.js`, raise the version number and add a note at the top of the list. Put anything about costs or invoices under `admin`, so clients don't see it.
3. Upload every changed file **together with `version.js`** in one commit to `main`. Leave `config.js` alone, since it holds your address.
4. People see "An update is ready" with your notes. It installs when they tap **Update now**, or the next time they fully close and reopen the app.

If `version.js` isn't changed, phones keep the old copy.

| Kind of change | Example |
|---|---|
| New script needed, or a big change | 10.1.0 to 11.0.0 |
| New feature | 10.1.0 to 10.2.0 |
| Fix | 10.1.0 to 10.1.1 |

# Using it

## Everyday changes

| You want to | Do this |
|---|---|
| Change a code | Edit it in People. That person is signed out everywhere. |
| Handle a lost device | Change that person's code. |
| Sign everyone out | In the Sheet, choose **Print List > Sign everyone out**. |
| Hide a color you're out of | Untick Available in the Colors tab. |
| Add a color | Add a row in Colors with a name, a code like `#00aabb`, and a tick. |

## What is and isn't private

- Feedback goes to the people who make the app without a name: stars, comment, version, a random number for the phone, and the screen it came from unless that is unticked. A covered picture of the screen goes only if its box is ticked. The admin gets the comment with the name.
- The website and the script's address are public. They contain no names, codes or requests.
- The list only opens with a code. Clients see their own requests, and the admin sees everyone's.
- Ten wrong codes in a row pause new sign-ins for about 15 minutes. Clients and the admin are counted separately, and anyone already signed in is unaffected.
- On a shared device, untick **Keep me signed in** or tap **More > Sign out** when you finish.
- MakerWorld itself is not filtered.

## If something goes wrong

- **The People, Colors and Requests tabs are missing**: choose **Print List > Set up tabs** in the Sheet.
- **"Setup is not finished"**: check the URL in `config.js`.
- **"This may or may not have saved"**: the connection dropped before the answer came back. Check the list before you try again.
- **"The list did not answer"**: check that **Who has access** is **Anyone**.
- **An update doesn't show up**: open **Help > What's new > Check for updates**. GitHub can take about 10 minutes to publish.
- **Print List isn't in the Share menu**: remove the app, then install it again from Chrome.

## Google script changes

Version 10.3.0 and later need a script with `stop_` in it, which handles canceling. Version 11.0.0 needs no other script change. With an older script, the Cancel buttons for approved and queued prints don't show.

## Files

| File | What it is |
|---|---|
| `index.html`, `style.css`, `app.js` | The app |
| `theme.js` | Turns on the color theme each person picked. The colors are in `style.css` |
| `version.js` | Version number and what's-new notes |
| `config.js` | Your Google web app address |
| `sw.js` | Opening without a signal, and updates |
| `manifest.webmanifest`, `icon-*.png` | Home screen name and icons |

## Credits

Made by Jim Perry and Claude, an AI made by Anthropic. Models come from MakerWorld and their designers. Print List isn't connected to MakerWorld or Bambu Lab.
