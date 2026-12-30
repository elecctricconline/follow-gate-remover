# Follow Gate Remover

[![VirusTotal: 0 of 60 scanners flagged version 1.4.1](https://img.shields.io/badge/VirusTotal-0%2F60_flagged-1f7a4d?logo=virustotal&logoColor=white)](https://www.virustotal.com/gui/file/d6a7d980199d012ec2f0da57e7c4d07b2caad89346c4722a4351a55184df96cc)
[![Version 1.4.1](https://img.shields.io/badge/version-1.4.1-2b3c47)](../../releases/latest)
[![Data collected: none](https://img.shields.io/badge/data_collected-none-1f7a4d)](#is-it-safe)
[![Code: open to read](https://img.shields.io/badge/code-open_to_read-2b3c47?logo=github&logoColor=white)](follow-gate-remover)

A small Chrome extension that removes "follow me on X to unlock this" popups from websites.

**[Download the latest version](../../releases/latest)** · [Antivirus scan](https://www.virustotal.com/gui/file/d6a7d980199d012ec2f0da57e7c4d07b2caad89346c4722a4351a55184df96cc) · [Read the code](follow-gate-remover)

![The extension's popup in each of its states, in light and dark mode](screenshot.png)

## Install

You need Chrome on a computer. It takes about two minutes.

1. Open the [latest release](../../releases/latest) and download `follow-gate-remover.zip`.
2. Unzip it. On Windows, right-click it and choose **Extract All**. On a Mac, double-click it.
3. Move the `follow-gate-remover` folder (the one with `manifest.json` directly inside it) somewhere permanent, such as Documents. Chrome runs the extension from there, so don't delete it.
4. In Chrome, go to `chrome://extensions`.
5. Turn on **Developer mode** (top right).
6. Click **Load unpacked** (top left) and choose that folder.
7. Refresh any tabs you already had open.

## Use it

It works by itself. If it misses a popup, click the extension's icon and choose **Remove the popup on screen**. The switch there turns it off for the site you're on.

It can only show content the page has already loaded, so it won't work on every site. It is built to leave logins, payments and captchas alone.

Found a website that isn't supported? [Contact me on X](https://x.com/elecctricc) and I'll fix it.

## Is it safe?

You don't have to take my word for it:

- **The code is all here.** It's a few short files of plain JavaScript, with no outside libraries. If you don't read code, ask someone who does, or paste the files into an AI assistant and ask what they do.
- **It collects nothing and sends nothing.** There are no network requests in the code. It stores the list of sites where you've turned it off and, on a few pages, the "unlocked" note described below. Both stay in your browser.
- **You can check the download.** On 31 December 2026, [none of the 60 antivirus scanners on VirusTotal](https://www.virustotal.com/gui/file/d6a7d980199d012ec2f0da57e7c4d07b2caad89346c4722a4351a55184df96cc) flagged the exact zip in version 1.4.1. Its SHA-256 fingerprint is:

  ```
  d6a7d980199d012ec2f0da57e7c4d07b2caad89346c4722a4351a55184df96cc
  ```

  To compare it with your copy, run `Get-FileHash follow-gate-remover.zip` in PowerShell, or `shasum -a 256 follow-gate-remover.zip` on a Mac.

### Why does it need access to every website?

Chrome will say it can "read and change all your data on all websites". These popups can be on any site, so it has to be able to check each page you open. It doesn't run on X itself.

### What it does to a page

- It hides the popup and undoes any blur or scroll lock behind it.
- If a popup has its own "I followed" button, it may press that button to open the content. The website could record that click.
- Some pages only open once they find their own "unlocked" note in your browser. For one site, and for any page built on one widely reused template, it saves that note for you and reloads the page. One other site is sent straight to its public course page. This is all in [`sites.js`](follow-gate-remover/sites.js).
- It never follows anyone or posts anything.

## Update or remove it

It doesn't update itself. To update, replace the files in your folder with the new ones, then click the reload arrow on `chrome://extensions`.

To remove it, click **Remove** on `chrome://extensions`, then delete the folder.

---

Not affiliated with X or Google.
