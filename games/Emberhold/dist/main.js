"use strict";
function restart(route = 0) {
    auto = false;
    paused = false;
    city = fresh();
    city.route = route;
    particles = [];
    selected = inspect = hover = -1;
    sync();
    paintGround();
    refresh();
}
function pauseOrStart() {
    if (city.stage === "night") {
        paused = !paused;
        timing();
        detail();
    }
    else if (city.stage === "build")
        launch();
}
function tile(e) {
    const r = canvas.getBoundingClientRect();
    const x = Math.floor((((e.clientX - r.left) * canvas.width) / r.width - edge) / cell);
    const y = Math.floor((((e.clientY - r.top) * canvas.height) / r.height - edge) / cell);
    return x < 0 || x >= cols || y < 0 || y >= rows ? -1 : y * cols + x;
}
canvas.onpointermove = (e) => {
    const i = tile(e);
    if (i !== hover) {
        hover = i;
        if (current())
            detail();
    }
};
canvas.onpointerleave = () => {
    hover = -1;
    if (current())
        detail();
};
function sunburst(x, y) {
    if (sim.state(4 /* BattleStat.Recharge */) || paused)
        return;
    sim.cast(x, y);
    burst(40 + cell * x, 40 + cell * y, "#ffe57e");
    tone(155, 0.4, 0.1, "triangle");
}
canvas.onclick = (e) => {
    const i = tile(e);
    if (i < 0)
        return;
    if (city.stage === "build")
        place(i);
    else if (city.stage === "night")
        sunburst(i % cols, Math.floor(i / cols));
};
el("go").onclick = pauseOrStart;
el("pause").onclick = pauseOrStart;
el("redraw").onclick = redraw;
el("deck").onclick = deckList;
el("help").onclick = guide;
function valleysMenu() {
    modal("New settlement", "Choose a valley", "Selecting a valley replaces the current settlement.", [
        ["Mossbank · Easy", () => restart(1)],
        ["Ember Vale · Normal", () => restart(0)],
        ["Frostpass · Hard", () => restart(2)],
        ["Back", () => refresh()],
    ], city.stage !== "lost" && city.stage !== "won");
}
el("reset").onclick = valleysMenu;
el("speed").onclick = () => {
    speed = speed === 1 ? 2 : speed === 2 ? 4 : 1;
    timing();
};
el("auto").onclick = () => {
    auto = !auto;
    nextTask = performance.now() + 1800;
    timing();
    if (auto)
        notify("Steward will build, draft and defend.");
};
window.addEventListener("pointerdown", enableAudio, { once: true });
window.onkeydown = (e) => {
    if (e.repeat || !expedition.hidden)
        return;
    enableAudio();
    if (!el("modal").hidden) {
        if (e.key === "Escape" && dismissible)
            closeModal();
        else if (e.key === "Escape" && auto) {
            auto = false;
            timing();
            el("kicker").textContent = "Steward off · Your decision";
        }
        return;
    }
    if (e.code === "Space") {
        e.preventDefault();
        pauseOrStart();
    }
    else if (e.key === "Escape") {
        selected = inspect = -1;
        refresh();
    }
    else if (/^[1-6]$/.test(e.key))
        selectCard(Number(e.key) - 1);
};
// The steward pays the same costs and uses only visible cards and positions.
function value(i, k) {
    const near = (kind) => city.lots.reduce((sum, b, j) => sum + (b.kind === kind && distance(i, j) < 1.5 ? b.level : 0), 0);
    const coverage = road.filter((j) => distance(i, j) <= radius(k)).length;
    const military = near(Kind.Beacon) + near(Kind.Frost) + near(Kind.Kiln) + near(Kind.Spire);
    if (radius(k)) {
        const appeal = k === Kind.Frost && city.lots.some((b) => b.kind === k) ? -5 : 0;
        return coverage + near(Kind.Forge) * 2 + (city.lots[i].kind ? 2 : 0) + appeal;
    }
    const space = road.filter((j) => distance(i, j) < 2.4).length;
    switch (k) {
        case Kind.Forge:
            return military * 3.5;
        case Kind.Home:
            return (beds() <= city.pop + 1 ? 14 : 1) + near(Kind.Market) * 2 - space;
        case Kind.Farm:
            return (netFood() < 3 ? 13 : 1) + near(Kind.Mill) * 2 - space;
        case Kind.Market:
            return (city.day < 6 ? 7 : 2) + near(Kind.Home) * 4 - space;
        case Kind.Mill:
            return near(Kind.Farm) * 4 + 3 - space;
        case Kind.Abbey:
            return (city.hp < 10 ? 10 : 1) - space;
        case Kind.Bank:
            return city.pop / 2 - space;
        case Kind.Garden:
            return near(Kind.Home) + near(Kind.Farm) + near(Kind.Abbey) - space;
        default:
            return 0;
    }
}
function steward() {
    if (city.stage === "council") {
        resolveVote(caravan().choices.find((v) => v.available !== false));
    }
    else if (city.stage === "draft") {
        const order = city.boon ? [1, 0, 3, 5, 2, 4] : [4, 3, 8, 7, 9, 1, 2, 5, 6, 10, 11, 12];
        const best = order.find((k) => city.offers.includes(k));
        closeModal();
        accept(city.offers.indexOf(best));
    }
    else if (city.stage === "build") {
        let high = 0, slot = -1, target = -1;
        city.hand.forEach((k, s) => {
            if (!k)
                return;
            for (let i = 0; i < 96; i++) {
                if (reason(i, k))
                    continue;
                const priority = city.day === 1 && k === Kind.Beacon ? 100 : 0;
                const score = value(i, k) + priority;
                if (score > high) {
                    high = score;
                    slot = s;
                    target = i;
                }
            }
        });
        if (slot >= 0) {
            selected = slot;
            place(target);
        }
        else
            launch();
    }
    else if (city.stage === "night" && !sim.state(4 /* BattleStat.Recharge */)) {
        for (let i = 0; i < sim.state(0 /* BattleStat.Count */); i++) {
            if (sim.enemy(i, 0 /* ShadeStat.Health */) > 0) {
                sunburst(sim.enemy(i, 1 /* ShadeStat.X */), sim.enemy(i, 2 /* ShadeStat.Y */));
                break;
            }
        }
    }
}
let previous = performance.now(), nextTask = 0, remainder = 0, time = 0;
function frame(now) {
    const dt = Math.min(0.1, (now - previous) / 1000);
    previous = now;
    if (now > expiry && message) {
        message = "";
        el("notice").textContent = "";
    }
    const blocked = !el("modal").hidden && city.stage !== "draft" && city.stage !== "council";
    if (expedition.hidden && !blocked && !paused) {
        time += dt;
        if (auto && now > nextTask) {
            steward();
            nextTask = now + (city.stage === "night" ? 220 : 1500) / speed;
        }
        if (city.stage === "night") {
            remainder += dt * 30 * speed;
            const ticks = Math.floor(remainder);
            remainder -= ticks;
            const hp = sim.state(2 /* BattleStat.Damage */);
            const cd = Math.ceil(sim.state(4 /* BattleStat.Recharge */) / 30);
            sim.step(ticks);
            if (sim.state(1 /* BattleStat.Kills */) !== lastKills) {
                tone(330 + (sim.state(1 /* BattleStat.Kills */) % 5) * 44, 0.1, 0.035);
                lastKills = sim.state(1 /* BattleStat.Kills */);
                detail();
            }
            if (hp !== sim.state(2 /* BattleStat.Damage */)) {
                resources();
                tone(92, 0.3, 0.08);
            }
            if (cd !== Math.ceil(sim.state(4 /* BattleStat.Recharge */) / 30))
                detail();
            if (sim.state(3 /* BattleStat.Done */)) {
                settle();
                nextTask = now + 2100 / speed;
            }
        }
        soundtrack();
    }
    if (expedition.hidden)
        drawScene(time, paused ? 0 : dt);
    requestAnimationFrame(frame);
}
sync();
paintGround();
icon(() => building(Kind.Beacon), el("seal"));
refresh();
requestAnimationFrame(frame);
