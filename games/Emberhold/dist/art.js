"use strict";
// All sprites use a 32px local grid centered at (0,0).
const canvas = el("map");
let ctx = canvas.getContext("2d");
const ink = "#242330", wall = "#d4ae7d", shade = "#86665a", sun = "#ffe591";
const tau = Math.PI * 2;
function noise(i) {
    const seed = Math.sin(i * 74.39 + 13) * 14231.763;
    return seed - Math.floor(seed);
}
function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
}
function disk(x, y, r, color) {
    for (let j = -r; j <= r; j++) {
        const dx = Math.round(Math.sqrt(r * r - j * j));
        rect(x - dx, y + j, dx * 2 + 1, 1, color);
    }
}
function line(x, y, a, b, color, width = 1) {
    const n = Math.ceil(Math.max(Math.abs(a - x), Math.abs(b - y), 1));
    for (let i = 0; i <= n; i++)
        rect(x + ((a - x) * i) / n, y + ((b - y) * i) / n, width, width, color);
}
function local(x, y, draw) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    draw();
    ctx.restore();
}
function shadow(x, y, w) {
    rect(x - w, y, w * 2, 3, "#14222a77");
    rect(x - w + 3, y + 3, w * 2 - 6, 1, "#14222a66");
}
function gem(x, y, c) {
    for (let j = -5; j <= 5; j++) {
        const w = 4 - Math.floor(Math.abs(j) * 0.82);
        rect(x - w, y + j, 2 * w + 1, 1, ink);
        if (w > 0)
            rect(x - w + 1, y + j, 2 * w - 1, 1, c);
    }
    rect(x - 1, y - 2, 2, 3, "#fff8dd");
}
function tree(x, y, scale = 1, fruit = false) {
    local(x, y, () => {
        ctx.scale(scale, scale);
        shadow(0, 0, 9);
        rect(-2, -7, 5, 9, ink);
        rect(-1, -6, 2, 7, "#88543a");
        for (let l = 0; l < 3; l++) {
            const h = -4 - l * 5, w = 9 - l * 2;
            for (let i = 0; i < w; i++) {
                const a = w - i;
                rect(-a, h - i, 2 * a + 1, 1, "#17343a");
                if (i > 1)
                    rect(-a + 1, h - i, a + 2, 1, fruit ? "#76a437" : "#367056");
                if (i > 3)
                    rect(-a, h - i, a, 1, fruit ? "#bdd154" : "#62a461");
            }
        }
        if (fruit)
            for (let i = 0; i < 5; i++)
                rect(-6 + 3 * i, -7 - (i % 3) * 3, 2, 2, "#ff733f");
    });
}
function house(x, y, w, h, roof, lit) {
    rect(x - w, y - h, 2 * w + 1, h + 1, ink);
    rect(x - w + 1, y - h + 1, 2 * w - 1, h - 1, wall);
    rect(x + 2, y - h + 1, w - 2, h - 1, shade);
    rect(x - w + 1, y - h, w * 2 - 1, 3, "#705553");
    rect(x - 2, y - 6, 5, 7, ink);
    rect(x - 1, y - 5, 2, 5, "#6f4532");
    for (const side of [-1, 1]) {
        rect(x + side * (w - 3) - 1, y - 7, 3, 4, ink);
        rect(x + side * (w - 3), y - 6, 1, 2, sun);
    }
    for (let i = 0; i <= w + 1; i++) {
        const a = w + 1 - i;
        rect(x - a, y - h - i, 2 * a + 1, 1, ink);
        if (i > 0 && a > 0) {
            rect(x - a + 1, y - h - i, 2 * a - 1, 1, roof);
            rect(x - a + 1, y - h - i, a, 1, lit);
        }
    }
}
function turret(x, y, h, color) {
    rect(x - 6, y - h, 13, h + 1, ink);
    rect(x - 5, y - h + 1, 10, h - 1, "#8a8190");
    rect(x - 5, y - h + 1, 6, h - 1, "#c2b6a0");
    rect(x - 5, y - h + 3, 10, 2, "#564f62");
    rect(x - 2, y - 8, 3, 5, ink);
    rect(x - 1, y - 7, 1, 3, color);
    rect(x - 8, y - h - 2, 17, 5, ink);
    rect(x - 7, y - h - 1, 15, 2, color);
    for (let i = -6; i < 7; i += 6)
        rect(x + i - 1, y - h - 4, 3, 3, ink);
}
function castle() {
    shadow(0, 10, 16);
    turret(0, 3, 13, sun);
    for (const x of [-10, 10])
        turret(x, 11, 13, "#ee9a57");
    rect(-6, 0, 13, 12, ink);
    rect(-5, 1, 11, 10, "#ccb99b");
    rect(-3, 4, 7, 8, ink);
    rect(-2, 6, 5, 6, "#8d4b37");
    rect(0, -20, 1, 12, ink);
    rect(1, -20, 9, 5, "#ef5136");
    rect(1, -20, 9, 1, sun);
}
function building(kind, t = 0) {
    const color = plans[kind].color;
    shadow(0, 9, 13);
    switch (kind) {
        case Kind.Beacon:
        case Kind.Frost:
        case Kind.Spire:
            turret(0, 10, 14, color);
            if (kind === Kind.Spire)
                for (const s of [-1, 1])
                    gem(8 * s, -4, color);
            if (kind === Kind.Frost) {
                rect(-4, -12, 9, 8, ink);
                rect(-3, -11, 7, 6, color);
                rect(-5, -6, 11, 2, "#effdff");
            }
            else
                gem(0, -10, color);
            break;
        case Kind.Kiln:
        case Kind.Forge:
            rect(2, -13, 7, 14, ink);
            rect(3, -12, 4, 11, shade);
            house(-1, 10, 10, 10, "#655264", "#938387");
            rect(-6, 1, 11, 9, ink);
            rect(-5, 4, 9, 5, "#ec502e");
            rect(-3, 5, 5, 4, sun);
            if (kind === Kind.Kiln)
                gem(-1, -6, "#ff652f");
            else {
                rect(5, 5, 10, 3, ink);
                rect(8, 7, 4, 4, ink);
            }
            break;
        case Kind.Farm:
            rect(-13, -10, 26, 21, "#654631");
            for (let i = -11; i <= 11; i += 4) {
                rect(i, -9, 3, 19, "#ae7037");
                for (let y = -10; y < 9; y += 4) {
                    rect(i, y, 2, 3, "#e99836");
                    rect(i, y, 2, 1, sun);
                }
            }
            for (const side of [-12, 11])
                rect(side, -12, 2, 24, "#f9cd7b");
            rect(-13, 6, 26, 2, "#ffe39a");
            break;
        case Kind.Garden:
            tree(-6, 8, 0.95, true);
            tree(5, 10, 1.18, true);
            break;
        case Kind.Market:
            rect(-10, -4, 21, 15, ink);
            rect(-9, 5, 19, 5, "#b07243");
            for (let i = 0; i < 5; i++) {
                rect(i * 5 - 12, -9, 5, 9, i % 2 ? "#fff0c1" : "#dc4b34");
                rect(i * 5 - 12, 0, 5, 2, i % 2 ? "#c49067" : "#922f40");
                rect(i * 4 - 9, 4, 3, 3, i % 2 ? "#9ecc4a" : "#f78942");
            }
            break;
        case Kind.Mill:
            house(1, 11, 7, 14, "#b45637", "#ef9153");
            for (let j = 0; j < 4; j++) {
                const a = t * 0.8 + (j * Math.PI) / 2 + 0.6;
                line(-1, -4, Math.cos(a) * 13 - 1, Math.sin(a) * 13 - 4, ink, 3);
                line(Math.cos(a) * 5 - 1, Math.sin(a) * 5 - 4, Math.cos(a) * 12 - 1, Math.sin(a) * 12 - 4, "#fff3cb", 3);
            }
            rect(-1, -4, 3, 3, sun);
            break;
        case Kind.Abbey:
            house(0, 11, 10, 11, "#555085", "#9579c2");
            gem(0, -10, color);
            break;
        case Kind.Bank:
            house(0, 11, 12, 11, "#38616a", "#579594");
            for (let i = -9; i <= 9; i += 6)
                rect(i, 1, 2, 9, sun);
            rect(-12, 9, 25, 2, "#ebc37d");
            break;
        case Kind.Home:
            rect(4, -11, 4, 13, ink);
            house(-2, 10, 10, 11, "#a94032", "#f17845");
    }
}
function icon(draw, target) {
    const c = target ?? document.createElement("canvas");
    c.width = c.height = 32;
    const old = ctx;
    ctx = c.getContext("2d");
    local(16, 16, draw);
    ctx = old;
    return c;
}
function token(i) {
    if (i === 0) {
        for (const side of [-1, 1])
            disk(5 * side, -4, 6, "#ff6353");
        for (let j = 0; j < 12; j++)
            rect(j - 11, j, 23 - 2 * j, 1, "#e54244");
        rect(-7, -8, 4, 3, "#ffb18c");
    }
    else if (i === 1) {
        disk(0, 1, 11, "#aa652e");
        disk(0, -1, 10, "#ffda65");
        disk(0, -1, 7, "#db8933");
        rect(-2, -6, 4, 10, "#ffe790");
    }
    else if (i === 2) {
        line(-7, 11, 7, -11, "#bf823d", 2);
        for (let j = 0; j < 5; j++) {
            rect(j * 3 - 8, 1 - j * 3, 4, 6, "#ffe074");
            rect(j * 3 - 4, 6 - j * 3, 6, 3, "#f2a63d");
        }
    }
    else {
        rect(-9, 2, 19, 9, "#5fadc0");
        rect(-6, -8, 13, 11, "#ffca87");
        rect(-8, -10, 17, 5, "#975036");
        rect(-4, -2, 2, 2, ink);
        rect(3, -2, 2, 2, ink);
    }
}
