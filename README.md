# Print List setup

Do this once, on a computer. Unzip the folder first.

- `google/Code.gs` goes into a Google Sheet.
- Everything inside `website` goes to GitHub.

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

1. Open `website/config.js` in a text editor. Paste the URL between the quotes and save.
2. On GitHub, make a new public repository called `print-list`.
3. Choose **uploading an existing file** and drag in every file from inside the `website` folder. Leave out `Code.gs` and never upload your codes.
4. Go to **Settings > Pages**. Set the branch to **main** and the folder to **/ (root)**, then save.
5. After a minute or two, your app is at `https://YOUR-NAME.github.io/print-list/`

## Part 4: Each phone or tablet

1. Open the app's address in Chrome.
2. Open the Chrome menu, choose **Add to Home screen**, then **Install**.
3. Open Print List and sign in.
4. On a MakerWorld model, tap **Share** and pick **Print List**. If it isn't listed, tap **More**. It can take a minute to appear after installing.

Copying the link and tapping **Paste link** in the app also works.

## Updating to version 7

1. In your `print-list` repository, choose **Add file > Upload files**.
2. Upload `app.js`, `sw.js` and `README.md`, then commit.

Leave `config.js` alone, since it holds your address.

New in version 7: the Add screen has a **Find a print on MakerWorld** button.

New in version 6: **Fix name** turns a pasted MakerWorld link into the title. The Google script is the same as in version 5.

If you are coming from version 4 or earlier, you also need the version 5 script. Do the script first, and upload `style.css` too:

1. In the Google Sheet, choose **Extensions > Apps Script** and open `Code.gs`.
2. Select everything, paste in the new `Code.gs`, and save.
3. Choose **Deploy > Manage deployments**, tap the pencil, set Version to **New version**, then **Deploy**. The address stays the same.
4. Then upload the website files as above. Until both are done, the app says it is out of date.

The Sheet updates itself the first time someone opens the app. It copies the Prints tab first, as **Prints backup 3**.

New in version 5:

- A scheduled print holds its printer for its estimated time (at least 30 minutes) plus a gap you choose in **Settings > Scheduling**. Overlaps are refused by the script itself.
- Names come from the link, the shared title or an earlier request for the same model. If there is none, you can type one.
- The calendar works for clients.

## Everyday changes

| You want to | Do this |
|---|---|
| Change a code | Edit it in People. That person is signed out everywhere. |
| Handle a lost device | Change that person's code. |
| Sign everyone out | In the Sheet, choose **Print List > Sign everyone out**. |
| Hide a color you're out of | Untick Available in the Colors tab. |
| Add a color | Add a row in Colors with a name, a code like `#00aabb`, and a tick. |
| Update `Code.gs` later | Paste the new code, then **Deploy > Manage deployments > Edit > New version**. This keeps the same URL. |

## What is and isn't private

- The website and the script's address are public. They contain no names, codes or requests.
- The list only opens with a code. Clients see their own requests, and the admin sees everyone's.
- Ten wrong codes in a row pause new sign-ins for about 15 minutes. Clients and the admin are counted separately, and anyone already signed in is unaffected.
- On a shared device, untick **Keep me signed in** or tap **Sign out** when you finish.
- MakerWorld itself is not filtered.

## If something goes wrong

- **The People, Colors and Requests tabs are missing**: choose **Print List > Set up tabs** in the Sheet.
- **"Setup is not finished"**: check the URL in `config.js`.
- **"The list did not answer"**: check that **Who has access** is **Anyone**.
- **Print List isn't in the Share menu**: remove the app, then install it again from Chrome.
