'use strict';

const TIMEOUT = 1852;
const ALARM = "hoyolab-daily";
const ALARM_PERIOD_MINUTES = 360;
const MAX_RETRIES = 3;
const HOYOLAB_TZ_OFFSET_MS = 8 * 60 * 60 * 1000;

const RETCODE_CHECKED_IN = 0;
const RETCODE_ALREADY_CHECKED_IN = -5003;
const RETCODE_NO_CHARACTER = -10002;

const DONE_RETCODES = new Set([
    RETCODE_CHECKED_IN,
    RETCODE_ALREADY_CHECKED_IN,
    RETCODE_NO_CHARACTER
]);

const GAMES = [
    {
        name: "Honkai Impact 3",
        url: "https://sg-public-api.hoyolab.com/event/mani/sign",
        actId: "e202110291205111"
    },
    {
        name: "Genshin Impact",
        url: "https://sg-hk4e-api.hoyolab.com/event/sol/sign",
        actId: "e202102251931481"
    },
    {
        name: "Honkai: Star Rail",
        url: "https://sg-public-api.hoyolab.com/event/luna/os/sign",
        actId: "e202303301540311"
    },
    {
        name: "Zenless Zone Zero",
        url: "https://sg-public-api.hoyolab.com/event/luna/zzz/os/sign",
        actId: "e202406031448091",
        customHeaders: {
            'x-rpc-signgame': 'zzz'
        }
    },
    {
        name: "Petit Planet",
        url: "https://sg-act-public-api.hoyolab.com/event/luna/hyg/os/sign",
        actId: "e202611201450041",
        customHeaders: {
            'x-rpc-signgame': 'hyg'
        }
    }
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// HoYoLAB daily check-in resets at 00:00 UTC+8.
const todayStr = (nowMs = Date.now()) =>
    new Date(nowMs + HOYOLAB_TZ_OFFSET_MS).toISOString().slice(0, 10);

const isCaptcha = (body) =>
    Boolean(body?.data?.gt_result?.is_risk) ||
    Boolean(body?.data?.is_risk);

const updateBadge = async (alert) => {
    await chrome.action.setBadgeText({ text: alert ? "!" : "" });
    if (alert) {
        await chrome.action.setBadgeBackgroundColor({ color: "#D93025" });
    }
};

// Checks in a single game, retrying only on network or HTTP errors.
const checkIn = async (game) => {
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        try {
            const response = await fetch(game.url, {
                method: "POST",
                credentials: "include",
                body: JSON.stringify({ act_id: game.actId }),
                headers: {
                    "content-type": "application/json",
                    ...game.customHeaders
                }
            });
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            const body = await response.json();
            console.log(`[HoYoLAB] ${game.name}:`, body);

            if (isCaptcha(body)) {
                console.warn(`[HoYoLAB] ${game.name}: CAPTCHA verification required`);
                return { ok: false, needsAttention: true };
            }
            if (DONE_RETCODES.has(body?.retcode)) {
                return { ok: true, needsAttention: false };
            }
            console.warn(`[HoYoLAB] ${game.name}: unexpected retcode ${body?.retcode} (${body?.message})`);
            return { ok: false, needsAttention: true };
        } catch (e) {
            console.error(`[HoYoLAB] ${game.name} error (attempt ${attempt}/${MAX_RETRIES}): ${e.message}`);
            if (attempt < MAX_RETRIES) await sleep(TIMEOUT);
        }
    }
    return { ok: false, needsAttention: false };
};

const ensureAlarm = async () => {
    if (!(await chrome.alarms.get(ALARM))) {
        await chrome.alarms.create(ALARM, { periodInMinutes: ALARM_PERIOD_MINUTES });
    }
};

let inFlight = null;

const doRun = async () => {
    const today = todayStr();
    const { lastRunDates } = await chrome.storage.local.get({ lastRunDates: {} });
    const pendingGames = GAMES.filter((game) => lastRunDates[game.actId] !== today);
    if (pendingGames.length === 0) return;

    const updatedDates = { ...lastRunDates };
    let changed = false;
    let allOk = true;
    let needsAttention = false;
    for (const game of pendingGames) {
        const result = await checkIn(game);
        if (result.ok) {
            updatedDates[game.actId] = today;
            changed = true;
        } else {
            allOk = false;
            if (result.needsAttention) needsAttention = true;
        }
    }

    if (changed) {
        await chrome.storage.local.set({ lastRunDates: updatedDates });
    }
    if (allOk) {
        await updateBadge(false);
    } else if (needsAttention) {
        await updateBadge(true);
    }
};

const run = async () => {
    if (inFlight) return inFlight;
    inFlight = doRun();
    try {
        await inFlight;
    } finally {
        inFlight = null;
    }
};

chrome.runtime.onStartup.addListener(async () => {
    await ensureAlarm();
    await run();
});

chrome.runtime.onInstalled.addListener(async () => {
    await chrome.alarms.create(ALARM, { periodInMinutes: ALARM_PERIOD_MINUTES });
    await run();
});

chrome.alarms.onAlarm.addListener(async (a) => {
    if (a.name === ALARM) await run();
});
