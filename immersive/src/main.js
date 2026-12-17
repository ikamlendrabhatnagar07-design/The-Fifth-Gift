import { createFracturedMemory } from './fractured-memory.js';
import { createPsychology } from './psychology.js';
import { createInvestigation } from './investigation.js';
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
const storyEngine = createStoryEngine();
const dialogue = createDialogue(camera, player, cast, storyEngine);
const giftInteraction = createGiftInteraction(scene, camera, player, storyEngine);
const journal = createJournal(player, storyEngine, () => !investigation.active && !fracturedMemory.active);
const investigation = createInvestigation(camera, player, cast, storyEngine, journal, scene);
const psychology = createPsychology(scene, renderer, player, storyEngine);
const fracturedMemory = createFracturedMemory(player, storyEngine, journal, investigation);

start.addEventListener('click', () => {
    if (!opening.played) {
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
    opening.resume();
    player.controls.lock();
});

player.controls.addEventListener('lock', () => {
    menu.hidden = true;
    opening.resume();
    crosshair.hidden = false;
    objective.hidden = false;
});

player.controls.addEventListener('unlock', () => {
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
    const dt = Math.min((now - previous) / 1000, 0.05);
    previous = now;

    if (!dialogue.active && !giftInteraction.active && !journal.active && !investigation.active && !fracturedMemory.active) player.update(dt);
    dialogue.update();
    giftInteraction.update();
    investigation.update();
    psychology.update(dt);
    fracturedMemory.update(dt);
    footprints.update();
    cast.update(dt, dialogue.active || giftInteraction.active || journal.active || investigation.active || fracturedMemory.active || !player.controls.isLocked);
    rooms.update(dt);
    exterior.update(dt);
    details.update(dt, now);
    library.update(now);
    upstairs.update(dt);
    windows.update(dt,now);
    drapes.update(now);
    cabin.fireLight.intensity =
        35 + Math.sin(now * 0.008) * 3
        + Math.sin(now * 0.017) * 2;

    renderer.render(scene, camera);
});









