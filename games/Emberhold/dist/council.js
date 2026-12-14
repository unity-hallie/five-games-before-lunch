"use strict";
function caravan() {
    const workers = city.wagons;
    if (city.day === 2)
        return {
            title: "Three wagons in the rain",
            story: "Mara has two apprentices, a cracked axle and a wagon full of brass. She offers you the brass for a dry barn. Her apprentices would rather stay.",
            choices: [
                {
                    label: "Offer land",
                    effect: "Two residents and two permanent beds. Feed them from tomorrow.",
                    resolve: () => {
                        city.wagons = true;
                        city.pop += 2;
                        city.camp += 2;
                    },
                },
                {
                    label: "Sell the brass",
                    effect: "Gain 13 gold. The caravan will keep trading on the road.",
                    resolve: () => {
                        city.gold += 13;
                    },
                },
            ],
        };
    if (city.day === 5)
        return {
            title: workers ? "The apprentice bell" : "A familiar knock",
            story: workers
                ? "The apprentices have hung a bronze bell in the square. Mara wants to know who should pull the rope."
                : "Mara comes back carrying a ledger. Your brass paid for two new wagons. She offers a share of the route.",
            choices: [
                {
                    label: workers ? "Call the harvest" : "Take grain",
                    effect: "Gain 3 extra grain every dawn.",
                    resolve: () => {
                        city.harvest = true;
                    },
                },
                {
                    label: workers ? "Open the fair" : "Take coin",
                    effect: "Gain " + (workers ? 3 : 4) + " extra gold every dawn.",
                    resolve: () => {
                        city.fair = workers ? 3 : 4;
                    },
                },
            ],
        };
    if (city.day === 8)
        return {
            title: city.harvest ? "The full granary" : "The toll road",
            story: city.harvest
                ? "Mara has been following your grain carts. The last one came back with a map of the rift scratched into its floor."
                : "Your new trade route runs right past the rift. Mara has mapped it, one dangerous stop at a time.",
            choices: [
                {
                    label: "Trace the map",
                    effect: "Spend 8 grain to shorten Sunburst recharge to 4 seconds.",
                    available: city.food >= 8,
                    resolve: () => {
                        city.perks |= 64;
                    },
                },
                {
                    label: "Salvage the carts",
                    effect: "Repair 6 hearts and gain 5 gold.",
                    resolve: () => {
                        city.hp = Math.min(maxHp(), city.hp + 6);
                        city.gold += 5;
                    },
                },
            ],
        };
    return {
        title: "The last crossing",
        story: workers
            ? "Mara's apprentices have turned the old wagons into a bridge. The king is coming, and someone must decide what crosses first."
            : "Mara arrives alone. The wagons are gone, but she has one last favor to call in across the pass.",
        choices: [
            {
                label: "Bring the smiths",
                effect: "Spend 12 gold. Gain 3 damage on every tower.",
                available: city.gold >= 12,
                resolve: () => {
                    city.gold -= 12;
                    city.perks |= 128;
                },
            },
            {
                label: "Bring the masons",
                effect: "Restore the keep to full health.",
                resolve: () => {
                    city.hp = maxHp();
                },
            },
        ],
    };
}
function resolveVote(vote) {
    closeModal();
    vote.resolve();
    logEvent("Mara · " + vote.label);
    draft();
    refresh();
}
function council() {
    const event = caravan();
    const choices = event.choices.map((vote) => [
        vote.label + "<p>" + vote.effect + "</p>",
        () => resolveVote(vote),
        0,
    ]);
    modal("Council · " + city.gold + " gold · " + city.food + " grain", event.title, event.story, choices);
    event.choices.forEach((vote, i) => {
        const button = el("actions").children[i];
        button.disabled = vote.available === false;
    });
}
