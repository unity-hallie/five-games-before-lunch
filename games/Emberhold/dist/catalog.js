"use strict";
const bytes = Uint8Array.from(atob(binary), (c) => c.charCodeAt(0));
const sim = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
const el = (id) => document.getElementById(id);
const cols = 12, rows = 8, cell = 32, edge = 24;
const road = [];
let keep = 0;
const valleys = ["Ember Vale", "Mossbank", "Frostpass"];
function changeRoute(route) {
    road.length = 0;
    for (let i = 0; sim.road(route, i) < cols * rows; i++)
        road.push(sim.road(route, i));
    keep = road[road.length - 1];
}
const px = (i) => edge + cell * (i % cols) + 16;
const py = (i) => edge + cell * Math.floor(i / cols) + 16;
const distance = (a, b) => Math.hypot(px(a) - px(b), py(a) - py(b)) / cell;
var Kind;
(function (Kind) {
    Kind[Kind["Empty"] = 0] = "Empty";
    Kind[Kind["Beacon"] = 1] = "Beacon";
    Kind[Kind["Frost"] = 2] = "Frost";
    Kind[Kind["Kiln"] = 3] = "Kiln";
    Kind[Kind["Spire"] = 4] = "Spire";
    Kind[Kind["Farm"] = 5] = "Farm";
    Kind[Kind["Home"] = 6] = "Home";
    Kind[Kind["Market"] = 7] = "Market";
    Kind[Kind["Forge"] = 8] = "Forge";
    Kind[Kind["Mill"] = 9] = "Mill";
    Kind[Kind["Abbey"] = 10] = "Abbey";
    Kind[Kind["Bank"] = 11] = "Bank";
    Kind[Kind["Garden"] = 12] = "Garden";
})(Kind || (Kind = {}));
function plan(name, cost, unit, text, color) {
    return { name, cost, unit, text, color };
}
const plans = [
    plan("Vacant", 0, "", "", "#eee"),
    plan("Sun tower", 7, "damage", "Rapid single hits. Covers bends well. Boost with a forge.", "#ffd16e"),
    plan("Frost bell", 7, "damage", "Slows one shade by 53% for two seconds. Pair with a kiln.", "#83e9ff"),
    plan("Cinder kiln", 10, "damage", "Slow bursts splash every shade within 1.2 tiles of the target.", "#ff8865"),
    plan("Stormspire", 12, "damage", "Strikes the three leading shades in reach at once.", "#ccabff"),
    plan("Farm", 4, "food", "Grows 3 grain. Each linked mill adds 2. Gardens add 1.", "#ffcf69"),
    plan("Cottage", 4, "beds", "Room for 3 people, plus 1 per linked garden. Fuels markets.", "#ff986f"),
    plan("Market", 6, "gold", "Earns 1 coin plus 2 per linked cottage level each dawn.", "#ffdb80"),
    plan("Forge", 6, "power", "Adds 2 damage to each linked tower, including splash hits.", "#ff8960"),
    plan("Windmill", 6, "gold", "Earns 1 plus 1 per linked farm level. Also improves farms.", "#f2dfa1"),
    plan("Abbey", 8, "repair", "Mends 1 heart each dawn plus 1 per linked garden level.", "#efaafc"),
    plan("Guildhall", 9, "gold", "Earns 1 coin for every four residents. Grows with your city.", "#e9c285"),
    plan("Orchard", 4, "food", "Grows 1 grain. Improves linked cottages, farms and abbeys.", "#b9e484"),
];
const boons = [
    ["Long watch", "All towers reach half a tile farther."],
    ["Quickening", "Towers fire about 25% faster."],
    ["Solar flare", "Your active sunburst deals double damage."],
    ["Tithe", "Earn 5 extra gold at every dawn."],
    ["Pilgrimage", "Two residents can arrive per dawn instead of one."],
    ["Stoneheart", "Gain 8 maximum hearts and restore all health."],
];
const waves = [
    ["Dusk march", "Steady ranks. Cover several bends."],
    ["The swarm", "Fast and clustered. Splash damage shines."],
    ["Iron hides", "Slow and tough. Each breach costs 2 hearts."],
    ["The hollow king", "A titan among the ranks. It costs 6 hearts if it gets through."],
];
const waveType = (day) => (day % 4 === 0 ? 3 : (day - 1) % 3);
