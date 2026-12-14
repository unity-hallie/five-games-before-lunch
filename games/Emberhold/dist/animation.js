"use strict";
let particles = [];
function burst(x, y, color) {
    for (let i = 0; i < 14; i++) {
        particles.push({ x, y, vx: (Math.random() - 0.5) * 54, vy: -Math.random() * 48, life: 0.48, color });
    }
}
function drawShades(t) {
    for (let i = 0; i < sim.state(0 /* BattleStat.Count */); i++) {
        const hp = sim.enemy(i, 0 /* ShadeStat.Health */);
        if (hp <= 0)
            continue;
        const x = 40 + cell * sim.enemy(i, 1 /* ShadeStat.X */), y = 40 + cell * sim.enemy(i, 2 /* ShadeStat.Y */);
        const kind = sim.enemy(i, 3 /* ShadeStat.Kind */);
        const body = sim.enemy(i, 6 /* ShadeStat.Flash */)
            ? "#fff9ca"
            : sim.enemy(i, 5 /* ShadeStat.Slow */)
                ? "#6cb5e6"
                : ["#643e82", "#aa4066", "#404b79", "#802c45"][kind];
        local(x, y, () => {
            if (kind === 3)
                ctx.scale(1.6, 1.6);
            shadow(0, 5, 7);
            ctx.translate(0, Math.round(Math.sin(t * 10 + i) * 1.5));
            disk(0, -1, 7, ink);
            disk(0, -2, 6, body);
            rect(-5, -3, 11, 5, ink);
            rect(-4, -2, 3, 2, "#ff8461");
            rect(2, -2, 3, 2, "#ff8461");
            rect(-6, 4, 3, 3, ink);
            rect(4, 4, 3, 3, ink);
            if (kind === 2)
                rect(-7, -6, 15, 3, "#afa7bc");
            if (kind === 3)
                for (let j = -1; j <= 1; j++)
                    rect(j * 5 - 1, -10, 3, 5, sun);
            if (kind === 1)
                for (const s of [-1, 1])
                    line(4 * s, 0, 10 * s, -6, body, 2);
            rect(-8, -14, 17, 3, ink);
            rect(-7, -13, Math.ceil((15 * hp) / sim.enemy(i, 4 /* ShadeStat.MaxHealth */)), 1, "#ff755e");
        });
    }
}
function battleArt(t) {
    rect(0, 0, 432, 304, "#1d174857");
    drawShades(t);
    for (let i = 0; i < 96; i++) {
        const life = sim.ray(i, 0 /* RayStat.Life */);
        if (!life)
            continue;
        const x = 40 + cell * sim.ray(i, 1 /* RayStat.X */), y = 40 + cell * sim.ray(i, 2 /* RayStat.Y */);
        const k = city.lots[i].kind;
        ctx.globalAlpha = life / 6;
        line(px(i), py(i) - 9, x, y, plans[k].color, 2);
        line(px(i), py(i) - 9, x, y, "#fffce0");
        if (k === Kind.Kiln)
            circle(x, y, (7 - life) * 6, "#ffa664");
        ctx.globalAlpha = 1;
    }
    const age = (perk(6) ? 120 : 180) - sim.state(4 /* BattleStat.Recharge */);
    if (age < 14)
        circle(40 + cell * sim.state(5 /* BattleStat.CastX */), 40 + cell * sim.state(6 /* BattleStat.CastY */), age * 4.3, "#fff298");
}
function villagers(t) {
    const sites = city.lots.flatMap((lot, i) => (lot.kind ? [i] : []));
    if (!sites.length)
        return;
    for (let i = 0; i < Math.min(14, city.pop); i++) {
        const a = sites[i % sites.length], b = sites[(i + 1) % sites.length];
        const f = (1 + Math.sin(t * 0.42 + i * 17)) * 0.5;
        const x = px(a) * (1 - f) + px(b) * f + 10 * Math.cos(i + t);
        const y = py(a) * (1 - f) + py(b) * f + 11 + Math.sin(10 * t + i);
        rect(x - 1, y, 4, 5, ink);
        rect(x, y + 1, 2, 3, i % 2 ? "#ec7345" : "#6cddf3");
        rect(x - 1, y - 3, 4, 3, "#ffd39b");
        rect(x - 1, y - 3, 4, 1, "#653744");
    }
}
function drawScene(t, dt) {
    ctx.drawImage(groundLayer, 0, 0);
    if (city.stage === "build")
        arrows(t);
    city.lots.forEach((lot, i) => {
        if (!lot.kind)
            return;
        local(px(i), py(i), () => {
            building(lot.kind, t);
            if (lot.level > 1) {
                rect(6, 5, 10, 10, ink);
                for (let j = 0; j < lot.level; j++)
                    rect(8 + j * 2, 7, 1, 6, sun);
            }
        });
    });
    if (city.stage === "night")
        battleArt(t);
    else
        villagers(t);
    hints();
    for (const p of particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 70 * dt;
        p.life -= dt;
        rect(p.x, p.y, 2, 2, p.color);
    }
    particles = particles.filter((p) => p.life > 0);
}
