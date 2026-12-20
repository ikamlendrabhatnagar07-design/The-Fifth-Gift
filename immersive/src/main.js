// TFG celebration preview and cake fix v1
import { avaniLine, watchAvani, watchAvaniOnce, avaniStep } from './avani-voice.js';
import { watchVoice } from './voice-lines.js';
import {createHospitalSequence} from './hospital-sequence.js';
import { createConfessionCinematic } from './confession-cinematic.js';
import { createSilenceCinematic } from './silence-cinematic.js';
import {createChristmasEveMemory} from './christmas-eve-memory.js';
import {createAffairMemory} from './affair-memory.js';
import { createPastChristmas } from './past-christmas.js';
import { installAWSHints } from './aws-hints.js';
import { createOriginMemory } from './origin-memory.js';
import { createAvaniBreakdown } from './avani-breakdown.js';
import { createDevConfrontation } from './dev-confrontation.js';
import { createPanicEscape } from './panic-escape.js';
import { createKabirMemory } from './kabir-memory.js';
import { createArgumentChoreography } from './argument-choreography.js';
import { createTearEffect } from './tear-effect.js';
import { createPostDiaryCinematic } from './post-diary-cinematic.js';

import { createBurnedJournalReader } from './burned-journal-reader.js';
import { createWashroomEncounter } from './washroom-encounter.js';
import { createBurnedDiary } from './attic-burned-diary.js';
import { createAtticKabir } from './attic-kabir.js';
import { createAtticInvestigation } from './attic-investigation.js';
import { createAtticHatch } from './attic-hatch.js';
import {createCakeMemory} from './cake-memory.js';
if (import.meta.env.DEV) {
    window.addEventListener('error', e => {
        if (!e.message || document.getElementById('fg-runtime-error')) return;
        const label = document.createElement('pre');
        label.id = 'fg-runtime-error';
        label.style.cssText = 'position:fixed;top:0;left:0;z-index:99999;background:#321;color:white;padding:10px;white-space:pre-wrap;pointer-events:none';
        label.textContent = e.message + ' Ã¢â‚¬Â¢ ' + (e.filename || '').split('/').pop() + ' line ' + e.lineno;
        document.body.append(label);
    });
}
import { createCelebration } from './celebration.js';
import { createPostMedication } from './post-medication.js';
import { createMedicationInteraction } from './medication-interaction.js';
import { createMedicationProps } from './medication-props.js';
import { createMedicationDistress } from './medication-distress.js';
import { createStoragePhysics } from './storage-physics.js';
import { createWalkHome } from './walk-home/walk.js';
// The Fifth Gift | Three endings 10
import { createEndings } from './endings.js';
import { createFinalBedroom } from './final-bedroom.js';
import { createFugitiveCinematic } from './fugitive-cinematic.js';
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
import { buildAttic } from './attic.js';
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
const attic = buildAttic(scene,renderer);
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
    ...exterior.colliders,
    ...attic.colliders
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

         objective.textContent='';
         objective.hidden=true;

         
        }
    }
});
const dialogue = createDialogue(camera, player, cast, storyEngine);
const giftInteraction = createGiftInteraction(scene, camera, player, storyEngine, childhood);
const journal = createJournal(player, storyEngine, () => !cakeMemory.active && !celebration.seated && !childhood.active && !investigation.active && !fracturedMemory.active && !finalMemory.active && !epilogue.active);

    const washroomEncounter = createWashroomEncounter({
        scene,
        camera,
        player,
        story: storyEngine,
        journal,
        cast,
        dialogue
    });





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
const finalBedroom = createFinalBedroom({
    camera, player, avani, sound, opening
});

const fugitive = createFugitiveCinematic({
    scene, camera, avani, player, sound
});

const silence = createSilenceCinematic({
    camera, player, avani, sound
});

const confession = createConfessionCinematic({
    scene, camera, player, avani, sound
});

const epilogue = createEndings({
    confession,
    silence,
    fugitive,
    finalBedroom,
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
    start.textContent = 'LOADING ISHAÃ¢â‚¬Â¦';
    start.disabled = true;
    const desc=menu.querySelector('.subtitle');
    desc.textContent = 'Isha has something for you.';
    menu.querySelector('.controls').textContent = 'W to walk  Ã‚Â·  A / D to steer  Ã‚Â·  C for camera';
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

const bedsideCheck = import.meta.env.DEV && new URLSearchParams(location.search).get('bedside') === '1';
const beforeFridgePreview=import.meta.env.DEV &&
    new URLSearchParams(location.search).get('celebration')==='1';
const dinnerTest=beforeFridgePreview || (import.meta.env.DEV &&
    new URLSearchParams(location.search).get('dinner')==='1');
const cakePreview=import.meta.env.DEV && !dinnerTest && new URLSearchParams(location.search).get('cakeTest')==='1';
const cafeResponses=[];
let loadingDinner=false;
const cakeMemory=createCakeMemory({scene,camera,player,renderer,opening,sound,cast,preview:cakePreview});
window.addEventListener('cafe-return',event=>{
    cafeResponses.splice(0,cafeResponses.length,...event.detail.answers);
    if(event.detail.preview){
        menu.querySelector('.controls').textContent='CafÃƒÂ© memory complete Ã‚Â· Click to replay';
        player.controls.unlock();menu.hidden=false;
        return;
    }
    storyEngine.collect('cafe-memory');
    celebration.leaveDinner();
    objective.textContent='Go upstairs and write in your journal';
    objective.hidden=false;crosshair.hidden=false;
});
if(dinnerTest||cakePreview){
    start.textContent=dinnerTest?'START AT CHRISTMAS DINNER':'PREVIEW CAFÃƒâ€°';
    menu.querySelector('.controls').textContent='E to continue  Ã‚Â·  1 / 2 / 3 to choose';
}
if(beforeFridgePreview){
    start.textContent='PLAY CELEBRATION';
    menu.querySelector('.controls').textContent='Christmas dinner · Before Isha opens the fridge';
}
if (bedsideCheck) {
    start.textContent = 'TEST MEDICATION';
    menu.querySelector('.controls').textContent = 'Press F once beside the bottles';
}
const jittersTest=import.meta.env.DEV && new URLSearchParams(location.search).get('jitters')==='1';
if(jittersTest)start.textContent='TEST STAIRS';

const oldJournalPreview=import.meta.env.DEV &&
    new URLSearchParams(location.search)
        .get('oldJournal')==='1';

const atticPreview = import.meta.env.DEV &&
    new URLSearchParams(location.search).get('attic') === '1';

const atticHatch=createAtticHatch(
    scene,camera,player,attic
);


const atticInvestigation=createAtticInvestigation(
    attic,camera,player
);



const journalPreview=import.meta.env.DEV &&
    new URLSearchParams(location.search)
        .get('journal')==='1';

let journalPreviewStarted=false;

if(journalPreview){
    start.textContent='PREVIEW JOURNAL';
}


const atticKabir=createAtticKabir(
    camera,player,cast,atticInvestigation,atticHatch,sound
);


const burnedDiary=createBurnedDiary(
    attic,camera,player,sound,storyEngine
);

const burnedJournalReader=createBurnedJournalReader({
    scene,
    avani,
    camera,
    player,
    story:storyEngine,
    sound
});






const tearEffect = createTearEffect(renderer);


const argumentChoreography =
    createArgumentChoreography(cast,camera);

const postDiaryCinematic = createPostDiaryCinematic(
    camera, player, avani, sound, objective, tearEffect
);

const argumentPreview = import.meta.env.DEV &&
    new URLSearchParams(location.search).get('argument') === '1';


const kabirMemory=createKabirMemory(renderer,camera);

let continuationStarted=false;

window.addEventListener('post-journal-completed',()=>{
    if(continuationStarted)return;
    continuationStarted=true;
    player.resetMovement?.();
    postDiaryCinematic.begin();
});


const panicEscape=createPanicEscape({
    camera,player,tearEffect,objective,crosshair
});



window.addEventListener(
    'kabir-confession-complete',
    ()=>{
        opening.pause();
        sound.setMemoryMix(0);
        sound.setCabinLevel(0);
        kabirMemory.begin();
    }
);

window.addEventListener(
    'kabir-memory-complete',
    ()=>{

        objective.hidden=false;
        objective.textContent='Get some fresh air';
        panicEscape.begin();

        sound.setMemoryMix(0);
        sound.setCabinLevel(1);


        player.resetMovement?.();
    }
);



const originMemory=createOriginMemory(renderer,camera);

const affairMemory=createAffairMemory(renderer);

window.addEventListener(
    'avani-realisation-complete',
    ()=>{
        pastChristmas.release();
        affairMemory.begin();
    }
);

if(import.meta.env.DEV &&
    new URLSearchParams(location.search).has('reflectionTest')){

    start.textContent='PREVIEW AVANI REFLECTION';

    start.addEventListener('click',event=>{
        event.stopImmediatePropagation();
        menu.hidden=true;
        opening.pause();

        window.dispatchEvent(
            new Event('preview-avani-reflection')
        );
    },true);
}

const affairPreview=import.meta.env.DEV &&
    new URLSearchParams(location.search).has('affair');

if(affairPreview){
    start.textContent='PREVIEW AFFAIR MEMORY';

    start.addEventListener('click',event=>{
        event.stopImmediatePropagation();
        menu.hidden=true;
        opening.pause();
        affairMemory.begin();
    },true);
}


const pastChristmas=createPastChristmas({
    scene,camera,player,cast,avani,objective,crosshair
});

const christmasEveMemory=createChristmasEveMemory({
    scene,camera,player,cast,avani,objective,crosshair,exterior
});

let hospitalSequence=null;
    let hospitalFinished=false;
    let hospitalLoading=false;
         let controlsLocked=false;

         function blockHospitalInput(event){
             if(!controlsLocked)return;
             event.preventDefault();
             event.stopImmediatePropagation();
         }

         for(const type of [
             'keydown','keyup','mousedown','mouseup',
             'mousemove','click','wheel','contextmenu'
         ]){
             window.addEventListener(
                 type,blockHospitalInput,
                 {capture:true,passive:false}
             );
         }


    function endAwakeningSequence(){
        finalBedroom.setEntryView(camera);
            if(hospitalFinished)return;

            if(hospitalSequence?.state!=='done'){
                console.warn('[Hospital] Premature unlock blocked');
                return;
            }

        hospitalLoading=false;
        

hospitalFinished=true;

for(const stage of [
    'arrival','gift','scarf','memory',
    'investigation','fractured','truth'
]){
    storyEngine.advance(stage);
}

for(const clue of ['scarf','photo','asked']){
    storyEngine.collect(clue);
}

delete document.body.dataset.hospitalSequence;

console.log('[Finale] Hospital complete. Ending unlocked.');

controlsLocked=false;

console.log('[Hospital] controlsLocked = false');


        player.placeUpstairs(-2.65,-4.55);
        player.resetMovement();

        camera.layers.set(0);
        camera.fov=65;
        camera.lookAt(-1.65,5.35,-7);
        camera.updateProjectionMatrix();

        renderer.domElement.style.filter='none';
        renderer.shadowMap.enabled=true;
        renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));

        player.controls.enabled=true;
        player.controls.pointerSpeed=1;
        player.setDistress(0);

        sound.setDistress(0);
        sound.setCabinLevel(1);
        sound.setAtticMode(false);

        objective.hidden=true;
        crosshair.hidden=!player.controls.isLocked;

        menu.hidden=player.controls.isLocked;
        start.textContent='RESUME GAME';
    }

    function prepareHospital(){
    if(hospitalSequence)return;
    try {
        hospitalSequence=createHospitalSequence({
            renderer,
            camera,
            bedroom:scene,
            onComplete:endAwakeningSequence
        });

        console.log('[Hospital] Background preload started');

    } catch(error) {
        console.error('[Hospital] Preparation failed:',error);
    }
}

    function beginHospital(){
        prepareHospital();

        if(hospitalLoading || hospitalSequence?.active || hospitalFinished)return;

        hospitalLoading=true;
         controlsLocked=true;
         document.body.dataset.hospitalSequence='true';
         console.log('[Hospital] controlsLocked = true');

        player.resetMovement();
        player.controls.enabled=false;
        player.controls.pointerSpeed=0;

        objective.hidden=true;
        crosshair.hidden=true;
        menu.hidden=true;

        opening.pause();
        sound.muteChristmas(true);
        sound.pauseScore(true);
        sound.setMemoryMix(0);
        sound.setCabinLevel(0);

        const transition=document.createElement('div');
        transition.style.cssText=
            'position:fixed;inset:0;background:black;z-index:900;pointer-events:none';
        document.body.appendChild(transition);

        christmasEveMemory.release();

        player.placeUpstairs(-2.65,-4.55);
        attic.hide();

        camera.layers.set(0);
        renderer.shadowMap.enabled=false;
        renderer.setPixelRatio(1);
        renderer.domElement.style.filter='none';

        

        if(!hospitalSequence){
    console.error('[Hospital] Sequence unavailable');
    transition.remove();
    
console.error('[Hospital] Sequence aborted. Reload required.');

    return;
}

hospitalSequence.begin().then(()=>{
            hospitalLoading=false;
            transition.remove();
        }).catch(error=>{
            console.error('Hospital loading failed:',error);
            transition.remove(); hospitalSequence?.dispose?.(); 
console.error('[Hospital] Sequence aborted. Reload required.');

            transition.style.color='white';
        });
    }

    window.addEventListener(
        'historical-memory-complete',
        beginHospital
    );

    const hospitalTest=import.meta.env.DEV &&
        new URLSearchParams(location.search).has('hospitalTest');

    if(hospitalTest){
        start.textContent='PREVIEW HOSPITAL TRANSITION';

        start.addEventListener('click',event=>{
            event.stopImmediatePropagation();

            if(hospitalFinished){
                player.controls.lock();
                return;
            }

            player.controls.lock();
            beginHospital();
        },true);
    }

    function beginChristmasEve(){sound.muteChristmas(true);
    affairMemory.release();
    pastChristmas.release();
    opening.pause();
    christmasEveMemory.begin();
}

window.addEventListener(
    'affair-memory-complete',beginChristmasEve
);

if(import.meta.env.DEV &&
    new URLSearchParams(location.search).has('christmas2025')){
    start.textContent='PREVIEW CHRISTMAS 2025';
    start.addEventListener('click',event=>{
        event.stopImmediatePropagation();
        menu.hidden=true;
        player.controls.lock();
        sound.start();
        beginChristmasEve();
    },true);
}

const pastChristmasPreview=import.meta.env.DEV &&
    new URLSearchParams(location.search).has('pastChristmas');

window.addEventListener('origin-wedding-complete',()=>{
    opening.pause();
    sound.setMemoryMix(0);
    sound.setCabinLevel(0);
    pastChristmas.begin();
});

if(pastChristmasPreview){
    start.textContent='PREVIEW CHRISTMAS 2024';

    start.addEventListener('click',event=>{
        event.stopImmediatePropagation();
        menu.hidden=true;
        player.controls.lock();
        pastChristmas.begin();
    },true);
}


window.addEventListener('avani-collapsed',()=>{

    setTimeout(()=>{

        originMemory.begin();
        avaniBreakdown.revealMemory();

    },3000);

});

const avaniBreakdown=createAvaniBreakdown({
    camera,player,renderer,
    tearEffect,objective,crosshair
});

window.addEventListener(
    'avani-affair-shock',
    ()=>avaniBreakdown.begin()
);

window.addEventListener(
    'dev-affair-revealed',
    ()=>avaniBreakdown.returnInside()
);

const devConfrontation=createDevConfrontation({
    cast,camera,player,objective
});

window.addEventListener(
    'panic-escape-complete',
    ()=>devConfrontation.begin()
);

if(argumentPreview){
    start.textContent='PREVIEW ARGUMENT';

    start.addEventListener('click',event=>{
        event.stopImmediatePropagation();

        menu.hidden=true;
        sound.start();
        player.controls.lock();

        if(new URLSearchParams(location.search).get('kabirMemory')==='1'){
            opening.pause();
            sound.setMemoryMix(0);
            sound.setCabinLevel(0);


            if(new URLSearchParams(location.search)
                .has('devTest')){

                if(new URLSearchParams(location.search).has('weddingTest')){
        originMemory.begin();
        return;
    }

    function startDevCheckpoint(){

                    if(!argumentChoreography
                        .restoreConfessionCheckpoint()){

                        requestAnimationFrame(
                            startDevCheckpoint
                        );

                        return;
                    }

                    camera.position.set(.15,1.65,12.5);
                    camera.lookAt(.15,1.55,20);

                    player.resetMovement?.();

                    sound.setMemoryMix(0);
                    sound.setCabinLevel(1);

                    objective.hidden=true;

                    panicEscape.begin();
                }

                startDevCheckpoint();

                return;
            }

            function startMemoryCheckpoint(){

                if(!argumentChoreography.restoreConfessionCheckpoint()){
                    requestAnimationFrame(startMemoryCheckpoint);
                    return;
                }

                player.resetMovement?.();
                kabirMemory.begin();
            }

            startMemoryCheckpoint();

        }else{
            postDiaryCinematic.begin();
        }
    },true);
}

let atticPreviewStarted=false;
let atticUnlocked=atticPreview || oldJournalPreview;
let atticEntered=false;

window.addEventListener('attic-unlocked',()=>{

    atticUnlocked=true;

    objective.textContent='Find the attic';
    objective.hidden=false;

});

if(atticPreview){
    start.textContent='EXPLORE ATTIC';
}

window.addEventListener('keydown',event=>{

    if(christmasEveMemory.active){

        if(player.inAttic && event.code==='KeyE' &&
            !event.repeat && player.controls.isLocked){

            const trunks=attic.root.children.filter(
                o=>o.name==='historical-storage-trunk'
            );

            const ray=new THREE.Raycaster();
            ray.setFromCamera({x:0,y:0},camera);

            const hits=ray.intersectObjects(trunks,true);

            if(hits.length && hits[0].distance<2.5){
                let trunk=hits[0].object;

                while(trunk && !trunk.userData.lid)
                    trunk=trunk.parent;

                if(trunk){
                    trunk.userData.opened=true;

                    if(!trunk.userData.memoryPlayed){
                        trunk.userData.memoryPlayed=true;

                        const inspection=document.createElement('div');

                        inspection.style.cssText=`
                            position:fixed;
                            bottom:22%;
                            left:50%;
                            transform:translateX(-50%);
                            background:rgba(12,10,8,.85);
                            border:1px solid #82715b;
                            padding:14px 28px;
                            color:#eee3d3;
                            font:18px Georgia;
                            text-align:center;
                            white-space:pre-line;
                            pointer-events:none;
                            z-index:9998;
                        `;

                        inspection.textContent=
                            'Hand saw\nGarbage-bag rolls';

                        document.body.appendChild(inspection);

                        setTimeout(()=>{
                            inspection.remove();
                        },4800);


                        setTimeout(()=>{
                            const fade=document.createElement('div');

                            fade.style.cssText=`
                                position:fixed;
                                inset:0;
                                background:black;
                                color:#d6d0c8;
                                display:flex;
                                align-items:center;
                                justify-content:center;
                                text-align:center;
                                font:22px Georgia;
                                z-index:9999;
                                opacity:0;
                                transition:opacity 1.8s;
                                pointer-events:none;
                            `;

                            fade.textContent=
                                'Clean up the mess. Incinerate.';

                            document.body.appendChild(fade);

                            player.resetMovement();
                            player.pointerSpeed=0;

                            requestAnimationFrame(()=>{
                                requestAnimationFrame(()=>{
                                    fade.style.opacity=1;
                                });
                            });

                            setTimeout(()=>{
                                fade.style.opacity=0;

                                setTimeout(()=>{
                                    fade.remove();
                                    window.dispatchEvent(
                                        new Event('historical-diary-cinematic')
                                    );
                                },1800);
                            },6500);

                        },3000);
                    }

                    event.preventDefault();
                    event.stopImmediatePropagation();
                    return;
                }
            }
        }


        if(event.repeat ||
            !player.controls.isLocked)return;

        let handled=false;

        if(event.code==='KeyE' && !objective.hidden)
            handled=atticHatch.interact();

        if(event.code==='KeyF')
            handled=atticHatch.close();

        if(handled){
            event.preventDefault();
            event.stopImmediatePropagation();
        }

        return;
    }



    if(event.repeat ||
        !atticUnlocked ||
        !player.controls.isLocked)return;

    if(atticKabir.active)return;
    let handled=false;

    if(event.code==='KeyE'){

        handled=burnedDiary.interact() || (!burnedDiary.collected && atticInvestigation.interact())
            || ((!burnedDiary.collected || player.inAttic)
                && atticHatch.interact());
    }

    if(event.code==='KeyF'){
        handled=atticHatch.close();
    }

    if(handled){
        event.preventDefault();
        event.stopImmediatePropagation();
    }

},true);



const burnedPreview=import.meta.env.DEV &&
    new URLSearchParams(location.search)
        .get('burned')==='1';

if(burnedPreview){
    start.textContent='PLAY BURNT JOURNAL';
}


const explorePreview=import.meta.env.DEV &&
    new URLSearchParams(location.search)
        .get('explore')==='1';

let exploreStarted=false;
let exploreDinnerStarted=false;

if(explorePreview){
    start.textContent='EXPLORE BEFORE CHRISTMAS';
}

window.addEventListener('keydown',e=>{
    if(!explorePreview ||
       !exploreStarted ||
       exploreDinnerStarted ||
       e.code!=='KeyT' ||
       e.repeat ||
       !player.controls.isLocked)return;

    const tray=scene.getObjectByName(
        'Vintage refrigerator'
    )?.userData.celebration;

    if(!cast.characters.isha ||
       !cast.characters.dev ||
       !cast.characters.kabir ||
       !tray?.ready){
        console.log('Dinner assets still loading');
        return;
    }

    exploreDinnerStarted=true;
    player.resetMovement();
    celebration.beginToast();
});

start.addEventListener('click', () => {
        if(hospitalFinished){
            player.controls.lock();
            return;
        }

        if(hospitalLoading || hospitalSequence?.active)return;

    if(explorePreview){
        if(!exploreStarted){
            exploreStarted=true;

            for(const id of ['arrival','gift','scarf','memory']){
                storyEngine.advance(id);
            }

            storyEngine.collect('scarf');
            storyEngine.collect('photo');

            christmasStarted=true;

            camera.position.set(-1.5,1.7,3.1);
            camera.lookAt(-3.45,1.15,1.65);

            player.controls.enabled=true;
            player.resetMovement();

            objective.textContent=
                'Explore the cabin - Press T to celebrate Christmas';

            cakeMemory.preload();
        }

        sound.start();
        player.controls.lock();
        return;
    }


    if(burnedPreview){
        burnedDiary.recoverForPreview();
        player.placeUpstairs(-2.4,-4.4);
        camera.lookAt(-2.4,4.5,-5.5);
        player.resetMovement();
        menu.hidden=true;
        sound.start();
        burnedJournalReader.open();
        return;
    }


    if(journalPreview){

        if(!journalPreviewStarted){

            journalPreviewStarted=true;

            for(const clue of [
                'scarf',
                'photo',
                'asked',
                'cafe-memory'
            ]){
                storyEngine.collect(clue);
            }

            player.placeUpstairs(-2.10,-4.5);
            camera.rotation.set(0,0,0);

            objective.textContent=
                'Go upstairs and write in your journal';

            objective.hidden=false;
        }

        menu.hidden=true;
        crosshair.hidden=false;
        sound.start();
        player.controls.lock();

        return;
    }


    if (atticPreview && !continuationStarted) {
        attic.show();

        if (!atticPreviewStarted) {
            atticPreviewStarted=true;
            player.placeAttic(0, -1.52);
            camera.rotation.set(0, 3.14159265, 0);
        }

        menu.hidden = true;
        objective.textContent = 'Explore the attic';
        objective.hidden = false;
        crosshair.hidden = false;

        sound.start();
        player.controls.lock();
        return;
    }

    if(jittersTest){
        if(storyEngine.stage==='arrival'){
            for(const id of ['arrival','gift','scarf','memory'])storyEngine.advance(id);
            storyEngine.collect('scarf');
            storyEngine.collect('photo');
            distressConversationPlayed=true;
            player.resetMovement();
            camera.position.set(4.85,1.7,5.65);
            camera.lookAt(4.85,3.35,2.0);
            medicationDistress.start();
        }
        sound.start();
        player.controls.lock();
        return;
    }
    if(cakeMemory.active || loadingDinner || celebration.seated || (christmasStarted&&!postMedication.active)){
        sound.start();player.controls.lock();return;
    }
    if(dinnerTest || cakePreview){
        sound.start();player.controls.lock();loadingDinner=true;
        cakeMemory.preload();
        const since=performance.now();
        function startAtDinner(){
            const tray=scene.getObjectByName('Vintage refrigerator')?.userData.celebration;
            if(!cast.characters.isha || !cast.characters.dev || !cast.characters.kabir || !tray?.ready){
                if(performance.now()-since<18000){requestAnimationFrame(startAtDinner);return}
                loadingDinner=false;player.controls.unlock();menu.hidden=false;
                menu.querySelector('.controls').textContent='Dinner assets did not load. Check the character and cake files.';
                return;
            }
            if(!player.controls.isLocked && performance.now()-since<1800){
                requestAnimationFrame(startAtDinner);
                return;
            }
            loadingDinner=false;
            if(!player.controls.isLocked){
                menu.hidden=false;
                if(beforeFridgePreview)menu.querySelector('.controls').textContent='Click PLAY CELEBRATION to enable mouse control.';
                return;
            }
            menu.hidden=true;
            if(dinnerTest){
                for(const id of ['arrival','gift','scarf','memory'])storyEngine.advance(id);
                storyEngine.collect('scarf');storyEngine.collect('photo');
                christmasStarted=true;
                if(beforeFridgePreview)celebration.beginBeforeFridge();
                else celebration.beginToast();
            }else{
                cast.seatKabir();cast.seatDev();cast.seatIsha();tray.serveCake();
                cakeMemory.begin();
            }
        }
        requestAnimationFrame(startAtDinner);
        return;
    }
    if (bedsideCheck) {
        if (storyEngine.stage === 'arrival') {
            for (const id of ['arrival','gift','scarf','memory']) storyEngine.advance(id);
            storyEngine.collect('scarf');
            storyEngine.collect('photo');
            distressConversationPlayed = true;
            const tray = medicationProps.tray.position;
            player.placeUpstairs(tray.x + .89, tray.z + .07);
            camera.lookAt(tray.x, tray.y + .075, tray.z);
            medicationDistress.start();
        }
        sound.start();
        player.controls.lock();
        return;
    }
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
        menu.querySelector('.controls').textContent = 'WASD Ã‚Â· Mouse Ã‚Â· E to interact Ã‚Â· ESC to pause';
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
    if (!photoTest && !atticPreview && !player.inAttic) opening.resume();
    player.controls.lock();
});

player.controls.addEventListener('lock', () => {
            if(controlsLocked || hospitalFinished){
                menu.hidden=true;
                objective.hidden=true;
                crosshair.hidden=controlsLocked;
                return;
            }

    if(cakeMemory.active||loadingDinner||celebration.seated){
        menu.hidden=true;objective.hidden=crosshair.hidden=true;return;
    }


    menu.hidden = true;
    if (!photoTest && !atticPreview && !player.inAttic) opening.resume();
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
    start.textContent = cakePreview&&!cakeMemory.active?'REPLAY CAFÃƒâ€°':'RESUME GAME';
});

window.addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
});

const storagePhysics=createStoragePhysics(
    scene,camera,player,
    ()=>!dialogue.active &&
        !giftInteraction.active &&
        !journal.active &&
        !investigation.active &&
        !fracturedMemory.active &&
        !finalMemory.active &&
        !epilogue.active,
    playerColliders
);

const medicationProps = createMedicationProps(scene);

const medicationDistress = createMedicationDistress(renderer, player);

let distressConversationTime=0;
let distressConversationPlayed=false;

const distressSubtitle=document.createElement('div');
    watchAvani(distressSubtitle,'distress');

distressSubtitle.style.cssText=`
    position:fixed;
    bottom:10%;
    left:10%;
    width:80%;
    text-align:center;
    color:#fff0df;
    font:22px Georgia;
    text-shadow:0 2px 8px black;
    pointer-events:none;
    z-index:90;
`;

distressSubtitle.hidden=true;
document.body.appendChild(distressSubtitle);
    watchVoice(distressSubtitle, false);

function updateDistressConversation(dt){
    if(distressConversationPlayed)return false;

    if(!player.controls.isLocked)return true;

    distressConversationTime += avaniStep('distress', distressConversationTime, dt, [13.5]);
    player.resetMovement();

    distressSubtitle.hidden=false;

    if(distressConversationTime<2.5){
        distressSubtitle.hidden=true;
    }else if(distressConversationTime<5.5){
        cast.setAttention('kabir','avani');
        distressSubtitle.textContent=
            "Kabir: Avani, what happened?";
    }else if(distressConversationTime<8){
        cast.setAttention('isha','avani');
        distressSubtitle.textContent=
            "Isha: Are you okay?";
    }else if(distressConversationTime<10.5){
        cast.setAttention('dev','avani');
        distressSubtitle.textContent=
            "Dev: What's wrong?";
    }else if(distressConversationTime<13.5){
        cast.setAttention('avani','avani');
        distressSubtitle.textContent=
            "Avani: I don't feel good.";
    }else{
        distressSubtitle.hidden=true;
        distressConversationPlayed=true;
        cast.clearAttention();
        return false;
    }

    return true;
}



const medicationInteraction = createMedicationInteraction({
    onTaken: startBedroom,
    props: medicationProps,
    camera,
    player,
    story: storyEngine,
    distress: medicationDistress,
    canInteract: () =>
        !dialogue.active &&
        !giftInteraction.active &&
        !childhood.active &&
        !journal.active &&
        !investigation.active &&
        !fracturedMemory.active &&
        !finalMemory.active &&
        !epilogue.active
});



let christmasStarted = false;

let introMix=1;
player.controls.addEventListener('unlock', () => sound.pauseScore(true));
player.controls.addEventListener('lock', () => sound.pauseScore(false));
function startBedroom() {
    if (christmasStarted) return;
    christmasStarted = true;
    postMedication.begin();
    objective.hidden = crosshair.hidden = true;
    document.querySelector('#interaction').hidden = true;
    cast.clearAttention?.();
    player.setDistress(0);
    avani.setDistress?.(0);
    sound.setDistress?.(0);
}

// Apply tremor to the render camera only, never to movement or raycasts.
const tremorCamera=camera.clone(false);
const calmMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
let tremorClock=0;
function distressView(view,dt){
    if(medicationDistress.phase!=='distress'||!player.controls.isLocked||
       journal.active||postMedication.active||calmMotion.matches)return view;
    const a=medicationDistress.intensity;
    if(a<=0)return view;
    tremorClock+=dt;
    const t=tremorClock, wave=Math.sin;
    const pulse=a*(.74+.26*wave(t*3.1));
    tremorCamera.position.copy(view.position);
    tremorCamera.quaternion.copy(view.quaternion);
    tremorCamera.layers.mask=view.layers.mask;
    tremorCamera.near=view.near;
    tremorCamera.far=view.far;
    tremorCamera.fov=view.fov;
    tremorCamera.aspect=view.aspect;
    tremorCamera.projectionMatrix.copy(view.projectionMatrix);
    tremorCamera.projectionMatrixInverse.copy(view.projectionMatrixInverse);
    tremorCamera.rotateZ(a*.024*wave(2.75*t)+pulse*.004*wave(35*t));
    tremorCamera.rotateX(a*.009*wave(4.1*t)+pulse*(.006*wave(43*t)+.002*wave(57*t)));
    tremorCamera.rotateY(a*.014*wave(2.32*t)+pulse*.005*wave(33*t+.7));
    tremorCamera.updateMatrixWorld(true);
    return tremorCamera;
}
let previous = performance.now();


let atticRenderMode=false;


let perfFrames=0;
let perfLast=performance.now();

const perfPanel=document.createElement('div');

perfPanel.style.cssText=`
    position:fixed;
    top:12px;
    right:12px;
    padding:12px;
    background:rgba(0,0,0,.8);
    color:#9effa8;
    font:12px monospace;
    white-space:pre;
    z-index:9999;
    pointer-events:none;
`;


if (new URLSearchParams(location.search).get('debug') === '1') {
    document.body.appendChild(perfPanel);
}


renderer.setAnimationLoop((now) => {

    perfFrames++;

    if(now-perfLast>=1000){

        const fps=Math.round(
            perfFrames*1000/(now-perfLast)
        );

        let lights=0;
        let meshes=0;

        scene.traverseVisible(obj=>{
            if(obj.isLight)lights++;
            if(obj.isMesh)meshes++;
        });

        perfPanel.textContent=[
            'FPS: '+fps,
            'Draw calls: '+renderer.info.render.calls,
            'Triangles: '+renderer.info.render.triangles,
            'Visible meshes: '+meshes,
            'Lights: '+lights,
            'Textures: '+renderer.info.memory.textures,
            'Geometries: '+renderer.info.memory.geometries,
            'Pixel ratio: '+renderer.getPixelRatio()
        ].join('\n');

        perfFrames=0;
        perfLast=now;
    }



    const currentlyInAttic=attic.root.visible;

    sound.setAtticMode(player.inAttic);

    // Keep attic lighting restricted to the attic.
    if(player.inAttic){
        if(!attic.root.visible)attic.show();
    }else if(!atticHatch.climbing){
        if(attic.root.visible)attic.hide();
    }

    opening.setAtticMuted(player.inAttic);




    if(currentlyInAttic!==atticRenderMode){

        atticRenderMode=currentlyInAttic;

        renderer.setPixelRatio(
            currentlyInAttic
                ? Math.min(devicePixelRatio,1)
                : Math.min(devicePixelRatio,1.5)
        );

        renderer.shadowMap.enabled=!currentlyInAttic;
        renderer.shadowMap.needsUpdate=true;
    }


    const elapsed = Math.max(.0001, (now - previous) / 1000);
    const dt = Math.min(elapsed, .05);
    previous = now;

    if(controlsLocked){
            player.controls.enabled=false;
            player.controls.pointerSpeed=0;
            player.resetMovement();

            objective.hidden=true;
            crosshair.hidden=true;
            menu.hidden=true;

            if(!hospitalLoading && hospitalSequence?.active){
                hospitalSequence.update(now);
            }
            return;
        }

        if(hospitalLoading)return;

    if(hospitalSequence?.active){
        hospitalSequence.update(now);
        return;
    }

    
if(hospitalFinished){

    // Keep the final bedroom and endings private.
    for(const [name, character] of Object.entries(cast.characters)){
        if(character && name.toLowerCase() !== 'avani'){
            character.visible = false;
        }
    }

    epilogue.update(dt);

    if(player.controls.isLocked && !epilogue.active){
        player.update(dt);
    }


        rooms.update(dt);
        upstairs.update(dt);
        exterior.update(dt);
        details.update(dt,now);
        windows.update(dt,now);
        drapes.update(now);

        
renderer.render(
    scene,
    confession.active
        ? confession.update(dt)
        : silence.active
        ? silence.update(dt)
        : fugitive.active
        ? fugitive.update(dt)
        : finalBedroom.active
        ? finalBedroom.update(dt)
        : camera
);

return;
}


    if(christmasEveMemory.active){

        atticHatch.update(dt);

        if(player.inAttic){
            if(!attic.root.visible)attic.show();

            attic.root.visible=true;
            attic.root.updateMatrixWorld(true);
            renderer.shadowMap.enabled=false;

            attic.update(dt);
        }else if(!atticHatch.climbing){
            if(attic.root.visible)attic.hide();
            renderer.shadowMap.enabled=true;
        }

        cast.tickKabirScript(dt);
        details.update(dt,now);
        windows.update(dt,now);
        drapes.update(now);

        if(!atticHatch.climbing)
            christmasEveMemory.update(dt);

        const historicalBurnedDiary=
            attic.root.getObjectByName(
                'avani-burned-diary'
            );

        if(historicalBurnedDiary){
            historicalBurnedDiary.visible=false;
        }



        // Synchronize room visibility after cinematic cuts.
        if(player.inAttic){
            if(!attic.root.visible)attic.show();
            attic.root.updateMatrixWorld(true);
            renderer.shadowMap.enabled=false;
        }else if(!atticHatch.climbing){
            if(attic.root.visible)attic.hide();
            renderer.shadowMap.enabled=true;
        }



        const historicalHatchPrompt=atticHatch.prompt();

        if(historicalHatchPrompt &&
            !objective.hidden){

            objective.textContent=historicalHatchPrompt;
        }


        if(player.inAttic){
            const trunks=attic.root.children.filter(
                o=>o.name==='historical-storage-trunk'
            );

            const ray=new THREE.Raycaster();
            ray.setFromCamera({x:0,y:0},camera);
            const hits=ray.intersectObjects(trunks,true);

            for(const trunk of trunks){
                if(trunk.userData.opened){
                    const lid=trunk.userData.lid;
                    lid.rotation.x=THREE.MathUtils.lerp(
                        lid.rotation.x,-1.85,
                        Math.min(1,dt*3)
                    );
                }
            }

            if(hits.length && hits[0].distance<2.5){
                let trunk=hits[0].object;
                while(trunk && !trunk.userData.lid)
                    trunk=trunk.parent;

                if(trunk){
                    objective.textContent=trunk.userData.opened
                        ? 'Inspect the storage box'
                        : 'Press E to open storage box';
                }
            }
        }

        exterior.update(dt);
        renderer.render(scene,camera);
        return;
    }

    if(affairMemory.active){
        affairMemory.render(dt);
        return;
    }

    if(pastChristmas.active){
        details.update(dt,now);
        windows.update(dt,now);
        drapes.update(now);
        pastChristmas.update(dt);
        renderer.render(scene,camera);
        return;
    }

    if(cakeMemory.active){cakeMemory.render(elapsed);return}
    if(loadingDinner){cast.update(dt,true);renderer.render(scene,camera);return}


    if (medicationDistress.active || postMedication.active) {
        introMix=Math.max(0,introMix-dt*3);
        opening.setMemoryMix(introMix);
    } else if (christmasStarted && introMix<1) {
        introMix=Math.min(1,introMix+dt*.35);
        opening.setMemoryMix(introMix);
    }
    if (!postMedication.active && !christmasStarted &&
        (medicationInteraction.active || (medicationDistress.active && distressConversationPlayed))) {
        medicationInteraction.update(elapsed);
    }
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

    // Continue the old journal chapter downstairs.


    if(!continuationStarted && burnedDiary.collected && !player.inAttic &&
        !atticHatch.climbing){

        if(burnedJournalReader.completed){
            objective.hidden=true;

            if(player.controls.isLocked){
                player.update(dt);
            }

            rooms.update(dt);
            upstairs.update(dt);
            windows.update(dt,now);
            drapes.update(now);
            details.update(dt,now);

            renderer.render(scene,camera);
            return;
        }

        if(burnedJournalReader.active){
            burnedJournalReader.update(dt);
            objective.hidden=true;
            crosshair.hidden=true;
            renderer.render(scene,camera);
            return;
        }

        const inBedroom =
        camera.position.y > 4.5 &&
        camera.position.y < 7.2 &&
        camera.position.x < -.15 &&
        camera.position.x > -6 &&
        camera.position.z < -3.45 &&
        camera.position.z > -7;

        if(inBedroom){
        console.log('[STORY] Opening recovered journal');
        player.resetMovement();
        objective.hidden=true;
        crosshair.hidden=true;
            burnedJournalReader.open();
            renderer.render(scene,camera);
            return;
        }


        if(player.controls.isLocked){
            player.update(dt);

            rooms.update(dt);
            upstairs.update(dt);
            windows.update(dt,now);
            drapes.update(now);
            details.update(dt,now);

            objective.textContent='Return to your bedroom';
            objective.hidden=false;
        }

        renderer.render(scene,camera);
        return;
    }



    if (atticPreview && !continuationStarted) {
        if(player.controls.isLocked){
            if(!atticHatch.climbing &&
        !atticKabir.active &&
        !atticInvestigation.active)player.update(dt);
            atticHatch.update(dt);
            if(!burnedDiary.collected) atticInvestigation.update(dt);
        atticKabir.update(dt);
        burnedDiary.update(dt);

            attic.update(dt);

            if(!player.inAttic && !atticHatch.climbing){
                rooms.update(dt);
                upstairs.update(dt);
                windows.update(dt,now);
                drapes.update(now);
                details.update(dt,now);
            }

            objective.textContent=
                (burnedDiary.collected && !player.inAttic
                    ? 'Return to your bedroom' : '') ||

(burnedDiary.collected && atticHatch.prompt()) ||
                    burnedDiary.prompt() ||
                    (!burnedDiary.collected && atticInvestigation.prompt()) ||
                    atticHatch.prompt() ||

                (player.inAttic
                    ? 'Explore the attic'
                    : 'Explore the upstairs corridor');
        }
        renderer.render(scene, camera);
        return;
    }


    if(atticUnlocked && !continuationStarted){

        atticHatch.update(dt);
        if(!burnedDiary.collected) atticInvestigation.update(dt);
        atticKabir.update(dt);
        burnedDiary.update(dt);

        if(player.inAttic){

            if(!atticEntered){
                atticEntered=true;
                objective.textContent='Explore the attic';
                objective.hidden=false;
            }

            if(player.controls.isLocked &&
                !atticHatch.climbing &&
                !atticKabir.active &&
                !atticInvestigation.active){

                player.update(dt);
            }

            attic.update(dt);

            if(!atticInvestigation.active){

                objective.textContent=
                    (burnedDiary.collected && atticHatch.prompt()) ||
                    burnedDiary.prompt() ||
                    (!burnedDiary.collected && atticInvestigation.prompt()) ||
                    atticHatch.prompt() ||
                    'Explore the attic';
            }

            renderer.render(scene,camera);
            return;
        }

        if(atticHatch.climbing){
            renderer.render(scene,camera);
            return;
        }

        if(atticEntered){
            atticEntered=false;
            attic.hide();
            objective.textContent='Explore the cabin';
        }

        const hatchPrompt=atticHatch.prompt();

        if(hatchPrompt){
            objective.textContent=hatchPrompt;
        }
    }



    if(argumentPreview || continuationStarted){


if(kabirMemory.active){

    if(argumentChoreography.stage==='kabir-confession-complete'){
        argumentChoreography.update(dt,false);
    }


            if(!kabirMemory.update(dt)){
                renderer.render(scene,camera);
            }

            return;
        }

        details.update(dt,now);
        windows.update(dt,now);
        drapes.update(now);

        if(originMemory.active){
            originMemory.update(dt);
            return;
        }

        if(panicEscape.active || panicEscape.finished){

            if(player.controls.isLocked){


                if(!devConfrontation.conversationActive &&
       !avaniBreakdown.movementLocked){
        player.update(dt);
    }
                avani.update(dt);
                argumentChoreography.update(dt,false);


                rooms.update(dt);
                exterior.update(dt);
                footprints.update();

                panicEscape.update(dt);
    devConfrontation.update(dt);
    avaniBreakdown.update(dt);
            }

            tearEffect.render(scene,camera,dt);
            return;
        }



        if(postDiaryCinematic.active ||
           postDiaryCinematic.finished){

            argumentChoreography.update(
                dt,postDiaryCinematic.active
            );
        }

        if(postDiaryCinematic.active){
            tearEffect.render(
                scene,postDiaryCinematic.update(dt),dt
            );
        }else{
            if(player.controls.isLocked &&
                postDiaryCinematic.finished &&
                !argumentChoreography.conversationActive){
                player.update(dt);
                avani.update(dt);
                rooms.update(dt);
                exterior.update(dt);
                footprints.update();
            }
            tearEffect.render(scene,camera,dt);
        }
        return;
    }

    if(burnedPreview && burnedJournalReader.active){
        burnedJournalReader.update(dt);
        menu.hidden=true;
        objective.hidden=true;
        crosshair.hidden=true;
        renderer.render(scene,camera);
        return;
    }

    if (!(medicationDistress.active && !distressConversationPlayed) && !celebration.seated && !medicationInteraction.active && !dialogue.active && !giftInteraction.active && !journal.active && !investigation.active && !fracturedMemory.active && !finalMemory.active && !epilogue.active && !washroomEncounter.active) player.update(dt);
    washroomEncounter.update(dt);
    avani.update(dt);
    dialogue.update();
    giftInteraction.update();
    if (!christmasStarted && !medicationTest) investigation.update();
    if (
        !christmasStarted && !medicationTest && storyEngine.stage === 'investigation' &&
        storyEngine.hasEvidence('photo') &&
        !investigation.active &&
        !childhood.active &&
        !journal.active &&
        !memoryTest &&
        !endingsTest &&
        player.controls.isLocked &&
        medicationDistress.phase === 'idle'
    ) {
        medicationDistress.start();
    }

    if (medicationDistress.active) {
        medicationDistress.update(dt);
        sound.setDistress(medicationDistress.intensity);
        player.setDistress(medicationDistress.intensity);
        const concernScene=updateDistressConversation(dt);
        if (postMedication.active) {
            renderer.render(scene,camera);
            return;
        }


        avani.setDistress?.(medicationDistress.intensity);


        objective.textContent = concernScene
            ? 'Something feels wrong...'
            : medicationDistress.phase === 'recovery' ? '' : medicationDistress.intensity < 0.4
            ? 'Something feels wrong...'
            : 'Find your medication upstairs';
    } else if (medicationDistress.phase === 'idle') {
        if (!christmasStarted && !medicationTest) psychology.update(dt);
    } else {
        if (postMedication.active) {
            renderer.render(scene,camera);
            return;
        }
        player.setDistress(0);
        avani.setDistress?.(0);
        sound.setDistress?.(0);
    }
    if (!christmasStarted && !medicationTest && !medicationDistress.active) {
        fracturedMemory.update(dt);
    }
    if (!christmasStarted && !medicationTest) {
        finalMemory.update(dt);
        epilogue.update(dt);
    }
    footprints.update();
    cast.update(dt, dialogue.active || giftInteraction.active || journal.active || investigation.active || fracturedMemory.active || finalMemory.active || epilogue.active || !player.controls.isLocked);
    rooms.update(dt);
    if(!storyEngine.hasEvidence('cafe-memory'))celebration.update(dt);
    if(celebration.seated)cakeMemory.preload();
    if(celebration.atCakeCut){
        celebration.hideForCake();cakeMemory.begin();cakeMemory.render(0);return;
    }
    storagePhysics.update(dt);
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
        confession.active
            ? confession.update(dt)
            : silence.active
            ? silence.update(dt)
            : fugitive.active
            ? fugitive.update(dt)
            : finalBedroom.active
            ? finalBedroom.update(dt)
            : distressView(celebration.getCamera(dt,perspective.update(dt)),dt)
    );
});


window.addEventListener('panic-return-start',()=>{

    tearEffect.startTearEffect({
        intensity:.92,
        duration:Infinity
    });

    objective.hidden=true;
    crosshair.hidden=true;

});


window.addEventListener(
    'dev-open-front-door',
    ()=>exterior.setDoorForCapture(true)
);


installAWSHints(storyEngine, () =>
    player.controls.isLocked &&
    player.controls.enabled !== false &&
    !objective.hidden &&
    !crosshair.hidden &&
    !opening.active &&
    !dialogue.active &&
    !giftInteraction.active &&
    !journal.active &&
    !childhood.active &&
    !cakeMemory.active &&
    !celebration.seated &&
    !loadingDinner &&
    !medicationDistress.active &&
    !medicationInteraction.active &&
    !postMedication.active &&
    !washroomEncounter.active &&
    !atticKabir.active &&
    !atticInvestigation.active &&
    !burnedJournalReader.active &&
    !postDiaryCinematic.active &&
    !kabirMemory.active &&
    !originMemory.active &&
    !panicEscape.active &&
    !investigation.active &&
    !fracturedMemory.active &&
    !finalMemory.active &&
    !epilogue.active
);
