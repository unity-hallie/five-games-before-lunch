"use strict";
let screenMode = "title";
let queuedBoost = false;
let held = false;
let finger = null;
let toastTime = 0;
let remainder = 0;
let day = 0;
function today() {
    return Math.floor(Date.now() / 86400000);
}
const records = new Map();
function recordKey(course) {
    return "sundrift-best-" + course;
}
function personalBest(course) {
    if (!records.has(course)) {
        try {
            records.set(course, Number(localStorage.getItem(recordKey(course))) || 0);
        }
        catch {
            /* Private window */
        }
    }
    return records.get(course) ?? 0;
}
function showRecord() {
    const classic = personalBest(0);
    const daily = personalBest(today());
    element("record").hidden = !classic && !daily;
    element("record").textContent =
        "BEST  " + classic.toLocaleString() + "  •  DAILY  " + daily.toLocaleString();
}
showRecord();
function change(mode) {
    screenMode = mode;
    held = false;
    finger = null;
    queuedBoost = false;
    element("home").hidden = mode !== "title";
    element("hud").hidden = mode !== "ride";
    element("pause").hidden = mode !== "ride";
    element("veil").hidden = ["title", "ride"].includes(mode);
    if (document.activeElement instanceof HTMLElement)
        document.activeElement.blur();
}
function dialog(mode, kicker, title, info, actions) {
    change(mode);
    element("eyebrow").textContent = kicker;
    element("heading").textContent = title;
    element("details").innerHTML = info;
    const choices = element("choices");
    choices.replaceChildren();
    actions.forEach(([label, action], index) => {
        const button = document.createElement("button");
        button.innerHTML = label;
        button.className = mode === "choice" ? "upgrade" : index === 0 ? "primary" : "";
        button.onclick = action;
        choices.append(button);
    });
}
function homeScreen() {
    day = 0;
    engine.reset(0);
    run = snapshot();
    change("title");
    showRecord();
}
function start() {
    engine.reset(day);
    run = snapshot();
    enableAudio();
    beat = 0;
    sparks = [];
    lift = 0;
    remainder = 0;
    toastTime = 0;
    change("ride");
    tone(440);
}
function guide() {
    dialog("guide", "Five sectors • One storm", "How to ride", `
  <p><strong>Hold ↓, Space or touch</strong> on the way downhill. Release in the valley to fly up the next slope.</p>
  <p><strong>Dive in the air</strong> to land on a downhill face. Chain smooth landings for points. Hitting an uphill face breaks your streak.</p>
  <p><strong>Press ↑ or tap Boost</strong> to leap. Every clean landing or three crystals restores a boost.</p>
  <p>Stay ahead of the storm for 3,600 m. Pick an upgrade at each flag. Press Esc to pause.</p>`, [
        ["Ride out", start],
        ["Back", homeScreen],
    ]);
}
function pauseGame() {
    if (screenMode === "pause") {
        change("ride");
        return;
    }
    if (screenMode !== "ride")
        return;
    dialog("pause", "Sector " + run.sector, "Paused", "Hold downhill · Release to fly · ↑ to boost", [
        ["Resume", () => change("ride")],
        ["Restart", start],
        ["Title", homeScreen],
    ]);
}
function pick(i) {
    engine.choose(i);
    run = snapshot();
    change("ride");
    tone(554);
    tone(830, 0.3, 0.06, "sine", 0.08);
}
function checkpoint() {
    const upgrades = [
        ["1  Tailwind <span>Higher cruising speed</span>", () => pick(0)],
        ["2  Lodestone <span>Wider crystal pickup</span>", () => pick(1)],
        ["3  Second wind <span>+1 slot, refill, +100 m lead</span>", () => pick(2)],
    ];
    dialog("choice", "Sector " + run.sector + " complete", "Pick an upgrade", "Effects stack for the rest of this ride.", upgrades);
}
function results() {
    if (parent !== window)
        parent.postMessage({ type: "caravan", gems: run.gems }, "*");
    const won = run.phase === Phase.Won;
    const record = run.score > personalBest(day);
    const best = Math.max(run.score, personalBest(day));
    records.set(day, best);
    try {
        localStorage.setItem(recordKey(day), String(best));
    }
    catch {
        /* Keep session score */
    }
    tone(won ? 660 : 110, 0.7);
    dialog("end", record ? "New personal best" : "Best • " + best.toLocaleString(), won ? "Storm outrun!" : "Caught in the storm", `<strong>${run.score.toLocaleString()} points</strong> · ${Math.floor(run.x / 5)} m · ${run.gems} crystals · ${run.bestChain} best chain<br>` +
        (won ? "You crossed all five sectors." : "Try boosting just before an uphill landing."), [
        ["Ride again", start],
        ["Title", homeScreen],
    ]);
}
function toast(text, color) {
    toastTime = 0.72;
    element("toast").textContent = text;
    element("toast").style.color = color;
    spray(23, color);
}
function feedback() {
    if (run.events & 1) {
        tone(740 + (run.gems % 3) * 120);
        spray(9, "#50ffed");
    }
    if (run.events & 2) {
        tone(554);
        tone(830, 0.26, 0.06, "sine", 0.09);
        toast("SMOOTH ×" + run.chain, "#87fff1");
    }
    if (run.events & 4) {
        tone(86, 0.24, 0.09, "triangle");
        toast("ROUGH LANDING", "#ffb274");
    }
    if (run.events & 8) {
        tone(220, 0.32, 0.07, "triangle");
        tone(440, 0.24, 0.07, "triangle", 0.065);
        spray(36, "#8afffb");
    }
}
function hud(dt) {
    toastTime -= dt;
    element("toast").style.opacity = String(clamp(toastTime * 5, 0, 1));
    element("score").textContent = run.score.toLocaleString();
    element("sector").textContent =
        `${day ? "DAILY" : "SECTOR"} ${run.sector}/5 · ${Math.floor(run.x / 5)} m`;
    element("distance").style.width = (100 * run.x) / finish + "%";
    element("power").textContent =
        "◆ " + run.gems + "  " + "▰".repeat(run.charges) + "▱".repeat(run.capacity - run.charges);
    const gap = Math.floor((run.x - run.storm) / 5);
    element("gap").textContent = "STORM −" + gap + " m";
    element("gap").style.color = gap < 60 ? "#ff6450" : "#ffbb63";
    const tip = run.x < 1600 ? "Hold ↓ or touch downhill · Release to fly" : run.chain ? "CHAIN ×" + run.chain : "";
    element("hint").textContent = gap < 60 ? "Storm closing in!" : tip;
}
element("play").onclick = start;
element("daily").onclick = () => {
    day = today();
    start();
};
element("guide").onclick = guide;
element("pause").onclick = pauseGame;
element("burst").onclick = () => {
    queuedBoost = true;
};
canvas.onpointerdown = (e) => {
    if (screenMode === "ride" && finger === null) {
        canvas.setPointerCapture(e.pointerId);
        finger = e.pointerId;
    }
};
canvas.onlostpointercapture = (e) => {
    if (e.pointerId === finger)
        finger = null;
};
window.onblur = () => {
    if (screenMode === "ride")
        pauseGame();
};
window.onkeydown = (e) => {
    if (screenMode !== "ride" &&
        e.target instanceof HTMLButtonElement &&
        ["Space", "Enter"].includes(e.code))
        return;
    if (e.repeat)
        return;
    if (["Space", "ArrowUp", "ArrowDown"].includes(e.code))
        e.preventDefault();
    if (e.code === "Escape") {
        if (screenMode === "guide")
            homeScreen();
        else
            pauseGame();
    }
    else if (screenMode === "choice" && ["1", "2", "3"].includes(e.key))
        pick(Number(e.key) - 1);
    else if (screenMode === "ride") {
        if (["Space", "ArrowDown", "KeyS"].includes(e.code))
            held = true;
        if (["ArrowUp", "KeyW"].includes(e.code))
            queuedBoost = true;
    }
    else if (["title", "end", "guide"].includes(screenMode) && ["Space", "Enter"].includes(e.code))
        start();
};
window.onkeyup = (e) => {
    if (["Space", "ArrowDown", "KeyS"].includes(e.code))
        held = false;
};
function update(dt) {
    remainder += dt * 120;
    const steps = Math.floor(remainder);
    if (!steps)
        return;
    remainder -= steps;
    engine.advance(steps, held || finger !== null, queuedBoost);
    queuedBoost = false;
    run = snapshot();
    feedback();
    soundtrack();
    hud(steps / 120);
    if (run.phase === Phase.Upgrade)
        checkpoint();
    if (run.phase === Phase.Won || run.phase === Phase.Lost)
        results();
}
let last = performance.now();
let time = 0;
function frame(now) {
    const dt = clamp((now - last) / 1000, 0, 0.06);
    last = now;
    if (screenMode === "ride")
        update(dt);
    const title = screenMode === "title" || screenMode === "guide";
    if (title || screenMode === "ride")
        time += dt;
    if (title)
        titleScene(time);
    else
        course(time, screenMode === "ride" ? dt : 0);
    requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
