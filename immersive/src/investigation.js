import devVoice from '../../web/assets/dev-voice.m4a';

export function createInvestigation(camera, player, cast, story, journal) {
    const prompt = document.querySelector('#interaction');
    const voice = new Audio(devVoice);

    let active = false;
    let nearby = false;

    const panel = document.createElement('section');
    panel.hidden = true;

    panel.style.cssText = `
        position:fixed;
        bottom:8%;
        left:50%;
        transform:translateX(-50%);
        width:min(680px,85vw);
        padding:25px;
        background:rgba(12,10,9,.94);
        border:1px solid #8e7657;
        border-radius:8px;
        color:#f5eee4;
        font-family:Georgia,serif;
        text-align:center;
        z-index:180;
        pointer-events:none;
    `;

    document.body.appendChild(panel);

    function begin() {
        active = true;
        panel.hidden = false;
        prompt.hidden = true;

        const dialogue = window.GIFT_STORY.scenes.dev;

        panel.innerHTML = `
            <small style="letter-spacing:5px;color:#d5b58b">
                DEV
            </small>
            <p style="font-size:21px;line-height:1.7">
                ${dialogue.text}
            </p>
            <small>Press E to continue</small>
        `;

        cast.playDev('Idle Talking');
        voice.currentTime = 0;
        voice.play().catch(console.warn);
    }

    function finish(collect = true) {
        active = false;
        panel.hidden = true;
        voice.pause();
        cast.playDev('Standing 02');

        if(collect) {
            story.collect('time');

            document.querySelector('#objective').textContent =
                'Evidence collected: Dev\'s last sighting | TAB: Journal';
        }
    }

    window.addEventListener('keydown', e => {
        if(e.code !== 'KeyE' || e.repeat) return;
        if(!player.controls.isLocked || journal.active) return;
        if(story.stage !== 'investigation') return;

        if(active) {
            finish();
        } else if(nearby) {
            begin();
        }
    });

    player.controls.addEventListener('unlock', () => {
        if(active) finish(false);
    });

    return {
        get active() { return active; },

        update() {
            if(story.stage !== 'investigation') {
                nearby = false;
                return;
            }

            const dev = cast.characters.dev;

            nearby = !!dev &&
                player.controls.isLocked &&
                !journal.active &&
                Math.hypot(
                    camera.position.x-dev.position.x,
                    camera.position.z-dev.position.z
                ) < 2.2 &&
                Math.abs(camera.position.y-dev.position.y-1.7)<.8;

            prompt.hidden = !nearby || active;

            if(nearby && !active) {
                prompt.textContent = story.hasEvidence('time')
                    ? '[E] Question Dev again'
                    : '[E] Question Dev about Tara';
            }
        }
    };
}
