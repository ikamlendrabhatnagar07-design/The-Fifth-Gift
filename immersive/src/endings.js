import { createRollingCredits } from './rolling-credits.js';
import * as THREE from 'three';
import { LAYOUT } from './layout-config.js';
import { endings } from './ending-text.js';
import { buildEndingProps } from './ending-props.js';
import './endings.css';

const modalPhases = new Set(['bedroom', 'choose', 'warning', 'story', 'credits']);
const needs = ['scarf', 'photo', 'asked'];

export function createEndings({confession, scene, camera, player, story, journal, exterior, opening, sound, preview, finalBedroom, fugitive, silence}) {
    const controls = player.controls;
    const objective = document.querySelector('#objective');
    const box = scene.getObjectByName('FifthGift');
    const props = buildEndingProps(scene);
    const gift = box?.position ?? LAYOUT.tree;
    const gate = LAYOUT.outdoors.gate;
    const coffee = LAYOUT.table;
    const dining = LAYOUT.kitchen.dining;
    const destinations = {
        fugitive: {x:gate.x, z:gate.z, radius:2.0},
        silence: {x:dining.x + .04, z:dining.z - .405, radius:1.95},
        confession: {x:coffee.x - .49, z:coffee.z - .12, radius:1.85}
    };
    const hud = document.createElement('section');
    hud.id = 'fg-epilogue';
    hud.hidden = true;
    hud.innerHTML = `
        <div class="fe-guide" hidden>
            <div class="fe-overline"></div>
            <p class="fe-goal"></p>
            <div class="fe-direction"></div>
        </div>
        <div class="fe-prompt" hidden><kbd>E</kbd><span class="fe-verb"></span></div>
        <section class="fe-panel" aria-live="polite" hidden>
            <div class="fe-inner">
                <div class="fe-ribbon"></div>
                <div class="fe-label"></div>
                <h2 class="fe-title"></h2>
                <p class="fe-copy"></p>
                <ol class="fe-options"></ol>
                <div class="fe-foot"></div>
                <div class="fe-controls"></div>
            </div>
        </section>`;
    document.body.append(hud);
    const find = name => hud.querySelector('.fe-' + name);
    const guide = find('guide'), prompt = find('prompt'), panel = find('panel');
    const heading = new THREE.Vector3();
    const anchor = new THREE.Vector3(), angle = new THREE.Quaternion();
    let phase = 'idle', route = null, page = 0, gain = 1;
    const active = () => modalPhases.has(phase);
    const ready = () => story.stage === 'ending' && needs.every(key => story.hasEvidence(key));
    const ground = () => Math.abs(camera.position.y - 1.7) < .39;
    const distance = p => Math.hypot(camera.position.x - p.x, camera.position.z - p.z);
    const atTarget = () => {
        if (!ground()) return false;
        if (phase === 'gift') {
            return camera.position.x > -5.86 && camera.position.z > -6.85 && distance(gift) <= 2.25;
        }
        if (phase !== 'walk' || !route) return false;
        if (route.id !== 'fugitive' && camera.position.x < -5.86) return false;
        const target = destinations[route.id];
        if (route.id === 'fugitive' && Math.abs(camera.position.x - gate.x) > gate.width / 2) return false;
        return distance(target) <= target.radius;
    };

    function showText(name, value) {
        const el = find(name);
        if (el.textContent !== value) el.textContent = value;
    }

    function card(label, title, copy, foot, keys) {
        hud.dataset.mode = phase;
        hud.dataset.route = route?.id || 'choice';
        showText('label', label);
        showText('title', title);
        showText('copy', copy);
        showText('foot', foot);
        showText('controls', keys);
        find('options').hidden = phase !== 'choose';
        guide.hidden = prompt.hidden = true;
        panel.hidden = false;
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
            find('inner').animate?.([{opacity:.12,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],
                {duration:350,easing:'ease-out'});
        }
    }

    function choose() {
        phase = 'choose';
        route = null;
        page = 0;
        props.show(null);
        card('Shimla   /   Christmas Eve', 'What do I do now?',
             '',
             '', 'Choose 1, 2 or 3');
        const list = find('options');
        list.replaceChildren();
        endings.forEach((item, i) => {
            const row = document.createElement('li');
            const key = document.createElement('kbd');
            const name = document.createElement('span');
            const place = document.createElement('span');
            key.textContent = String(i + 1);
            name.textContent = item.choice;
            place.textContent = item.where;
            row.append(key, name, place);
            list.append(row);
        });
    }

    function rememberPosition() {
        anchor.copy(camera.position);
        angle.copy(camera.quaternion);
    }

    function begin() {
        phase = 'bedroom';
        document.body.classList.add('fe-in-finale');
        finalBedroom.begin(() => {
            rememberPosition();
            choose();
        });
    }

    function walk() {
        phase = 'walk';
        panel.hidden = true;
        hud.dataset.mode = phase;
        hud.dataset.route = route.id;
        objective.textContent = route.where;
        props.show(route.id);
    }

    function nextDestination() {
        const p = camera.position;
        if (!ground()) return [null, 'Return to the ground floor.'];
        const indoors = Math.abs(p.x) < 6.15 && p.z > -7.15 && p.z < 7.15;
        const leaving = route?.id === 'fugitive';
        if (indoors === leaving) {
            const nearDoor = distance(LAYOUT.door) < 2.4;
            const action = nearDoor && !exterior.isOpen() ? 'Face the front door and click to open it.' :
                leaving ? 'Go out through the front door.' : 'Go back inside through the front door.';
            if (!indoors && p.z < 6.9) return [LAYOUT.outdoors.porch, 'Go around to the front porch.'];
            return [LAYOUT.door,action];
        }
        if (phase === 'gift') return [gift, 'Return to the burgundy present beneath the tree.'];
        const end = destinations[route.id];
        if (leaving) {
            if (p.z < 11.75) {
                const [x,z] = LAYOUT.outdoors.path.points[2];
                return [{x,z},'Follow the lanterns toward the parked cars.'];
            }
            // Car colliders leave only 15 cm of sideways clearance between them.
            // Approach the gate along the wide strip of snow beside the parking area.
            if (p.z < gate.z - 1.6) {
                const park = LAYOUT.outdoors.parking;
                const side = park.x - park.width / 2 - .85;
                const x = p.x > park.x + 3.2 ? park.x + 4.15 :
                    p.z > 14.15 && p.x > 5 && p.x < park.x + 3.2 ? park.x - .05 : side;
                if (p.z < 14.15 && p.x > side + 1.5 && p.x < park.x + 3.2)
                    return [{x:side,z:11.8},'Head for the open snow beside the parked cars.'];
                return [{x,z:gate.z - 1.1},'Go past the parked cars toward the fence.'];
            }
            return [end,'Go to the open driveway gate.'];
        }
        if (route.id === 'silence') return [end,'Find the photograph on the dining table by the kitchen.'];
        return [end,'Find the lit phone on the coffee table by the fire.'];
    }

    function bearing(p) {
        if (!p) return 'Use the stairs';
        const dx = p.x - camera.position.x, dz = p.z - camera.position.z;
        camera.getWorldDirection(heading);
        const turn = Math.atan2(heading.x * dz - heading.z * dx, heading.x * dx + heading.z * dz);
        const direction = Math.abs(turn) > 2.48 ? 'Behind you' :
            Math.abs(turn) < .42 ? 'Ahead' : turn < 0 ? 'To your left' : 'To your right';
        return direction + '   ·   ' + Math.max(1,Math.round(Math.hypot(dx,dz))) + ' m';
    }

    function guidePlayer() {
        const [p, goal] = nextDestination();
        const near = atTarget();
        const first = phase === 'gift';
        guide.hidden = false;
        prompt.hidden = !near;
        showText('overline',first ? 'Tonight    /    Shimla' : route.where);
        showText('goal',goal);
        const direction = near ? 'Within reach' : bearing(p);
        showText('direction',direction + (first ? '   ·   Tab  Journal' : '   ·   Backspace  Reconsider'));
        if (near) showText('verb',first ? 'Read the gift tag' : route.action);
    }

    function read() {
        if(route.id === 'confession') {
            phase = 'story';
            hud.style.visibility = 'hidden';

            confession.begin(() => {
                credits();
            });

            return;
        }

        if(route.id === 'silence'){
            phase = 'story';
            hud.style.visibility = 'hidden';

            silence.begin(() => {
                credits();
            });

            return;
        }

        if(route.id === 'fugitive') {
            phase = 'story';
            hud.style.visibility = 'hidden';

            fugitive.begin(() => {
                hud.style.visibility = '';
                credits();
            });

            return;
        }
        phase = 'story';
        const [when, line] = route.pages[page];
        const last = page === route.pages.length - 1;
        card(when,'',line,'',last ? 'E   ·   Finish' : 'E   ·   Continue');
    }

    const rollingCredits = createRollingCredits();

    function credits(skipped = false) {
        phase = 'credits';
        props.show(null);
        objective.textContent = route.title;
        hud.style.visibility = 'hidden';
        rollingCredits.show(route,skipped);
    }

    function replay() {
        rollingCredits.hide();
        hud.style.visibility = '';
        // All ending points are on the ground floor. Never teleport from stairs.
        if (ground()) {
            camera.position.copy(anchor);
            camera.quaternion.copy(angle);
            camera.updateMatrixWorld(true);
        }
        choose();
    }

    function goToTitle() {
        rollingCredits.hide();
        const url = new URL(location.href);
        url.searchParams.delete('endingsTest');
        url.searchParams.delete('memoryTest');
        if (url.href === location.href) location.reload();
        else location.replace(url.href);
    }

    function onKey(e) {
        if(confession.active) {
            if(e.code === 'KeyX') {
                e.preventDefault();
                confession.finish();
            }
            return;
        }

        if(silence.active){
            if(e.code === 'KeyX'){
                e.preventDefault();
                silence.finish();
            }
            return;
        }

        if(fugitive.active) return;
        if (!controls.isLocked || phase === 'idle' || journal.active || !ready()) return;
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        const code = e.code;
        if (code === 'Backspace') e.preventDefault();
        if (e.repeat) return;
        if (phase === 'credits') {
            if (code === 'Space') {
                e.preventDefault();
                rollingCredits.skip();
                return;
            }
            if (code === 'KeyR') replay();
            if (code === 'Enter' || code === 'NumpadEnter') goToTitle();
            return;
        }
        if (phase === 'story') {
            if (code === 'KeyX' && route.warning) return credits(true);
            if (code !== 'KeyE') return;
            if (++page === route.pages.length) credits();
            else read();
            return;
        }
        if (phase === 'choose') {
            const choice = /^(?:Digit|Numpad)([123])$/.exec(code);
            if (!choice) return;
            route = endings[Number(choice[1])-1];
            if (route.warning) {
                phase = 'warning';
                card('Content note','Before continuing',route.warning,
                    'Backspace   ·   Choose a different path','E   ·   Continue         X   ·   Skip the epilogue');
            } else read();
            return;
        }
        if (code === 'Backspace' && route) return choose();
        if (phase === 'warning') {
            if (code === 'KeyX') return credits(true);
            if (code === 'KeyE') read();
            return;
        }
        if (code !== 'KeyE' || !atTarget()) return;
        if (phase === 'gift') {
            rememberPosition();
            choose();
        } else read();
    }

    // Pointer lock remains with the existing pause system. Never handle Escape.
    function blockLook(e) {
        if (controls.isLocked && active()) e.stopImmediatePropagation();
    }
    window.addEventListener('keydown',onKey);
    window.addEventListener('mousedown',blockLook,true);
    window.addEventListener('mousemove',blockLook,true);
    controls.addEventListener('unlock', () => { hud.hidden = true; });

    function update(dt) {
        if (!ready() || !controls.isLocked) return;
        if (phase === 'idle') begin();
        hud.hidden = journal.active;
        document.body.classList.toggle('fe-modal',active());
        if (journal.active) return;
        if (!active()) guidePlayer();
        // Let the last memory finish its existing fade. Once a choice is made,
        // dim both Christmas tracks, retaining the fire and outdoor wind.
        const target = phase === 'choose' ? .48 : (phase === 'story' || phase === 'credits') ? 0 : .24;
        if (phase !== 'gift' && gain !== target) {
            gain += (target - gain) * (1 - Math.exp(-dt * 1.65));
            if (Math.abs(target - gain) < .001) gain = target;
            opening.setMemoryMix(gain);
            sound.setMemoryMix(gain);
        }
    }
    return {get active() {return active();}, update};
}
