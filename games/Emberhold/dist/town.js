"use strict";
function fresh() {
    return {
        day: 1,
        delivered: -1,
        camp: 0,
        wagons: false,
        harvest: false,
        fair: 0,
        route: 0,
        gold: 24,
        food: 5,
        pop: 5,
        hp: 16,
        perks: 0,
        kills: 0,
        stage: "build",
        lots: Array.from({ length: cols * rows }, () => ({ kind: 0, level: 0 })),
        deck: [1, 1, 2, 5, 6, 7, 8, 3, 1, 5, 6, 7],
        hand: [1, 1, 5, 6, 7, 8],
        offers: [],
        boon: false,
        log: ["The caravan found a sheltered valley."],
        seed: Math.floor(Math.random() * 4294967296),
    };
}
const saveKey = "emberhold-v3";
function loadCity() {
    try {
        const data = JSON.parse(localStorage.getItem(saveKey) || "null");
        if (data?.lots?.length === cols * rows)
            return data;
    }
    catch {
        /* A private window can still play. */
    }
    return fresh();
}
let city = loadCity();
let selected = -1, inspect = -1, hover = -1;
let speed = 1, paused = false, auto = false;
let lastKills = 0;
let message = "", expiry = 0;
const perk = (index) => !!(city.perks & (1 << index));
const maxHp = () => (perk(5) ? 24 : 16);
const current = () => city.hand[selected] || 0;
const jobs = () => sim.income(3 /* Income.Jobs */, city.pop);
const free = () => city.pop - jobs();
const beds = () => sim.income(2 /* Income.Beds */, city.pop) + city.camp;
const netFood = () => sim.income(1 /* Income.Food */, city.pop) + (city.harvest ? 3 : 0);
const profit = () => sim.income(0 /* Income.Gold */, city.pop) + city.fair + (perk(3) ? 5 : 0);
const radius = (kind) => sim.radius(kind) + (kind >= 1 && kind <= 4 && perk(0) ? 0.5 : 0);
function sync() {
    changeRoute(city.route);
    city.lots.forEach((b, i) => sim.set_lot(i, b.kind, b.level));
    sim.prepare(city.day, city.perks, city.route);
}
function save() {
    try {
        localStorage.setItem(saveKey, JSON.stringify(city));
    }
    catch {
        el("saved").textContent = "Session only";
    }
}
function notify(text) {
    message = text;
    expiry = performance.now() + 2400;
    el("notice").textContent = text;
}
function logEvent(text) {
    city.log.unshift(text);
    city.log.length = Math.min(3, city.log.length);
}
function random() {
    city.seed = (Math.imul(1664525, city.seed) + 1013904223) >>> 0;
    return city.seed / 4294967296;
}
function draw(pool, n) {
    const bag = [...pool], result = [];
    while (result.length < n && bag.length)
        result.push(bag.splice(Math.floor(random() * bag.length), 1)[0]);
    return result;
}
function redraw() {
    if (city.stage !== "build")
        return;
    if (city.gold < 3)
        return notify("You need 3 gold to redraw.");
    city.gold -= 3;
    city.hand = draw(city.deck, 6);
    selected = inspect = -1;
    refresh();
}
function reason(i, k) {
    const b = city.lots[i];
    if (!b || road.includes(i))
        return "Keep the road clear.";
    if (b.kind && b.kind !== k)
        return "Stack a matching card to upgrade.";
    if (b.level >= 3)
        return "Already at maximum level.";
    if (!b.kind && free() < sim.jobs(k))
        return "No free workers. Grow or reclaim a building.";
    if (city.gold < plans[k].cost)
        return "Not enough gold.";
    return "";
}
function place(i) {
    const k = current();
    if (!k) {
        inspect = i;
        refresh();
        return;
    }
    const error = reason(i, k);
    if (error) {
        notify(error);
        return;
    }
    const lot = city.lots[i];
    lot.kind = k;
    lot.level++;
    sim.set_lot(i, k, lot.level);
    city.gold -= plans[k].cost;
    city.hand[selected] = 0;
    selected = -1;
    inspect = i;
    tone(392);
    tone(587, 0.22, 0.04, "sine", 0.07);
    burst(px(i), py(i), "#ffdc80");
    refresh();
}
function reclaim() {
    const b = city.lots[inspect];
    if (!b?.kind || city.stage !== "build")
        return;
    city.gold += Math.floor((plans[b.kind].cost * b.level) / 2);
    city.lots[inspect] = { kind: 0, level: 0 };
    sim.set_lot(inspect, 0, 0);
    inspect = -1;
    refresh();
}
function launch() {
    if (city.stage !== "build")
        return;
    selected = inspect = -1;
    city.stage = "night";
    lastKills = 0;
    paused = false;
    sim.prepare(city.day, city.perks, city.route);
    tone(196, 0.7);
    refresh();
}
function settle() {
    const harm = sim.state(2 /* BattleStat.Damage */);
    city.hp -= harm;
    city.kills += sim.state(1 /* BattleStat.Kills */);
    logEvent("Night " +
        city.day +
        " · " +
        sim.state(1 /* BattleStat.Kills */) +
        " repelled · " +
        (harm ? harm + " hearts lost" : "flawless"));
    if (city.hp <= 0) {
        city.hp = 0;
        city.stage = "lost";
        tone(98, 0.9);
        refresh();
        return;
    }
    city.gold += profit();
    city.hp = Math.min(maxHp(), city.hp + sim.income(4 /* Income.Repair */, city.pop));
    city.food += netFood();
    if (city.food < 0) {
        city.food = 0;
        city.hp = Math.max(0, city.hp - 2);
        logEvent("Famine cost the keep 2 hearts.");
    }
    else {
        const arrivals = Math.max(0, Math.min(beds() - city.pop, Math.floor(city.food / 3), perk(4) ? 2 : 1));
        city.pop += arrivals;
        city.food -= arrivals * 3;
    }
    if (!city.hp)
        city.stage = "lost";
    else if (city.day === 12)
        city.stage = "won";
    else if ([2, 5, 8, 11].includes(city.day))
        city.stage = "council";
    else
        draft();
    tone(523);
    tone(784, 0.4, 0.05, "sine", 0.1);
    refresh();
}
function draft() {
    city.stage = "draft";
    const relics = boons.map((_, i) => i).filter((i) => !perk(i));
    city.boon = city.day % 3 === 0 && relics.length > 0;
    if (city.boon) {
        city.offers = draw(relics, 3);
        return;
    }
    const [tower] = draw([1, 2, 3, 4], 1);
    const [civil] = draw([5, 6, 7, 9, 11, 12], 1);
    const [special] = draw([8, 10, 3, 4].filter((k) => k !== tower), 1);
    city.offers = [tower, civil, special];
}
function accept(index) {
    if (city.stage !== "draft")
        return;
    const choice = city.offers[index];
    if (choice === undefined)
        return;
    let guaranteed = 0;
    if (city.boon) {
        city.perks |= 1 << choice;
        if (choice === 5)
            city.hp = maxHp();
    }
    else {
        city.deck.push(choice);
        guaranteed = choice;
    }
    dawn(guaranteed);
}
function dawn(guaranteed = 0) {
    city.day++;
    city.hand = guaranteed ? [guaranteed, ...draw(city.deck.slice(0, -1), 5)] : draw(city.deck, 6);
    city.stage = "build";
    city.offers = [];
    paused = false;
    sim.prepare(city.day, city.perks, city.route);
    refresh();
}
