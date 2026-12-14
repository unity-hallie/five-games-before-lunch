"use strict";
const ink = "#211638";
function sand(left) {
    for (let x = 0; x < W; x += 2) {
        const world = left + x;
        const y = ground(world);
        const slope = ground(world + 1) - y;
        const depth = 11 + 7 * Math.sin(world / 65);
        rect(x, y, 2, H + 120, ink);
        rect(x, y, 2, depth + 30, "#52204a");
        rect(x, y, 2, depth + 14, "#952653");
        rect(x, y, 2, depth + 5, slope > 0 ? "#ff6543" : "#db394c");
        rect(x, y, 2, 6, "#ffa33d");
        rect(x, y, 2, 2, "#fff092");
        if (noise(Math.floor(world / 2)) > 0.76)
            rect(x, y + depth + 48 + noise(world | 0) * 60, 4, 2, "#52204a");
    }
}
function cactus(x, y, h) {
    const width = h * 0.13;
    rect(x, y - h, width, h + 6, ink);
    rect(x - width * 1.6, y - h * 0.72, width * 0.75, h * 0.3, ink);
    rect(x - width * 1.6, y - h * 0.46, width * 2, width, ink);
    rect(x + width, y - h * 0.66, width * 1.5, width, ink);
    rect(x + width * 1.9, y - h * 0.86, width * 0.65, h * 0.27, ink);
}
function crystal(x, y, time) {
    const w = 7 + 2 * Math.sin(time * 4);
    disc(x, y, 16, "#52ffef31");
    shape("#ffffff", x, y - 13, x + w + 2, y, x, y + 13, x - w - 2, y);
    shape("#27ffec", x, y - 10, x + w, y, x, y + 10, x - w, y);
    shape("#009aaa", x, y + 10, x + w, y, x, y - 2, x - w, y);
    shape("#acffff", x, y - 10, x, y - 2, x - w, y);
}
function rider(x, y, angle, time, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(size, size);
    // Board, bent legs, coat and backpack
    shape("#50fff1", -26, -4, 19, -4, 27, -9, 22, -1, -18, 1);
    rect(-15, -5, 26, 2, ink);
    shape(ink, -15, -5, -6, -16, 5, -16, 11, -5, 5, -5, 0, -11, -8, -5);
    shape("#fff3c0", -12, -12, -5, -28, 5, -25, 8, -13, 1, -15);
    shape("#fc613c", -14, -13, -3, -28, -1, -16);
    rect(-10, -25, 6, 8, ink);
    rect(-7, -25, 3, 6, "#856098");
    // Scarf ribbons follow the board, with the largest flutter at the loose end.
    for (let i = 0; i < 52; i++) {
        const wave = Math.sin(i * 0.19 - time * 9) * i * 0.085;
        rect(-i, -29 + wave - i * 0.12, 2, 5, "#ff422a");
        rect(-i, -29 + wave - i * 0.12, 2, 1, "#ffb437");
        if (i < 39)
            rect(-i, -25 - wave, 2, 2, "#ff6430");
    }
    rect(-4, -38, 15, 12, ink);
    rect(-1, -42, 10, 4, "#fff6d6");
    rect(-4, -39, 17, 5, "#fff6d6");
    rect(-5, -36, 6, 9, "#ffcb78");
    rect(4, -34, 10, 4, ink);
    rect(7, -34, 6, 2, "#55fff1");
    rect(-4, -28, 15, 4, "#ff4e30");
    rect(4, -23, 6, 7, "#ffcf80");
    rect(8, -18, 5, 4, ink);
    ctx.restore();
}
function titleScene(t) {
    const left = -250;
    sky(left, t, true);
    wordmark();
    sand(left);
    cactus(75, ground(left + 75), 65);
    cactus(811, ground(left + 811), 54);
    cactus(846, ground(left + 846), 32);
    rider(240, ground(-10), 0.18, t, 1.65);
    for (let i = 0; i < 48; i++) {
        const age = (noise(i) + t * 0.8) % 1;
        rect(216 - age * 112, ground(-10) - 6 - Math.sin(age * 3) * noise(i + 8) * 21, 4, 2, "#ffc953");
    }
}
let sparks = [];
function spray(n, color) {
    for (let i = 0; i < n; i++) {
        sparks.push({
            x: run.x - 9,
            y: run.y - 4,
            vx: Math.random() * 200 - 180,
            vy: -Math.random() * 180,
            life: 0.2 + Math.random() * 0.31,
            color,
        });
    }
}
let lift = 0;
function course(t, dt) {
    const left = run.x - 230;
    lift += (Math.max(0, 140 - run.y) - lift) * Math.min(1, 7 * dt);
    sky(left, t, false);
    ctx.save();
    ctx.translate(0, Math.round(lift));
    sand(left);
    for (let i = Math.max(1, Math.floor(left / spacing)); i <= Math.floor((left + W + 15) / spacing); i++) {
        if (!engine.collected(i))
            crystal(i * spacing - left, engine.gem_height(i) + 3 * Math.sin(t * 4 + i), t);
    }
    const gate = (finish * run.sector) / 5 - left;
    if (gate < W) {
        const y = ground(gate);
        rect(gate, y - 142, 4, 143, "#fff4b0");
        shape("#ff463e", gate, y - 142, gate + 66, y - 124, gate, y - 109);
    }
    if (run.onSand && dt > 0)
        spray(2, "#ffb043");
    for (const p of sparks) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 380 * dt;
        p.life -= dt;
        rect(p.x - left, p.y, 5, 3, p.color);
    }
    sparks = sparks.filter((p) => p.life > 0);
    const angle = Math.atan2(run.vy, run.vx) * (run.onSand ? 1 : 0.58);
    rider(230, run.y, angle, t, 1.16);
    ctx.restore();
    const wall = run.storm - left;
    if (wall > -60) {
        for (let i = 0; i < 20; i++) {
            const edge = wall + 10 * Math.sin(i + t * 4);
            disc(edge - 38, i * 30, 48, "#cc4061");
            disc(edge - 52, i * 30, 53, "#531b50");
            rect(0, i * 30, Math.max(0, edge - 51), 31, "#531b50");
        }
    }
}
