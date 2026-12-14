"use strict";
// Each leg pushes the sky closer to night. Crossfade the horizon at checkpoints.
const skies = [
    ["#502d81", "#b54884", "#ff7660", "#ffb14e", "#ffe59a"],
    ["#39206e", "#993780", "#fa516d", "#ff944d", "#ffdc8e"],
    ["#282067", "#6c3492", "#cb458b", "#fc7965", "#ffca82"],
    ["#19184b", "#402678", "#8c3a8d", "#e95b81", "#ffab7b"],
    ["#101439", "#242060", "#51358c", "#9e519d", "#ff8e79"],
];
function sky(camera, time, title) {
    const progress = (4 * run.x) / finish;
    const index = Math.floor(progress);
    gradient(0, 395, skies[Math.min(4, index)]);
    if (index < 4) {
        ctx.globalAlpha = progress - index;
        gradient(0, 395, skies[index + 1]);
        ctx.globalAlpha = 1;
    }
    const sunX = 713 - 10 * progress;
    const sunY = 188 + 23 * progress;
    const glow = ctx.createRadialGradient(sunX, sunY, 78, sunX, sunY, 300);
    glow.addColorStop(0, "#ffcd5788");
    glow.addColorStop(1, "#ff774400");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, 395);
    for (let i = 1; i < 105; i++) {
        const x = noise(i) * W, y = noise(i + 349) * 181;
        const size = 1.35 + Math.sin(time * 2 + i);
        rect(x, y, size, size, "#ffefc6af");
        if (i % 11 === 0) {
            rect(x - 3, y, 8, 1, "#ffeac4");
            rect(x, y - 3, 1, 8, "#ffeac4");
        }
    }
    // Scan lines cut progressively wider gaps into the lower solar disk.
    for (let dy = -107; dy <= 107; dy++) {
        if (dy > 16 && dy % 14 < Math.floor(dy / 16))
            continue;
        const radius = Math.sqrt(107 ** 2 - dy ** 2);
        rect(sunX - radius, sunY + dy, 2 * radius, 1, dy < 15 ? "#fff8bf" : "#ffdf86");
    }
    for (let i = 0; i < 24; i++) {
        const x = ((((noise(i) * 1320 - camera * 0.036 - time * 3) % 1320) + 1320) % 1320) - 220;
        const y = 58 + noise(i + 100) * 222;
        const width = 38 + noise(i + 30) * 150;
        rect(x, y, width, 2, "#ffb48b88");
        rect(x + width * 0.3, y - 4, width * 0.6, 4, "#ffae8977");
        rect(x + width * 0.52, y - 7, width * 0.24, 3, "#ffae8966");
        rect(x - 30, y + 6, width * 0.45, 1, "#ffcf9988");
    }
    for (let i = 0; i < 7; i++) {
        const x = 600 + noise(i) * 196 + 17 * Math.sin(time * 0.37 + i);
        const y = 158 + noise(i + 5) * 66;
        const wing = 4 * Math.sin(4 * time + i * 2);
        shape("#692f5b", x - 8, y - wing, x - 2, y - 2, x, y, x + 3, y - 3, x + 8, y - wing, x, y + 3);
    }
    mesas(camera * 0.09, 270, "#bf5366", "#ed795e", 1);
    mesas(camera * 0.18, 317, "#833965", "#ad4566", 2);
    mesas(camera * 0.32, 366, "#492952", "#703160", 3);
    if (title)
        rect(0, 0, W, H, "#4200470a");
}
function mesas(offset, base, shade, light, layer) {
    rect(0, base, W, H - base, shade);
    const start = Math.floor(offset / 210) - 1;
    for (let i = start; i < start + 7; i++) {
        const seed = i + layer * 44;
        const x = i * 210 - offset;
        const y = base - 18 - noise(seed) * 90;
        const width = 18 + noise(seed + 4) * 60;
        shape(shade, x - 69, base + 2, x - 28, base - 20, x - 7, base - 27, x, y + 12, x + 6, y + 12, x + 7, y, x + width, y, x + width + 6, y + 38, x + width + 19, base - 28, x + width + 99, base + 2);
        shape(light, x + width - 15, y, x + width, y, x + width + 6, y + 38, x + width + 19, base - 28, x + width + 59, base - 10, x + width - 6, base - 26);
        rect(x + width - 21, y + 6, 3, 19, light);
        rect(x + 9, y - 3, width * 0.7, 4, shade);
        if (noise(seed + 26) > 0.43) {
            rect(x - 30, y + 16, 13, base - y - 14, shade);
            rect(x - 19, y + 16, 4, base - y - 14, light);
        }
    }
}
// Hand-lettered 5×7 glyphs, with a one-pixel forward lean per row.
const letters = {
    S: [31, 16, 16, 31, 1, 1, 31],
    U: [17, 17, 17, 17, 17, 17, 31],
    N: [17, 25, 25, 21, 19, 19, 17],
    D: [30, 17, 17, 17, 17, 17, 30],
    R: [30, 17, 17, 30, 20, 18, 17],
    I: [7, 2, 2, 2, 2, 2, 7],
    F: [31, 16, 16, 30, 16, 16, 16],
    T: [31, 4, 4, 4, 4, 4, 4],
};
function wordmark() {
    ctx.save();
    ctx.translate(67, 78);
    ctx.transform(1, 0, -0.22, 1, 16, 0);
    for (const depth of [12, 7, 0]) {
        let x = 0;
        for (const char of "SUNDRIFT") {
            const width = char === "I" ? 3 : 5;
            letters[char].forEach((row, y) => {
                for (let i = 0; i < width; i++) {
                    if (row & (1 << (width - i - 1))) {
                        const color = depth === 12 ? "#481d49" : depth === 7 ? "#ec5032" : y > 4 ? "#ffe298" : "#fff9d2";
                        rect(x + i * 11, y * 12 + depth, 12, 13, color);
                    }
                }
            });
            x += width * 11 + 10;
        }
    }
    ctx.restore();
}
