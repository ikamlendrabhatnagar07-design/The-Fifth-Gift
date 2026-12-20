import { avaniLine, watchAvani, watchAvaniOnce, avaniBusy, avaniAfter, stopAvani } from './avani-voice.js';
import { watchVoice } from './voice-lines.js';
export function createDialogue(camera, player, cast, story) {
    const prompt = document.querySelector('#interaction');
    const objective = document.querySelector('#objective');

    const completed = new Set();

    const conversations = {
        dev: [
            ['Dev', "Hey, Avani. I'm glad you came."],
            ['Avani', "It feels strange being here again."],
            ['Dev', "I know. Christmas hasn't been the same without Tara."],
            ['Dev', "But you're not alone. We're all here for you."]
        ],
        kabir: [
            ['Kabir', "Hey, little sister. How are you holding up?"],
            ['Avani', "I'm okay. Just a little overwhelmed."],
            ['Kabir', "You don't have to pretend with me."],
            ['Kabir', "Try to enjoy tonight, okay?"]
        ],
        isha: [
            ['Isha', "Avani! I'm so happy you're here."],
            ['Avani', "I've missed this. All of us together."],
            ['Isha', "Me too. I know tonight isn't easy."],
            ['Isha', "But we can still make some good memories."]
        ]
    };

    const group = [
        ['Isha', "Come on, everyone! Let's open our Christmas presents."],
        ['Dev', "Finally! I've been waiting all evening."],
        ['Kabir', "Someone's impatient."],
        ['Avani', "Wait... there are five presents."],
        ['Avani', "Who is this fifth gift for?"],
        ['Isha', "Merry Christmas, Avani!"]
    ];

    const panel = document.createElement('section');
    panel.hidden = true;
    panel.style.cssText = `
        position:fixed;
        bottom:8%;
        left:50%;
        transform:translateX(-50%);
        width:min(680px,85vw);
        padding:24px;
        background:rgba(12,10,9,.94);
        border:1px solid #8e7657;
        border-radius:8px;
        color:#f5eee4;
        font-family:Georgia,serif;
        text-align:center;
        z-index:100;
        pointer-events:none;
    `;

    document.body.appendChild(panel);
    watchVoice(panel, true);

    let active = false;
    let nearby = null;
    let speaker = null;
    let sequence = [];
    let index = 0;
    let groupActive = false;
    let timer = null;
    let scripted = false;
    let scriptedComplete = null;

    function animate(name, talking) {
        const seated = !scripted && cast.characters.isha?.position.y > .2;

        if (name === 'Dev')
            cast.playDev?.(talking ? 'Idle Talking' : 'Standing 02');

        if (name === 'Kabir')
            cast.playKabir?.(talking ? 'Idle Talking' : 'Anrico Standing 11');

        if (name === 'Isha')
            cast.playIsha?.(seated
                ? (talking ? 'Sitting Talking' : 'Sitting Idle 02')
                : (talking ? 'Idle Talking' : 'Anrico Standing 11'));
    }

    function resetAnimations() {
        ['Dev','Kabir','Isha'].forEach(n => animate(n,false));
    }

    function showLine() {
        resetAnimations();

        const [name, text] = sequence[index];

        animate(name,true);

        panel.innerHTML = `
            <div style="color:#d5b58b;letter-spacing:4px">
                ${name.toUpperCase()}
            </div>
            <p style="font-size:21px;line-height:1.6">
                ${text}
            </p>
            <small style="opacity:.65">
                ${groupActive ? '' : 'E · Continue'}
            </small>
        `;

        avaniLine('dialogue',name,text);
        if(groupActive) {
            timer = avaniAfter('dialogue', Math.max(2200,text.length * 65), next);
        }
    }

    function playScripted(lines, onComplete = () => {}) {
        if (active || !lines.length) return false;

        scripted = true;
        scriptedComplete = onComplete;
        groupActive = false;
        sequence = lines;
        index = 0;
        active = true;

        player.resetMovement?.();
        panel.hidden = false;
        prompt.hidden = true;

        showLine();
        return true;
    }

    function next() {
        if(avaniBusy('dialogue'))return;
        timer?.(); timer=null;

        index++;

        if(index < sequence.length) {
            showLine();
            return;
        }

        resetAnimations();

        if(groupActive) {
            groupActive = false;
            active = false;
            panel.hidden = true;
            story.advance('arrival');
            objective.textContent = 'Open the fifth gift';
            return;
        }

        if (scripted) {
            scripted = false;
            active = false;
            panel.hidden = true;

            const done = scriptedComplete;
            scriptedComplete = null;
            done?.();
            return;
        }

        completed.add(speaker);

        if(completed.size === 3) {
            groupActive = true;
            sequence = group;
            index = 0;
            objective.textContent = 'Christmas gift exchange';
            showLine();
            return;
        }

        active = false;
        panel.hidden = true;

        objective.textContent =
            `Talk to your friends (${completed.size}/3)`;
    }

    window.addEventListener('keydown', e => {
        if(e.code !== 'KeyE' || e.repeat) return;
        if(!player.controls.isLocked) return;
        if (scripted && active) {
            next();
            return;
        }

        if(document.body.dataset.hospitalSequence==='true')return;
         if(story.stage !== 'arrival') return;

        if(active) {
            if(!groupActive) next();
            return;
        }

        if(!nearby || completed.has(nearby)) return;

        speaker = nearby;
        sequence = conversations[speaker];
        index = 0;
        active = true;
        panel.hidden = false;
        prompt.hidden = true;

        player.resetMovement?.();
        showLine();
    });

    player.controls.addEventListener('unlock', () => {
        stopAvani('dialogue');
        timer?.(); timer=null;
        panel.hidden = true;
    });

    player.controls.addEventListener('lock', () => {
        if(active) {
            panel.hidden = false;
            showLine();
        }
    });

    return {
        get active() { return active; },
        playScripted,

        update() {
            if(story.stage !== 'arrival') {
                nearby = null;
                return;
            }

            if(active || !player.controls.isLocked) return;

            const candidates = [];

            for(const name of ['dev','kabir','isha']) {
                const character = cast.characters[name];

                if(!character || completed.has(name)) continue;

                const distance = Math.hypot(
                    camera.position.x-character.position.x,
                    camera.position.z-character.position.z
                );

                if(distance < 2.2 &&
                    Math.abs(camera.position.y -
                    (character.position.y + 1.7)) < 2.0)
                    candidates.push({name,distance});
            }

            candidates.sort((a,b)=>a.distance-b.distance);

            nearby = candidates[0]?.name || null;

            prompt.hidden = !nearby;

            if(nearby) {
                prompt.textContent = '[E] Talk to ' +
                    nearby[0].toUpperCase() + nearby.slice(1);
            }
        }
    };
}
