"use strict";
const bytes = Uint8Array.from(atob(binary), (c) => c.charCodeAt(0));
const engine = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
const stat = engine.stat_value;
const ground = engine.ground;
const finish = stat(15);
const spacing = stat(16);
var Phase;
(function (Phase) {
    Phase[Phase["Riding"] = 0] = "Riding";
    Phase[Phase["Upgrade"] = 1] = "Upgrade";
    Phase[Phase["Lost"] = 2] = "Lost";
    Phase[Phase["Won"] = 3] = "Won";
})(Phase || (Phase = {}));
function snapshot() {
    return {
        x: stat(0),
        y: stat(1),
        vx: stat(2),
        vy: stat(3),
        onSand: !!stat(4),
        phase: stat(5),
        sector: stat(6),
        storm: stat(7),
        score: stat(8),
        gems: stat(9),
        chain: stat(10),
        bestChain: stat(11),
        charges: stat(12),
        capacity: stat(13),
        events: stat(14),
        magnet: stat(17),
    };
}
let run = snapshot();
const element = (id) => document.getElementById(id);
const canvas = element("scene");
const ctx = canvas.getContext("2d", { alpha: false });
const W = 960, H = 540;
const tau = Math.PI * 2;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
function noise(i) {
    const seed = Math.sin(i * 74.39 + 13) * 14231.763;
    return seed - Math.floor(seed);
}
function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
}
function shape(color, ...points) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 2)
        ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath();
    ctx.fill();
}
function disc(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.fill();
}
function gradient(top, bottom, colors) {
    const fill = ctx.createLinearGradient(0, top, 0, bottom);
    colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
    ctx.fillStyle = fill;
    ctx.fillRect(0, top, W, bottom - top);
}
