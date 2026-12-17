import * as THREE from 'three';
import { LAYOUT } from './layout-config.js';
import { recollections } from './memory-text.js';
import './final-memory.css';

// One strip of burgundy cloth, with a gold seam, follows the active recollection.
// Its origin sits on the shelf or the fixed jamb, never on a moving door.
function makeThread(scene) {
    const group = new THREE.Group();
    group.name = 'Memory thread';
    const cloth = new THREE.MeshStandardMaterial({
        color: 0x8e153c, roughness: .88, emissive: 0x590821,
        side: THREE.DoubleSide
    });
    const gold = new THREE.MeshBasicMaterial({ color: 0xffdb93, toneMapped: false });
    const seam = new THREE.BoxGeometry(.005, .36, .004);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(.085, .37, .012), cloth);
    group.add(strip);
    for (const side of [-1, 1]) {
        const line = new THREE.Mesh(seam, gold);
        line.position.set(.034 * side, 0, .007);
        group.add(line);
    }
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(.026), gold);
    star.position.set(0, -.105, .015);
    star.scale.y = 1.5;
    group.add(star);
    group.visible = false;
    scene.add(group);
    return { group, cloth };
}

export function createFinalMemory({scene, camera, player, story, journal, cast, opening, sound}) {
    const shelf = LAYOUT.existingLibrary;
    const bed = LAYOUT.washroom.bedroomDoor;
    const base = LAYOUT.washroom.base;
    const front = LAYOUT.door;
    const bedroom = scene.getObjectByName('Clickable bedroom door');
    const controls = player.controls;
    const points = [
        {x:shelf.x - shelf.depth / 2 - .13, z:shelf.z - .42, floor:0,
         yaw:-Math.PI/2, range:2.1},
        {x:bed.x + bed.width / 2, z:bed.z + .12, floor:base,
         yaw:0, range:1.6, offset:bed.width / 2 + .024},
        {x:front.x, z:front.z - .20, floor:0,
         yaw:Math.PI, range:2.1, offset:front.width / 2 + .04}
    ];
    const {group, cloth} = makeThread(scene);
    const objective = document.querySelector('#objective');
    const ui = document.createElement('div');
    ui.id = 'fg-memory';
    ui.hidden = true;
    ui.innerHTML = `
        <div class="fm-prompt" hidden><kbd></kbd><span></span><i class="fm-fill"></i></div>
        <section class="fm-overlay" aria-live="polite" hidden>
          <small></small><div class="fm-thread"></div>
          <p class="fm-text"></p>
          <div class="fm-options"></div><div class="fm-note"></div>
          <span class="fm-keys"></span>
        </section>
        <div class="fm-return" hidden><small>Shimla · Tonight</small>The fifth gift. Four clues. I remember now.</div>`;
    document.body.append(ui);
    const select = name => ui.querySelector('.fm-' + name);
    const prompt = select('prompt'), overlay = select('overlay');
    const fill = select('fill'), back = select('return');
    const forward = new THREE.Vector3();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hiddenCast = new Map();
    let index = -1, line = 0, mode = 'walk', holding = false;
    let duration = 0, elapsed = 0, returnTime = 0;
    let mix = 1, ready = false;
    const isPast = () => story.stage === 'truth';
    const busy = () => mode !== 'walk';
    const canPlay = () => controls.isLocked && isPast() && !journal.active && ready;
    const holdSeconds = 1.25;

    function cancelHold() {
        holding = false;
        duration = 0;
        fill.style.transform = 'scaleX(0)';
    }

    function place(i) {
        index = i;
        const p = points[i];
        group.position.set(p.x + (p.offset || 0), p.floor + 1.53, p.z);
        group.rotation.y = p.yaw;
        objective.dataset.beat = (i + 1) + ' of 3';
        objective.textContent = recollections[i].goal;
        prompt.querySelector('kbd').textContent = i === 2 ? 'Hold E' : 'E';
        prompt.querySelector('span').textContent = recollections[i].prompt;
    }

    function nearby() {
        const p = points[index];
        if (!p) return false;
        const pos = camera.position;
        if (Math.abs(pos.y - (p.floor + 1.7)) > .43) return false;
        if (index === 0 && (pos.x > shelf.x || pos.z > -2.15)) return false;
        if (index === 1 && Math.abs(pos.x - p.x) > 1.04) return false;
        if (index === 2 && (pos.z > front.z || Math.abs(pos.x - front.x) > 1.3)) return false;
        return Math.hypot(pos.x - p.x, pos.z - p.z) < p.range;
    }

    function facing() {
        const p = points[index];
        const dx = p.x - camera.position.x, dz = p.z - camera.position.z;
        const d = Math.hypot(dx, dz);
        if (d < .52) return true;
        camera.getWorldDirection(forward);
        const looksAt = x => (forward.x * x + forward.z * dz) > .48 * Math.hypot(x, dz);
        return looksAt(dx) || (!!p.offset && looksAt(dx + p.offset));
    }

    function doorReady() {
        // If a future layout removes the door, the threshold itself still works.
        return index !== 1 || !bedroom || bedroom.rotation.y > 1.12;
    }

    function drawLine() {
        const step = recollections[index];
        overlay.hidden = false;
        prompt.hidden = true;
        group.visible = false;
        document.body.classList.add('fg-reading');
        overlay.querySelector('small').textContent =
            '0' + (index + 1) + '  /  ' + step.place;
        const choices = select('options'), note = select('note');
        choices.replaceChildren();
        note.textContent = '';
        note.hidden = mode !== 'question';
        const copy = select('text');
        copy.textContent = mode === 'question' ? step.question : step.lines[line];
        if (mode === 'question') {
            for (const [n, [label]] of step.options.entries()) {
                const item = document.createElement('div');
                const key = document.createElement('kbd');
                key.textContent = String(n + 1);
                item.className = 'fm-answer';
                item.append(key, label);
                choices.append(item);
            }
            select('keys').textContent = 'Choose 1, 2 or 3   ·   E to step back';
        } else {
            const end = line === step.lines.length - 1;
            select('keys').textContent = !end ? 'E   ·   Continue' :
                index === 2 ? 'E   ·   Return to tonight' : 'E   ·   Follow the thread';
        }
    }

    function read() {
        cancelHold();
        mode = index === 0 ? 'question' : 'recall';
        line = 0;
        drawLine();
    }

    function closePage(complete) {
        mode = 'walk';
        overlay.hidden = true;
        document.body.classList.remove('fg-reading');
        if (!complete) return;
        if (index < points.length - 1) {
            place(index + 1);
            return;
        }
        if (!story.advance('truth')) return;
        ready = false;
        group.visible = false;
        document.body.classList.remove('fg-past');
        delete objective.dataset.beat;
        for (const [npc, visible] of hiddenCast) npc.visible = visible;
        hiddenCast.clear();
        back.hidden = false;
        returnTime = 4.5;
    }

    window.addEventListener('keydown', e => {
        if (!canPlay() || e.repeat || e.altKey || e.metaKey || e.ctrlKey) return;
        const number = /^(?:Digit|Numpad)([123])$/.exec(e.code);
        if (mode === 'question' && number) {
            e.preventDefault();
            const hint = recollections[index].options[Number(number[1]) - 1][1];
            if (hint) select('note').textContent = hint;
            else { mode = 'recall'; drawLine(); }
            return;
        }
        if (e.code !== 'KeyE') return;
        if (mode === 'question') return closePage(false);
        if (mode === 'recall') {
            if (++line < recollections[index].lines.length) drawLine();
            else closePage(true);
            return;
        }
        if (!nearby() || !facing() || !doorReady()) return;
        if (index === 2) holding = true;
        else read();
    });
    window.addEventListener('keyup', e => {
        if (e.code === 'KeyE' && holding) cancelHold();
    });
    window.addEventListener('blur', cancelHold);
    controls.addEventListener('unlock', () => {
        cancelHold();
        ui.hidden = true;
        group.visible = false;
    });
    // Let the original click handler open the bedroom. Suppress clicks and
    // camera motion behind a page, but never intercept the pause menu.
    function guard(e) {
        if (controls.isLocked && (busy() || journal.active)) e.stopImmediatePropagation();
    }
    window.addEventListener('mousedown', guard, true);
    window.addEventListener('mousemove', guard, true);

    function update(dt) {
        if (!controls.isLocked) return;
        const past = isPast();
        if (!past && index < 0) return;
        if (past && !ready) {
            ready = true;
            document.body.classList.add('fg-past');
            place(0);
        }
        const target = past ? .035 : 1;
        if (mix !== target) {
            mix += (target - mix) * (1 - Math.exp(-dt * 1.5));
            if (Math.abs(target - mix) < .001) mix = target;
            opening.setMemoryMix(mix);
            sound.setMemoryMix(mix);
        }
        if (journal.active) {
            if (holding) cancelHold();
            ui.hidden = true;
            group.visible = false;
            return;
        }
        if (!past) {
            returnTime = Math.max(0, returnTime - dt);
            back.hidden = ui.hidden = returnTime === 0;
            return;
        }
        for (const npc of Object.values(cast.characters)) {
            if (!npc || hiddenCast.has(npc)) continue;
            hiddenCast.set(npc, npc.visible);
            npc.visible = false;
        }
        ui.hidden = false;
        group.visible = !busy();
        if (busy()) return;
        elapsed += dt;
        cloth.emissiveIntensity = reduced ? 1 : 1.1 + .45 * Math.sin(2.5 * elapsed);
        const near = nearby(), looking = near && facing();
        const inReach = looking && doorReady();
        prompt.hidden = !near;
        const key = prompt.querySelector('kbd'), msg = prompt.querySelector('span');
        const label = !looking ? 'Look' : !doorReady() ? 'Click' : index === 2 ? 'Hold E' : 'E';
        const instruction = !looking ? 'Face the burgundy thread' :
            !doorReady() ? 'Aim at the bedroom door and open it' : recollections[index].prompt;
        if (key.textContent !== label) key.textContent = label;
        if (msg.textContent !== instruction) msg.textContent = instruction;
        if (holding) {
            if (!inReach) return cancelHold();
            duration += dt;
            fill.style.transform = 'scaleX(' + Math.min(1, duration / holdSeconds) + ')';
            if (duration >= holdSeconds) read();
        }
    }
    return {get active() { return busy() || holding; }, update};
}
