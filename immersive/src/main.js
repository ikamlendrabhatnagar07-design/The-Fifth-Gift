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

const player = createPlayer(camera, [
    ...cabin.colliders,
    ...details.colliders,
    ...upstairs.colliders,
    ...library.colliders
]);
const sound = createSound(camera, scene);

const menu = document.querySelector('#start-screen');
const start = document.querySelector('#start-btn');
const crosshair = document.querySelector('#crosshair');
const objective = document.querySelector('#objective');

start.addEventListener('click', () => {
    sound.start();
    player.controls.lock();
});

player.controls.addEventListener('lock', () => {
    menu.hidden = true;
    crosshair.hidden = false;
    objective.hidden = false;
});

player.controls.addEventListener('unlock', () => {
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

    player.update(dt);
    details.update(dt, now);
    library.update(now);
    upstairs.update(dt);

    cabin.fireLight.intensity =
        35 + Math.sin(now * 0.008) * 3
        + Math.sin(now * 0.017) * 2;

    renderer.render(scene, camera);
});
