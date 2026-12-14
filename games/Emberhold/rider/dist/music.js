"use strict";
let audio;
let muted = location.hash === "#quiet";
let beat = 0;
let nextBeat = 0;
function enableAudio() {
    if (muted || !window.AudioContext)
        return;
    audio ??= new AudioContext();
    if (audio.state === "suspended")
        void audio.resume();
}
function tone(hz, length = 0.22, volume = 0.06, type = "sine", delay = 0) {
    if (!audio || muted)
        return;
    const start = audio.currentTime + delay;
    const voice = audio.createOscillator();
    const envelope = audio.createGain();
    voice.type = type;
    voice.frequency.value = hz;
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(volume, start + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + length);
    voice.connect(envelope).connect(audio.destination);
    voice.start(start);
    voice.stop(start + length);
}
function soundtrack() {
    if (!audio || muted || audio.currentTime < nextBeat)
        return;
    const root = [146.83, 116.54, 174.61, 130.81][Math.floor(beat / 16) % 4];
    if (beat % 4 === 0)
        tone(root / 2, 0.58, 0.095, "triangle");
    if (beat % 8 === 4)
        tone(root * 1.5, 0.6, 0.034);
    const note = [2, 3, 4, 3, 2, 4, 3, 6][beat % 8];
    if (beat % 2 === 0 || run.chain > 0)
        tone(root * note, 0.31, 0.017, "triangle");
    nextBeat = audio.currentTime + 0.16 - run.sector * 0.006;
    beat++;
}
function soundIcon() {
    const button = element("sound");
    button.setAttribute("aria-label", muted ? "Enable sound" : "Mute sound");
    const wave = muted ? "M16 9l6 6m0-6-6 6" : "M16 8q4 4 0 8m3-11q7 7 0 14";
    button.innerHTML = `<svg viewBox="0 0 24 24"><path d="M2 9h5l6-5v16l-6-5H2z"/><path d="${wave}" stroke="currentColor" stroke-width="2" fill="none"/></svg>`;
}
element("sound").onclick = () => {
    muted = !muted;
    soundIcon();
    enableAudio();
    tone(660);
};
soundIcon();
