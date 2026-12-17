import ishaWarmVoice from '../../web/assets/isha-warm.m4a?url';

﻿export function createDialogue(camera, player, cast, storyEngine) {
    const prompt = document.querySelector('#interaction');

    const panel = document.createElement('div');

    panel.hidden = true;

    panel.style.cssText = `
        position:fixed;
        bottom:8%;
        left:50%;
        transform:translateX(-50%);
        width:min(680px,85vw);
        padding:24px;
        background:rgba(12,10,9,.88);
        border:1px solid #8e7657;
        border-radius:8px;
        color:#f5eee4;
        font-family:Georgia,serif;
        text-align:center;
        z-index:100;
        pointer-events:none;
    `;

    panel.innerHTML = `
        <div style="color:#d5b58b;letter-spacing:4px">
            DEV
        </div>
        <p id="dev-subtitle" style="font-size:21px;
            line-height:1.6"></p>
        <small style="opacity:.65">
            E Â· Continue
        </small>
    `;

    document.body.appendChild(panel);

    const lines = [
        "Hey. It's good to see you.",
        "It feels strange being here again.",
        "Christmas hasn't been the same since Tara disappeared.",
        "Anyway... we should join the others."
    ];

    const ishaLines = [
        "Hey... I'm glad you came.",
        "I know tonight isn't easy for any of us.",
        "I found something while going through our old belongings.",
        "Anyway, let's gather near the Christmas tree."
    ];

    const ishaInvestigationLines = [
        "I found something that belonged to you. I thought you might want it back."
    ];

    const voice = new Audio(ishaWarmVoice);
    voice.volume = 1;

    let investigatingIsha = false;

    let speaker = 'dev';
    let nearbySpeaker = 'dev';
    let active = false;
    let index = 0;
    let nearby = false;

    function currentLines() {
        if (speaker !== 'isha') return lines;
        return investigatingIsha
            ? ishaInvestigationLines
            : ishaLines;
    }

    function stopVoice() {
        voice.pause();
        voice.currentTime = 0;
    }

    function showLine() {
        panel.querySelector('#dev-subtitle')
            .textContent = currentLines()[index];
    }

    function finish() {
        stopVoice();
        active = false;
        panel.hidden = true;
        if (speaker === 'isha') {
            cast.playIsha('Anrico Standing 11');
        } else {
            cast.playDev('Standing 02');
        }
    }

    window.addEventListener('keydown', e => {
        if (e.code !== 'KeyE' || e.repeat) return;
        if (!player.controls.isLocked) return;

        if (active) {
            index++;

            if (index >= currentLines().length) {
                if (speaker === 'dev') {
                    storyEngine.advance('arrival');
                } else if (investigatingIsha) {
                    storyEngine.collect('photo');
                    console.log('Evidence collected: photo');
                }
                finish();
            } else {
                showLine();
            }

            return;
        }

        if (!nearby) return;

        speaker = nearbySpeaker;

        investigatingIsha =
            speaker === 'isha' &&
            storyEngine.stage === 'investigation';
        panel.querySelector('div').textContent = speaker.toUpperCase();
        active = true;
        index = 0;
        prompt.hidden = true;
        panel.hidden = false;

        if (speaker === 'isha') {
            cast.playIsha('Idle Talking');

            if (investigatingIsha) {
                stopVoice();
                voice.play().catch(error => {
                    console.warn('Isha voice:', error);
                });
            }
        } else {
            cast.playDev('Idle Talking');
        }
        showLine();
    });

    player.controls.addEventListener('unlock', finish);

    return {
        get active() {
            return active;
        },

        update() {
            const candidates = [];

            for (const name of ['dev', 'isha']) {
                const character = cast.characters[name];

                if (!character || !player.controls.isLocked) continue;
                if (name === 'dev' &&
                    storyEngine.stage !== 'arrival') continue;

                if (name === 'isha' &&
                    !['arrival', 'investigation'].includes(
                        storyEngine.stage
                    )) continue;

                const distance = Math.hypot(
                    camera.position.x - character.position.x,
                    camera.position.z - character.position.z
                );

                const heightDifference = Math.abs(
                    camera.position.y - character.position.y - 1.7
                );

                if (distance < 2.2 && heightDifference < 0.8) {
                    candidates.push({ name, distance });
                }
            }

            candidates.sort((a, b) => a.distance - b.distance);

            nearby = candidates.length > 0;

            if (nearby) nearbySpeaker = candidates[0].name;

            prompt.hidden = !nearby || active;

            if (nearby && !active) {
                prompt.textContent = nearbySpeaker === 'isha'
                    ? '[E] Talk to Isha'
                    : '[E] Talk to Dev';
            }
        }
    };
}

