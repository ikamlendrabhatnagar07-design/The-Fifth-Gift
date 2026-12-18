import { createCelebration } from './celebration.js';
import { createPostMedication } from './post-medication.js';
import { createWalkHome } from './walk-home/walk.js';
// The Fifth Gift | Three endings 10
import { createEndings } from './endings.js';
// The Fifth Gift | Memory chapter 09
import { createPsychology } from './psychology.js';
import { createFracturedMemory } from './fractured-memory.js';
import { createFinalMemory } from './final-memory.js';
import { createInvestigation } from './investigation.js';
import { createPerspective } from './perspective.js';
import { createAvani } from './avani.js';
import { createJournal } from './journal.js';
import { createGiftInteraction } from './gift-interaction.js';
import { createStoryEngine } from './story-engine.js';
import { createDialogue } from './dialogue.js';
import { createCharacters } from './characters.js';
import { createOpening } from './opening.js';
import './opening.css';
import { createFootprints } from './footprints.js';
import { buildExterior } from './exterior.js';
import { installOutdoorCapture } from './outdoor-capture.js';
import { buildCabinRooms } from './rooms.js';
import { installRoomCapture } from './room-capture.js';
// Cabin renovation 2026-12-17
import { buildLongPlankFloors } from './floors.js';
import { buildRealWindows } from './windows.js';
import { buildInteriorUpgrade } from './interior-upgrade.js';
import { installCabinCapture } from './capture.js';
import { createCurtains } from './curtains.js';
import { applyCabinMaterials } from './materials.js';
import { buildLibrary } from './library.js';
import { buildUpstairs } from './upstairs.js';
import { addDetails } from './details.js';
import { createSound } from './sound.js';
import * as THREE from 'three';
import { buildCabin } from './cabin.js';
import { createPlayer } from './player.js';
import './style.css';

const renderer = new THREE.WebGLRenderer({
    canvas: document.querySelector('#game'),
    antialias: true,
    powerPreference: 'high-performance'
});

renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101820);

const camera = new THREE.PerspectiveCamera(
    65, innerWidth / innerHeight, 0.05, 100
);

const cabin = buildCabin(scene);
const details = addDetails(scene);
const upstairs = buildUpstairs(scene);
const library = buildLibrary(scene);
buildLongPlankFloors(scene,renderer);
camera.far=180; camera.updateProjectionMatrix();
const windows = buildRealWindows(scene,cabin,upstairs);
const renovation = buildInteriorUpgrade(scene,renderer);
applyCabinMaterials(scene, renderer);
const drapes = createCurtains(scene, renderer);
// Apply original book titles
scene.traverse(obj => {
    if(obj.userData.libraryBook !== undefined) {
        const cover = obj.material;
        const spine = library.spines[
            obj.userData.libraryBook % library.spines.length
        ];

        obj.material = [
            cover, cover, cover,
            cover, spine, cover
        ];
    }
});

const rooms = buildCabinRooms(scene, renderer, camera, () => player.controls);
const exterior = buildExterior(scene,renderer,camera,()=>player.controls);
const playerColliders = [
    ...cabin.colliders,
    ...details.colliders,
    ...upstairs.colliders,
    ...library.colliders,
    ...windows.colliders,
    ...renovation.colliders,
    ...rooms.colliders,
    ...exterior.colliders
];
const player = createPlayer(camera, playerColliders);
const avani = createAvani(scene, camera);
const perspective = createPerspective(
    camera, player, avani, playerColliders
);

installRoomCapture(renderer,scene,camera,rooms,playerColliders);
installOutdoorCapture(renderer,scene,camera,exterior,playerColliders);
const sound = createSound(camera, scene);
const footprints = createFootprints(scene, camera);
const cast = createCharacters(scene, camera, playerColliders);
installCabinCapture(renderer,scene,camera);

const menu = document.querySelector('#start-screen');
const start = document.querySelector('#start-btn');
const crosshair = document.querySelector('#crosshair');
const objective = document.querySelector('#objective');

const opening = createOpening();

const celebration=createCelebration({
    camera,player,cast,scene,avani,sound
});

const postMedication = createPostMedication({
    camera,player,sound,onComplete:()=>celebration.begin()
});

const medicationTest = import.meta.env.DEV &&
    new URLSearchParams(location.search)
        .get('medicationTest') === '1';

if (medicationTest) {
    start.textContent = 'TEST BEDROOM CUTSCENE';
}
const storyEngine = createStoryEngine();
const childhood = createWalkHome({
    renderer, player, cast, story: storyEngine, opening, sound,
    onReturn() {
        investigation.refreshObjective();
        if(!player.controls.isLocked){
            menu.hidden=false;
            start.textContent='RESUME GAME';
        }
    }
});
const dialogue = createDialogue(camera, player, cast, storyEngine);
const giftInteraction = createGiftInteraction(scene, camera, player, storyEngine, childhood);
const journal = createJournal(player, storyEngine, () => !childhood.active && !investigation.active && !fracturedMemory.active && !finalMemory.active && !epilogue.active);
const investigation = createInvestigation(camera, player, cast, storyEngine, journal, scene, childhood);
const psychology = createPsychology(scene, renderer, player, storyEngine);
const fracturedMemory = createFracturedMemory(player, storyEngine, journal, investigation);
const finalMemory = createFinalMemory({
    scene, camera, player, story: storyEngine, journal, cast, opening, sound
});

// Local Vite development only. Preview does not write saves or affect a normal run.
const memoryTest = import.meta.env.DEV &&
    ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) &&
    new URLSearchParams(location.search).get('memoryTest') === '1';
const endingsTest = import.meta.env.DEV &&
    ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) &&
    new URLSearchParams(location.search).get('endingsTest') === '1';
const epilogue = createEndings({
    scene, camera, player, story: storyEngine, journal, exterior, opening, sound,
    preview: endingsTest
});
const photoTest = import.meta.env.DEV &&
    ['localhost','127.0.0.1','[::1]'].includes(location.hostname) &&
    new URLSearchParams(location.search).get('photoTest') === '1';
if (photoTest && !memoryTest && !endingsTest) {
    for (const stage of ['arrival','gift','scarf','memory']) storyEngine.advance(stage);
    storyEngine.collect('scarf');
    camera.position.set(-2.10,1.7,-1.58);
    camera.lookAt(-1.5,1.36,-3.3);
    start.textContent = 'LOADING ISHA…';
    start.disabled = true;
    const desc=menu.querySelector('.subtitle');
    desc.textContent = 'Isha has something for you.';
    menu.querySelector('.controls').textContent = 'W to walk  ·  A / D to steer  ·  C for camera';
    const since=performance.now();
    function readyToPlay(){
        if(!cast.characters.isha && performance.now()-since<12000){
            requestAnimationFrame(readyToPlay);
            return;
        }
        if(cast.characters.isha)cast.characters.isha.rotation.y=Math.atan2(-.6,1.72);
        start.textContent='MEET ISHA';
        start.disabled=false;
    }
    requestAnimationFrame(readyToPlay);
    investigation.refreshObjective();
    childhood.prime();
} else if (endingsTest) {
    for (const stage of ['arrival','gift','scarf','memory']) storyEngine.advance(stage);
    for (const clue of ['scarf','photo','asked']) storyEngine.collect(clue);
    for (const stage of ['investigation','fractured','truth']) storyEngine.advance(stage);
    start.textContent = 'TEST ENDINGS';
} else if (memoryTest) {
    for (const stage of ['arrival','gift','scarf','memory']) storyEngine.advance(stage);
    for (const id of ['scarf','photo','asked']) storyEngine.collect(id);
    start.textContent = 'TEST FINAL MEMORY';
}

start.addEventListener('click', () => {
    if (medicationTest &&
        new URLSearchParams(location.search).has('kitchenTest')) {

        for (const stage of ['arrival','gift','scarf','memory'])
            storyEngine.advance(stage);

        storyEngine.collect('scarf');
        storyEngine.collect('photo');

        player.resetMovement();
        camera.position.set(-3.75,1.7,3.15);
        camera.lookAt(-5.35,.95,2.96);

        menu.hidden=true;
        sound.start();
        player.controls.lock();

        objective.textContent='Test refrigerator';
        return;
    }

    if (medicationTest &&
        new URLSearchParams(location.search).has('celebrationTest')) {

        for(const stage of ['arrival','gift','scarf','memory'])
            storyEngine.advance(stage);

        storyEngine.collect('scarf');
        storyEngine.collect('photo');

        player.resetMovement();
        camera.position.set(-1.5,1.7,3.1);
        camera.lookAt(-3.45,1.2,1.65);

        menu.hidden=true;
        sound.start();
        player.controls.lock();

        celebration.begin();
        return;
    }

    if (medicationTest && !postMedication.active) {
        for (const stage of ['arrival','gift','scarf','memory'])
            storyEngine.advance(stage);

        storyEngine.collect('scarf');
        storyEngine.collect('photo');

        document.querySelector('#interaction').hidden = true;

        menu.hidden = true;
        sound.start();
        player.controls.lock();
        postMedication.begin();
        return;
    }
    if (photoTest && !memoryTest && !endingsTest && !storyEngine.hasEvidence('photo') && !childhood.active) {
        menu.hidden=true;
        start.blur();
        sound.start();
        childhood.begin();
        if (document.body.requestPointerLock) player.controls.lock();
        menu.querySelector('.subtitle').textContent = 'Some memories are better left unopened.';
        menu.querySelector('.controls').textContent = 'WASD · Mouse · E to interact · ESC to pause';
        return;
    }
    if (!photoTest && !endingsTest && !memoryTest && !opening.played) {
        menu.hidden = true;

        opening.show(() => {
            sound.start();
            player.controls.lock();
            if (!player.controls.isLocked) {
                menu.hidden = false;
                start.textContent = 'ENTER THE CABIN';
            }
        });

        return;
    }

    sound.start();
    if (!photoTest) opening.resume();
    player.controls.lock();
});

player.controls.addEventListener('lock', () => {
    menu.hidden = true;
    if (!photoTest) opening.resume();
    crosshair.hidden = false;
    objective.hidden = postMedication.active;
});

player.controls.addEventListener('unlock', () => {
    if (postMedication.active || childhood.active) { opening.pause(); return; }
    if (opening.active) return;
    opening.pause();
    menu.hidden = false;
    crosshair.hidden = true;
    objective.hidden = true;
    start.textContent = 'RESUME GAME';
});

window.addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
});

let previous = performance.now();

renderer.setAnimationLoop((now) => {
    const elapsed = Math.max(.0001, (now - previous) / 1000);
    const dt = Math.min(elapsed, .05);
    previous = now;
    if (postMedication.active) {
        postMedication.update(dt);
        details.update(dt, now);
        windows.update(dt, now);
        drapes.update(now);
        renderer.render(scene, camera);
        return;
    }

    if (childhood.active) {
        if (childhood.paused) return;
        childhood.tick(elapsed);
        if (childhood.cabinVisible) {
            cast.update(dt, true);
            details.update(dt, now);
            renderer.render(scene, perspective.update(dt));
        }
        return;
    }

    if (!celebration.seated && !dialogue.active && !giftInteraction.active && !journal.active && !investigation.active && !fracturedMemory.active && !finalMemory.active && !epilogue.active) player.update(dt);
    avani.update(dt);
    dialogue.update();
    giftInteraction.update();
    if (!medicationTest) investigation.update();
    if (!medicationTest) psychology.update(dt);
    if (!medicationTest) fracturedMemory.update(dt);
    finalMemory.update(dt);
    epilogue.update(dt);
    footprints.update();
    cast.update(dt, dialogue.active || giftInteraction.active || journal.active || investigation.active || fracturedMemory.active || finalMemory.active || epilogue.active || !player.controls.isLocked);
    rooms.update(dt);
    celebration.update(dt);
    exterior.update(dt);
    details.update(dt, now);
    library.update(now);
    upstairs.update(dt);
    windows.update(dt,now);
    drapes.update(now);
    cabin.fireLight.intensity =
        35 + Math.sin(now * 0.008) * 3
        + Math.sin(now * 0.017) * 2;

    renderer.render(
        scene,
        celebration.getCamera(dt,perspective.update(dt))
    );
});
