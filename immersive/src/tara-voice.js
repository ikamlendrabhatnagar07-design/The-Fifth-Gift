// Match the scene and the full current subtitle, never the order of the takes.
// Vite emits asset URLs here. No Audio or network work until a line is spoken.
const urls = import.meta.glob('./audio/voices/tara/*.mp3', {
    eager: true, query: '?url', import: 'default'
});
const lines = {
    cafe: [
        ["I waited until he left this morning. Then I called you.", 'cafe-morning'],
        ["I think Dev’s seeing someone.", 'cafe-dev'],
        ["He was on the phone with a woman last night. He thought I was asleep.", 'cafe-phone'],
        ["I haven’t heard him laugh like that in months.", 'cafe-laugh'],
        ["I’m so tired of pretending we’re okay.", 'cafe-comfort'],
        ["That’s what I’ve been telling myself for weeks.", 'cafe-reassure']
    ],
    affair: [
        ["I saw him going into The Cedar Grand today. During office hours.", 'hotel-cedar-grand'],
        ["Why would he do that if he wasn't cheating?", 'hotel-cheating'],
        ["No. I don't even know how to bring it up.", 'hotel-bring-it-up'],
        ["I feel so stupid.", 'hotel-stupid'],
        ["I just wish things would go back to normal.", 'hotel-normal']
    ],
    confront: [
        ["How could you?", 'eve-how-could-you'],
        ["I heard him, Avani. I heard him say your name.", 'eve-your-name'],
        ["Please tell me I’m wrong.", 'eve-tell-me'],
        ["It was you? All this time, it was you?", 'eve-it-was-you'],
        ["I was your best friend! How could you do this to me?", 'eve-best-friend'],
        ["Normal? You slept with my husband, Avani!", 'eve-normal'],
        ["You’ve always been like this. You couldn’t stand me having anyone else in my life.", 'eve-always'],
        ["Never show your face to me again.", 'eve-never'],
        ["I’m disgusted to even say your name, Avani.", 'eve-disgusted'],
        ["I’m leaving.", 'eve-leaving'],
        ["Stay away from me!", 'eve-stay-away'],
        ["Avani… what are you doing?", 'eve-what-are-you-doing']
    ]
};
const norm = s => s.normalize('NFKC').replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim().toLowerCase();
const takes = new Map();
for (const [scene, entries] of Object.entries(lines)) {
    for (const [text, name] of entries) {
        const url = urls['./audio/voices/tara/tara-' + name + '.mp3'];
        if (url) takes.set(scene + '/' + norm(text), url);
        else console.warn('[Tara] Missing recording', name);
    }
}

// The walk uses its own pausable Web Audio mixer. Only one dialogue can speak.
let active = null;
export function taraBusy(scene) { return active?.scene === scene; }
export function stopTara(scene) {
    if (!active || (scene && active.scene !== scene)) return;
    const {audio, timer} = active;
    active = null;
    clearTimeout(timer);
    audio.onended = audio.onerror = null;
    audio.pause();
}

export function taraLine(scene, speaker, text) {
    const url = speaker === 'Tara' && takes.get(scene + '/' + norm(text));
    if (!url) { stopTara(scene); return; }
    if (active?.url === url) return;
    stopTara();
    const audio = new Audio(url);
    // Match the quieter Avani recordings in the current mix.
    audio.volume = 0.26;
    const cue = active = {scene, audio, url, paused: false};
    const failed = reason => {
        if (active !== cue || cue.paused) return;
        console.warn('[Tara] Continuing with subtitles', reason);
        stopTara(scene);
    };
    audio.onended = () => { if (active === cue) stopTara(scene); };
    audio.onerror = () => failed(audio.error);
    cue.play = () => {
        // Bound every wait, including slow connections and blocked autoplay.
        cue.timer = setTimeout(() => failed('timeout'), 8500);
        const attempt = cue.attempt = {};
        try {
            audio.play()?.catch(err => { if (cue.attempt === attempt) failed(err); });
        } catch (error) { failed(error); }
    };
    cue.play();
}

export function taraCaption(scene, text) {
    const split = text.indexOf(':');
    if (split < 0) { stopTara(scene); return; }
    taraLine(scene, text.slice(0, split).trim(), text.slice(split + 1));
}

export function pauseTara(scene, paused) {
    if (!taraBusy(scene) || active.paused === paused) return;
    active.paused = paused;
    if (paused) {
        clearTimeout(active.timer);
        active.audio.pause();
    } else if (active.audio.error || active.audio.ended) stopTara(scene);
    else active.play();
}
window.addEventListener('pagehide', () => stopTara());
