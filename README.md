# HoYoLAB Daily Check-in

A minimal Chrome extension automatically check-in to HoYoLAB to claim rewards for Honkai Impact 3rd, Genshin Impact, Honkai: Star Rail, Zenless Zone Zero, and Petit Planet.

**Update:** Since miHoYo may add a CAPTCHA to the check-in process, this extension will **not** work on the days when CAPTCHA completion is required. From my experience, if you don't log in and out of your account regularly, the attendance system won't ask for a CAPTCHA completion.

## Requirements

This extension only works on Chromium-based browsers.

## How to Use

1. **Sign in to [HoYoLAB](https://www.hoyolab.com/)** if you haven't done so on this browser within a year.
2. **Clone** this repository, or download ZIP and then extract it.
3. On your browser, go to **Manage extensions** at `chrome://extensions/`.
4. Enable **Developer Mode**.
5. Choose **Load unpacked**, and then choose the folder you got after step 2.

All steps above are one-time processes. After that, you just need to start your browser at least once per day (resets at 00:00 UTC+8). This extension will claim HoYoLAB Daily Check-in rewards automatically, and display a `!` badge on its icon if your session expires or a CAPTCHA is required.

This extension is **not** be synced to your Google account. If you want to use this extension on another Chrome user or browser, you'll need to do each step manually again. In addition, you need to stay signed in to HoYoLAB by signing in at least once per year.

## Assets Sources

Favicon: [HoYoLAB.png](https://genshin-impact.fandom.com/vi/wiki/HoYoLAB?file=HoYoLAB.png).
