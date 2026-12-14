"use strict";
// One cargo delivery per four nights. Practice rides never spend city resources.
const expedition = el("expedition");
const caravanFrame = el("ride");
const shipmentWindow = () => Math.floor((city.day - 1) / 4);
const available = () => city.delivered !== shipmentWindow();
function supplyLabel() {
    const button = el("supply");
    button.disabled = city.stage !== "build";
    button.textContent = available() ? "Supply run" : "Ride · practice";
    button.title = "Sandboard for bonus gold. One delivery per four nights.";
}
el("supply").onclick = () => {
    if (city.stage !== "build")
        return;
    auto = false;
    timing();
    lockTown(true);
    expedition.hidden = false;
    el("cargo").textContent = available()
        ? "Every 3 crystals earn 1 gold, up to 15. Finish a ride to deliver."
        : "Delivered · Next cargo on day " + (shipmentWindow() * 4 + 5);
    caravanFrame.src = "rider/index.html" + (muted ? "#quiet" : "");
    caravanFrame.focus();
};
el("return").onclick = () => {
    lockTown(false);
    expedition.hidden = true;
    caravanFrame.src = "about:blank";
    window.focus();
    refresh();
};
window.addEventListener("message", (event) => {
    if (expedition.hidden || event.source !== caravanFrame.contentWindow)
        return;
    if (event.data?.type !== "caravan" || !available() || city.stage !== "build")
        return;
    const gems = event.data.gems;
    if (!Number.isSafeInteger(gems) || gems < 3) {
        el("cargo").textContent = "No delivery yet. Collect at least 3 crystals.";
        return;
    }
    const coins = Math.min(15, Math.floor(gems / 3));
    city.delivered = shipmentWindow();
    city.gold += coins;
    el("cargo").textContent =
        "Delivered " + coins + " gold to " + valleys[city.route] + ". Further rides are practice.";
    logEvent("Caravan delivered " + coins + " gold.");
    refresh();
});
