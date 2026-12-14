"use strict";
const groundLayer = document.createElement("canvas");
const palettes = [
    ["#709549", "#779e4c", "#70964a", "#789c49", "#6e9749"],
    ["#618d54", "#709859", "#699756", "#699455", "#608e51"],
    ["#89a5b6", "#92b0bc", "#90adbf", "#85a6b8", "#88a9c1"],
];
function paintGround() {
    const terrainColors = palettes[city.route];
    const main = ctx;
    groundLayer.width = canvas.width;
    groundLayer.height = canvas.height;
    ctx = groundLayer.getContext("2d");
    rect(0, 0, 432, 304, "#31583e");
    for (let j = 0; j < 3000; j++) {
        rect(noise(j) * 432, noise(-j) * 304, 7, 5, noise(j + 53) > 0.5 ? "#42653e" : "#27493b");
    }
    for (let i = 0; i < 96; i++) {
        const x = px(i) - 16, y = py(i) - 16;
        rect(x, y, 32, 32, terrainColors[Math.floor(noise(i) * 5)]);
        rect(x, y, 32, 1, "#415f3536");
        rect(x, y, 1, 32, "#415f3536");
        for (let j = 0; j < 25; j++) {
            const a = i * 63 + j;
            const u = x + 1 + noise(a) * 28, v = y + 1 + noise(-a) * 28;
            rect(u, v, (j % 3) + 1, 1, city.route === 2 ? (j % 2 ? "#c0dde3" : "#6a889f") : j % 2 ? "#b2bb5e" : "#598543");
            if (j === 0 && i % 3 === 1) {
                rect(u, v - 1, 2, 2, "#ffdb72");
                rect(u - 3, v + 2, 1, 1, "#fff4ba");
            }
        }
        for (const dx of [1, 30])
            for (const dy of [1, 30])
                rect(x + dx, y + dy, 1, 1, "#ced97990");
    }
    // Paint road in passes to join segments without seams at corners.
    const path = [road[0] - 1, ...road];
    for (const [width, color] of [
        [26, "#526d3c"],
        [23, "#986436"],
        [21, "#cb914f"],
        [17, "#e7b568"],
    ]) {
        for (let i = 1; i < path.length; i++) {
            const a = path[i - 1], b = path[i];
            const x = i === 1 ? 5 : px(a), y = i === 1 ? py(b) : py(a);
            rect(Math.min(x, px(b)) - Math.floor(width / 2), Math.min(y, py(b)) - Math.floor(width / 2), Math.abs(x - px(b)) + width, Math.abs(y - py(b)) + width, color);
        }
    }
    for (const i of road) {
        const x = px(i), y = py(i);
        for (let j = 0; j < 28; j++) {
            const a = 73 * i + j;
            rect(x + noise(a) * 18 - 10, y + noise(-a) * 18 - 10, (j % 3) + 1, (j % 2) + 1, j % 3 ? "#d39b56" : "#f9c981");
        }
    }
    for (let y = 0; y < 340; y += 10) {
        for (let x = -5; x < 450; x += 10) {
            if (x > 14 && x < 416 && y > 28 && y < 298)
                continue;
            if (x < 20 && Math.abs(y - py(road[0])) < 18)
                continue;
            tree(x + noise(x + y) * 6, y + noise(x - y) * 6, 0.8 + noise(x * 42 - y) * 0.65);
        }
    }
    local(17, py(road[0]), () => {
        for (let j = -15; j <= 15; j++) {
            const w = 10 - Math.floor((j * j) / 25);
            rect(-w, j, 2 * w + 1, 1, ink);
            if (w > 2)
                rect(2 - w, j, 2 * w - 3, 1, "#834c96");
            if (w > 4)
                rect(4 - w, j, 2 * w - 7, 1, "#381c49");
        }
        rect(-4, -3, 3, 3, "#ff675c");
        rect(2, -3, 3, 3, "#ff675c");
    });
    local(px(keep) - 2, py(keep), castle);
    ctx = main;
}
function highlight(i, color) {
    rect(px(i) - 15, py(i) - 15, 30, 30, color + "52");
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.strokeRect(px(i) - 14.5, py(i) - 14.5, 29, 29);
}
function circle(x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.fillStyle = color + "21";
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.8;
    ctx.stroke();
}
function hints() {
    const k = current();
    const i = hover >= 0 ? hover : inspect;
    if (k) {
        for (let j = 0; j < 96; j++) {
            if (city.lots[j].kind === k && city.lots[j].level < 3)
                highlight(j, "#ffdc7d");
        }
    }
    if (i < 0)
        return;
    if (city.stage === "night") {
        if (!sim.state(4 /* BattleStat.Recharge */))
            circle(px(i), py(i), 1.8 * cell, "#ffe27a");
        return;
    }
    if (road.includes(i))
        return;
    const kind = k || city.lots[i].kind;
    const error = k ? reason(i, k) : "";
    if (!error && kind) {
        if (radius(kind))
            circle(px(i), py(i), radius(kind) * cell, plans[kind].color);
        for (let j = 0; j < 96; j++) {
            if (j !== i && distance(i, j) < 1.5 && city.lots[j].kind)
                highlight(j, "#a5efbe");
        }
    }
    highlight(i, error ? "#ff7f6e" : "#fff6b6");
    if (k && !error && !city.lots[i].kind) {
        ctx.globalAlpha = 0.72;
        local(px(i), py(i), () => building(k));
        ctx.globalAlpha = 1;
    }
}
function arrows(t) {
    for (let j = 0; j < road.length - 1; j += 3) {
        const i = road[j], next = road[j + 1];
        const dx = (px(next) - px(i)) / cell, dy = (py(next) - py(i)) / cell;
        const offset = 5 + ((t * 12) % 14);
        const x = px(i) + offset * dx, y = py(i) + offset * dy;
        for (const s of [-1, 1])
            line(x - 3 * dx + 3 * s * dy, y - 3 * dy + 3 * s * dx, x, y, "#fff2b5", 2);
    }
}
