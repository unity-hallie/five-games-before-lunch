"use strict";
const signed = (n) => (n >= 0 ? "+" + n : String(n));
function resources() {
    const harm = city.stage === "night" ? sim.state(2 /* BattleStat.Damage */) : 0;
    const stats = [
        [Math.max(0, city.hp - harm) + "/" + maxHp(), "Keep", sim.income(4 /* Income.Repair */, city.pop)],
        [city.gold, "Gold", profit()],
        [city.food, "Grain", netFood()],
        [city.pop + "/" + beds(), "People", null],
    ];
    const holder = el("resources");
    holder.replaceChildren();
    stats.forEach(([amount, label, delta], i) => {
        const stat = document.createElement("div");
        stat.className = "stat";
        const text = delta === null
            ? free() + " free"
            : label +
                (delta ? " <em class='" + (delta < 0 ? "danger" : "") + "'>" + signed(delta) + "</em>" : "");
        stat.innerHTML = "<b>" + amount + "</b><span>" + text + "</span>";
        stat.prepend(icon(() => token(i)));
        holder.append(stat);
    });
}
function selectCard(i) {
    if (city.stage !== "build" || !city.hand[i])
        return;
    selected = selected === i ? -1 : i;
    inspect = -1;
    refresh();
}
function hand() {
    const holder = el("hand");
    holder.replaceChildren();
    city.hand.forEach((k, i) => {
        const b = document.createElement("button");
        b.className = "card" + (selected === i ? " active" : "");
        b.disabled = !k || city.stage !== "build";
        if (k) {
            const p = plans[k];
            b.title = p.text;
            b.innerHTML = `<i>${i + 1}</i><b>${p.name}</b><span>${p.cost}g · ${sim.jobs(k)} crew</span>`;
            b.prepend(icon(() => building(k)));
            b.onclick = () => selectCard(i);
        }
        else {
            b.classList.add("used");
            b.textContent = "Played";
        }
        holder.append(b);
    });
    el("tip").textContent =
        city.stage === "night"
            ? "Click the road to cast Sunburst when ready."
            : current()
                ? "Click grass to build or a matching building to upgrade."
                : "Choose a card, then a meadow tile. Match to upgrade.";
}
function season() {
    const [title, description] = waves[waveType(city.day)];
    const marks = Array.from({ length: 12 }, (_, i) => "<i class='" + (i + 1 < city.day ? "done" : i + 1 === city.day ? "now" : "") + "'></i>").join("");
    el("season").innerHTML =
        `<small><span>${city.stage === "night" ? "Night" : "Day"} ${city.day}${city.day <= 12 ? " / 12" : " · Endless"}</span><span>${sim.state(0 /* BattleStat.Count */)} shades</span></small>
 <h2>${title}</h2><p>${description}</p><div id="marks">${marks}</div>`;
}
function detail() {
    const panel = el("intel");
    if (city.stage === "night") {
        const cd = Math.ceil(sim.state(4 /* BattleStat.Recharge */) / 30);
        panel.innerHTML = `<small>Sunburst · ${cd ? cd + "s" : "Ready"}</small><h2>${paused ? "Paused" : sim.state(1 /* BattleStat.Kills */) + " repelled"}</h2>
  <p>Click to scorch a circle for ${(12 + 4 * city.day) * (perk(2) ? 2 : 1)} damage. Recharges in ${perk(6) ? 4 : 6} seconds.</p>`;
        return;
    }
    const i = current() ? hover : inspect;
    const lot = city.lots[i];
    const k = current() || lot?.kind;
    if (!k) {
        panel.innerHTML =
            inspect === keep
                ? "<small>The keep</small><h2>Emberhold</h2><p>Every shade that reaches the keep costs hearts. Survive twelve nights to unlock endless play.</p>"
                : `<small>Town council</small><h2>${city.day === 1 ? "Guard the bends" : "Plan for dusk"}</h2>
    <p>${city.day === 1 ? "Start with both Sun towers near the central bends. Place a forge between them for extra damage." : "At dawn, 3 spare grain and a bed attract a resident. Adjacent buildings link even diagonally."}</p>`;
        return;
    }
    const p = plans[k];
    const placing = !!current();
    const error = placing && lot ? reason(i, k) : "";
    let preview = "";
    if (lot && !error) {
        // Ask Rust to evaluate the proposed lot, then restore the live board.
        if (placing)
            sim.set_lot(i, k, lot.level + 1);
        const amount = sim.yield_at(i, city.pop) + (perk(7) && radius(k) ? 3 : 0);
        if (placing)
            sim.set_lot(i, lot.kind, lot.level);
        preview = amount + " " + p.unit + (radius(k) ? " · " + radius(k).toFixed(1) + " range" : "");
    }
    const label = placing
        ? (lot?.kind === k ? "Upgrade" : "Build") + " · " + p.cost + "g"
        : "Level " + lot.level + " / 3";
    panel.innerHTML = `<small>${label}</small><h2>${p.name}</h2><p>${p.text}</p><strong>${error || preview || "Hover a tile for output"}</strong>`;
    if (!placing && lot) {
        const button = document.createElement("button");
        button.textContent = "Reclaim · +" + Math.floor((p.cost * lot.level) / 2) + "g";
        button.onclick = reclaim;
        panel.append(document.createElement("br"), button);
    }
}
function timing() {
    el("speed").textContent = speed + "×";
    el("auto").textContent = auto ? "Steward on" : "Steward off";
    el("auto").classList.toggle("active", auto);
    el("pause").textContent = paused ? "▶" : "Ⅱ";
    const night = city.stage === "night";
    el("pause").disabled = !night;
    el("redraw").disabled = night;
    el("go").textContent = night
        ? paused
            ? "Resume"
            : "Pause battle"
        : "Start night " + city.day + "   ▶";
}
function refresh() {
    el("saved").textContent = valleys[city.route] + " · Local autosave";
    supplyLabel();
    resources();
    season();
    detail();
    hand();
    timing();
    el("journal").innerHTML =
        "<small>Chronicle</small>" + city.log.map((text) => "<div>" + text + "</div>").join("");
    save();
    if (city.stage === "council")
        council();
    if (city.stage === "draft")
        offerScreen();
    if (city.stage === "won" || city.stage === "lost")
        ending();
}
function lockTown(locked) {
    document
        .querySelectorAll("header,#middle,#tray,footer")
        .forEach((node) => (node.inert = locked));
}
let dismissible = false;
function closeModal() {
    el("modal").hidden = true;
    lockTown(false);
    dismissible = false;
}
function modal(kicker, title, copy, actions, canClose = false) {
    dismissible = canClose;
    el("modal").hidden = false;
    lockTown(true);
    el("kicker").textContent = kicker;
    el("heading").textContent = title;
    el("copy").innerHTML = copy;
    el("actions").replaceChildren();
    actions.forEach(([text, action, k], i) => {
        const b = document.createElement("button");
        b.className = k !== undefined ? "offer" : i === 0 ? "gold" : "";
        b.innerHTML = text;
        if (k)
            b.prepend(icon(() => building(k)));
        b.onclick = () => {
            closeModal();
            action();
        };
        el("actions").append(b);
    });
    el("actions").querySelector("button")?.focus();
}
function offerScreen() {
    const actions = city.offers.map((k, i) => {
        const [name, desc] = city.boon
            ? boons[k]
            : [plans[k].name + " · " + plans[k].cost + "g", plans[k].text];
        return [name + "<p>" + desc + "</p>", () => accept(i), city.boon ? 0 : k];
    });
    modal(city.log[0], city.boon ? "Choose a charter" : "Draft a blueprint", city.boon
        ? "A permanent law for this settlement."
        : "Add one card to your deck and draw it tomorrow. Building still costs gold.", actions);
}
function ending() {
    auto = false;
    const won = city.stage === "won";
    const actions = [["New settlement", valleysMenu]];
    if (won)
        actions.unshift(["Continue endless", () => dawn()]);
    modal(valleys[city.route] + " · Night " + city.day, won ? "The valley holds" : "The keep has fallen", `${city.kills} shades repelled · ${city.pop} residents · ${city.lots.filter((b) => b.kind).length} buildings`, actions);
}
function guide() {
    modal("Field guide", "Keep the fire alive", `
 <p><b>Survive 12 nights.</b> Shades walk from the purple rift to the keep. Place towers near bends to get more shots. Click during battle to cast Sunburst.</p>
 <p><b>Build a town.</b> One worker can staff a Sun tower. Match a card to its building to level it up without extra crew. Links include all eight neighboring tiles. Reclaim returns half the cost.</p>
 <p><b>Grow.</b> Each dawn the keep provides 3 grain. Every two residents eat 1, rounded up. A spare bed and 3 grain bring a new resident. Famine costs 2 hearts.</p>
 <p><b>Draft.</b> Each dawn replaces your hand. Choose a new card for your deck or a permanent charter. Redraw costs 3 gold. Use Steward to automate play while this tab runs.</p>`, [["Got it", () => { }]], true);
}
function deckList() {
    const list = plans
        .map((p, i) => {
        const n = city.deck.filter((k) => k === i).length;
        return n ? "<span>" + n + " × " + p.name + "</span>" : "";
    })
        .join("");
    modal("Settlement records", "Deck · " + city.deck.length, `<div class="list">${list}</div>` +
        (city.camp ? "<p>Caravan camp · +2 beds</p>" : "") +
        (city.harvest ? "<p>Harvest · +3 grain per dawn</p>" : "") +
        (city.fair ? "<p>Fair · +" + city.fair + " gold per dawn</p>" : "") +
        (perk(6) ? "<p>Rift map · 4 second Sunburst</p>" : "") +
        (perk(7) ? "<p>Smiths · +3 tower damage</p>" : "") +
        boons
            .map(([name, desc], i) => (perk(i) ? "<p><b>" + name + "</b> · " + desc + "</p>" : ""))
            .join(""), [["Back", () => { }]], true);
}
