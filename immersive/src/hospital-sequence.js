import {
    startHospitalSound,
    preloadHospitalSound
} from './hospital-sound-stage5.js';

import {
    createHospitalClosingFX,
    createBedroomEndingFX
} from './hospital-ending-fx.js';

import {
    prepareHospitalActor,
    restoreHospitalActor,
    updateHospitalActor,
    createHospitalCharacterLighting,
    hospitalRefocus,
    hospitalCameraDrift
} from './hospital-character-fx.js';
import {installHospitalAudioDebug} from './hospital-audio-debug.js';
import {createAwakeningFX} from './hospital-awakening-fx.js';
import {buildExterior} from './exterior.js';
import {buildCabinRooms} from './rooms.js';
import {buildLongPlankFloors} from './floors.js';
import {buildInteriorUpgrade} from './interior-upgrade.js';
import {createCurtains} from './curtains.js';
import {applyCabinMaterials} from './materials.js';
import {buildLibrary} from './library.js';
import {buildAttic} from './attic.js';
import {addDetails} from './details.js';
import {createMedicationProps} from './medication-props.js';
import {createBedroomAwakening} from './hospital-bedroom.js';
import {createHospitalAudio} from './hospital-audio.js';
import {createHospitalEffects} from './hospital-effects.js';
import {buildUpstairs} from './upstairs.js';
import {buildCabin} from './cabin.js';
import {buildRealWindows} from './windows.js';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {buildHospitalRoom} from './hospital-room.js';

export function createHospitalSequence({
        renderer, camera, bedroom, onComplete
    }) {

const scene=new THREE.Scene();
scene.background=new THREE.Color(0xdce3e5);



const hospital=buildHospitalRoom(scene);
const awakening=createBedroomAwakening(camera);
const loader=new GLTFLoader();
const actors=[];
const characterLighting=createHospitalCharacterLighting(scene);

const eye=new THREE.Vector3(0,1.01,.73);


const models=[
    {
        name:'Dev',
        url:new URL('./characters/dev-animated.glb',import.meta.url).href,
        x:-.95,z:-.30
    },
    {
        name:'Kabir',
        url:new URL('./characters/kabir-animated.glb',import.meta.url).href,
        x:0,z:-1.10
    },
    {
        name:'Isha',
        url:new URL('./characters/isha-animated.glb',import.meta.url).href,
        x:.95,z:-.30
    }
];

async function loadActor(data){
    const gltf=await loader.loadAsync(data.url);
    const model=gltf.scene;

    model.updateMatrixWorld(true);

    const bounds=new THREE.Box3().setFromObject(model);
    const height=bounds.max.y-bounds.min.y;
    model.scale.multiplyScalar((data.name==='Isha'?1.67:1.83)/height);

    model.updateMatrixWorld(true);

    const adjusted=new THREE.Box3().setFromObject(model);
    const center=adjusted.getCenter(new THREE.Vector3());
model.position.set(-center.x,-adjusted.min.y,-center.z);
model.traverse(o=>{if(o.isMesh)o.frustumCulled=false;});

    const pivot=new THREE.Group();
    pivot.position.set(data.x,0,data.z);
    pivot.add(model);
    pivot.lookAt(eye.x,0,eye.z);
    scene.add(pivot);

    const mixer=new THREE.AnimationMixer(model);

    const idle=gltf.animations.find(
        a=>a.name===(data.name==='Isha'?'Anrico Standing 11':'Standing 02')
    )||gltf.animations[0];

    if(idle)mixer.clipAction(idle).play();

    const talking=gltf.animations.find(a=>/idle talking/i.test(a.name));
actors.push({pivot,model,mixer,idle,talking,action:idle?mixer.clipAction(idle):null,...data});
prepareHospitalActor(actors[actors.length-1]);
}

const overlay=document.createElement('div');
overlay.style.cssText=
    'position:fixed;inset:0;background:black;pointer-events:none;z-index:950;opacity:1';
document.body.append(overlay);

const subtitle=document.createElement('div');
subtitle.style.cssText=
    'position:fixed;bottom:10%;width:100%;text-align:center;color:white;font:22px Georgia;text-shadow:0 2px 8px black;z-index:960;pointer-events:none';
document.body.append(subtitle);

const vignette=document.createElement('div');
vignette.style.cssText=
    'position:fixed;inset:0;pointer-events:none;z-index:940;background:radial-gradient(ellipse,transparent 35%,rgba(0,0,0,.85) 100%)';
document.body.append(vignette);



const wind=new Audio(new URL(
    '../../web/assets/audio/sfx/winter-wind.mp3',
    import.meta.url
).href);

wind.loop=true;
wind.volume=.12;

let audio;
let hospitalSound=null;

let started=false;
let state='idle';

const states=[
    'eyes_open',
    'hospital_dialogue',
    'eyes_close',
    'blackout',
    'bedroom',
    'done'
];

function advanceState(next){
    if(state===next)return;

    if(states.indexOf(next)!==states.indexOf(state)+1)
        throw new Error('Invalid hospital transition: '+state+' -> '+next);

    state=next;
    console.log('[Hospital] State:',state);
}

let startTime=0;
let last=0;
let lastBeep=-1;
let cut=false;
let spoken=new Set();

function beep(t){
    if(!audio || audio.state!=='running')return;

    const oscillator=audio.createOscillator();
    const gain=audio.createGain();
    const filter=audio.createBiquadFilter();

    oscillator.type='sine';
oscillator.frequency.value=1050;
    filter.type='lowpass';
    filter.frequency.value=THREE.MathUtils.lerp(
        350,12000,Math.min(1,t/6)
    );

    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);

    const now=audio.currentTime;

    const closing=THREE.MathUtils.smoothstep(t,20.6,21.4);
const volume=(t>=10&&t<20.6?.065:.12)*(1-closing);

gain.gain.setValueAtTime(.001,now);
gain.gain.linearRampToValueAtTime(
    Math.max(.001,volume),now+.012
);
    gain.gain.exponentialRampToValueAtTime(.001,now+.18);

    oscillator.start(now);
    oscillator.stop(now+.20);
}

function speak(name){
    if(!window.speechSynthesis)return;

    const u=new SpeechSynthesisUtterance('Are you okay?');
    u.lang='en-IN';
    u.rate=name==='Kabir'?1.03:.88;
    u.pitch=name==='Isha'?1.25:name==='Dev'?.85:.95;
    u.volume=.85;

    speechSynthesis.speak(u);
}

let assetsReady=false;
let disposed=false;

const ready=Promise.allSettled([
    preloadHospitalSound(),
    ...models.map(async data=>{
        try{
            await loadActor(data);
            console.log('[Hospital] Loaded actor:',data.name);
        }catch(error){
            console.warn('[Hospital] Actor failed:',data.name,error);
        }
    })
]).then(results=>{
    for(const result of results){
        if(result.status==='rejected'){
            console.warn('[Hospital] Asset failed:',result.reason);
        }
    }

    assetsReady=true;
    console.log('[Hospital] Asset preparation complete');
});

    overlay.style.display='none';
    vignette.style.display='none';
    subtitle.style.display='none';

    async function begin(){
        if(started || disposed)return;

        overlay.style.display='block';
        overlay.style.background='black';
        overlay.style.opacity=1;

        started=true;

if(!assetsReady){
    console.warn('[Hospital] Waiting for remaining assets');
}

await ready;

    try{
        const warmCamera=camera.clone();
        warmCamera.position.set(-5.05,4.91,-4.55);
        warmCamera.lookAt(-1.65,5.35,-7);

        if(renderer.compileAsync){
            await renderer.compileAsync(
                bedroom,warmCamera
            );
        }

        timing('Bedroom ready');
    }catch(error){
        console.warn(
            '[Hospital] Bedroom precompile:',error
        );
    }

console.log('[Hospital] Cinematic starting');

        vignette.style.display='block';
        subtitle.style.display='block';
    // HOSPITAL_AUDIO_SYNC_V1
        hospitalSound=await startHospitalSound();
         advanceState('eyes_open');
        startTime=performance.now();
        last=startTime;
};


let awakeningFX=null;

let closingFX=null;
let bedroomFX=null;
// FAST_HOSPITAL_HANDOFF_V2
let transitionClock=null;
let bedroomCutTime=null;
let blackoutLogged=false;
let firstFrameLogged=false;

const NEHA_OWNS_FADE=true;

function timing(label){
    console.log(
        '[Hospital timing]',
        label,
        performance.now().toFixed(1)+' ms'
    );
}

function frame(now){

    

    if(!started || !startTime)return;

    const wallTime=(now-startTime)/1000;
    const audioTime=hospitalSound
        ? hospitalSound.elapsed()
        : wallTime;

    if(transitionClock===null && (
        audioTime>=20.6 ||
        (hospitalSound?.context?.state==='suspended'
            && wallTime>=20.72)
    )){
        transitionClock=now;
    }

    const t=transitionClock===null
        ? audioTime
        : 20.6+(now-transitionClock)/1000;

    if(t>=21.4 && !blackoutLogged){
        blackoutLogged=true;
        timing('Blackout start');
    }
    
if(t<0)return;

const boundaries=[
    [6,'hospital_dialogue'],
    [20.6,'eyes_close'],
    [21.4,'blackout'],
    [21.7,'bedroom']
];

for(const [at,next] of boundaries){
    if(t>=at && states.indexOf(next)>states.indexOf(state)){
        advanceState(next);
    }
}

    const dt=Math.max(0,Math.min((now-last)/1000,.05));
    last=now;

    if(t<21.7){
        hospital.update(t);

        for(const a of actors){
            restoreHospitalActor(a);
            a.mixer.update(dt);

            const lean=THREE.MathUtils.smoothstep(t,5,10);

            const head=a.model.getObjectByName('mixamorigHead');
if(head)head.rotation.x=.24+lean*.15;
const neck=a.model.getObjectByName('mixamorigNeck');
if(neck)neck.rotation.x=.08*lean;
            a.pivot.position.y=0;
const speakingAt={Dev:11.4}[a.name];
const speaking=
    (t>=speakingAt && t<speakingAt+1.4) ||
    (a.name==='Isha' && t>=19 && t<20.6);

const clip=speaking && a.talking
    ?a.talking:a.idle;
if(clip){
    const next=a.mixer.clipAction(clip);
    if(next!==a.action){
        next.reset().play();
        a.action?.crossFadeTo(next,.25,false);
        a.action=next;
    }
}
        }

        for(const a of actors)updateHospitalActor(a,t);
        const focus=new THREE.Vector3(0,2.7,.15);

if(t>=2.45)focus.set(0,1.65,-.45);

camera.position.copy(eye);
camera.position.y+=.009*Math.sin(t*2.1);

camera.fov=THREE.MathUtils.lerp(
    72,58,THREE.MathUtils.smoothstep(t,1.8,3.35)
);

if(t>=6&&t<10)camera.fov=43;
if(t>=10)camera.fov=72;

camera.updateProjectionMatrix();

        if(t>=6&&t<7.3)focus.set(-.95,1.65,-.30);
        else if(t>=7.3&&t<8.6)focus.set(0,1.65,-1.10);
        else if(t>=8.6&&t<10)focus.set(.95,1.51,-.30);

        if(t>=10){
    camera.fov=48;

    if(t<11.4){
        focus.set(.95,1.51,-.30);
    }else if(t<12.8){
        focus.set(-.95,1.65,-.30);
    }else if(t<14.2){
        focus.set(0,1.65,-1.10);
    }else if(t<15.8){
        focus.set(-.95,1.65,-.30);
    }else if(t<17.2){
        focus.set(0,1.65,-1.10);
    }else{
        focus.set(.95,1.51,-.30);
    }

    camera.updateProjectionMatrix();
}

const target=new THREE.PerspectiveCamera();
        target.position.copy(camera.position);
        target.lookAt(focus);
        camera.quaternion.slerp(
    target.quaternion,
    1-Math.exp(-3.5*dt)
);

        overlay.style.opacity=t<3?1:
            0;

let opening=THREE.MathUtils.smoothstep(t,1.8,2.45);

if(t>2.65&&t<2.87){
    opening*=1-.85*Math.sin(
        Math.PI*(t-2.65)/.22
    );
}

const edge=50*(1-opening);

overlay.style.background=t<1.8?'black':
    `linear-gradient(to bottom,
    black ${edge}%,
    transparent ${edge+2}%,
    transparent ${98-edge}%,
    black ${100-edge}%)`;

overlay.style.opacity=1;

        const blur=(1-THREE.MathUtils.smoothstep(t,2,3.35))*12;
        renderer.domElement.style.filter=
            `blur(${blur}px) brightness(${Math.min(1,.4+t*.1)})`;

        vignette.style.opacity=Math.max(.08,1-t/7);

        if(t<21.4&&t>=.5&&Math.floor((t-.5)/.95)>lastBeep){
            lastBeep=Math.floor((t-.5)/.95);
            /* Recorded monitor active */
        }

        for(const [name,time] of [
            ['Isha',10.2],['Dev',10.45],['Kabir',10.65]
        ]){
            if(t>=time&&!spoken.has(name)){
                spoken.add(name);
                // Recorded voices are scheduled independently.
            }
        }

        const dialogue=[
    
    [11.4,12.8,'Dev: Are you okay?'],
    
    [14.6,15.5,'Avani: Dev...?'],
    [16,16.9,'Avani: Kabir...?'],
    [17.4,18.3,'Avani: Isha...?'],
    [19,20.6,'Isha: Take some rest, Avani.']
];

subtitle.textContent=dialogue.find(
    line=>t>=line[0]&&t<line[1]
)?.[2]||'';

        if(t>=20.6){
if(!closingFX)closingFX=createHospitalClosingFX(renderer);
    const closing=THREE.MathUtils.smoothstep(
        t,20.6,21.4
    );

    const edge=50*closing;

    overlay.style.background=closing>=.999
        ?'black'
        :`linear-gradient(to bottom,
        black ${edge}%,
        transparent ${Math.min(50,edge+2)}%,
        transparent ${Math.max(50,98-edge)}%,
        black ${100-edge}%)`;

    overlay.style.opacity=1;

    renderer.domElement.style.filter=
        `blur(${closing*9}px) brightness(${1-closing*.65})`;

    if(t>=21.4 && audio?.state!=='closed'){
        /* Stage 5 owns audio lifecycle */
    }
}


if(t<6)overlay.style.display='block';

         if(!awakeningFX && t<6){
    awakeningFX=createAwakeningFX(
        renderer,camera,overlay
    );
}

if(t<6){
    awakeningFX.update(t);
}else if(awakeningFX){
    awakeningFX.dispose();
    awakeningFX=null;
}

if(t>=21.4){
            overlay.style.visibility='visible';
            overlay.style.background='#000';
            overlay.style.opacity=1;
            closingFX?.update(t);
        }

        if(t<21.4){
    const restoreCamera=awakeningFX
        ?awakeningFX.beforeRender(t)
        :()=>{};

    try{
        if(t>=20.6)closingFX?.update(t);
hospitalRefocus(t,renderer);
        const restoreDrift=hospitalCameraDrift(camera,t);
        try{
            renderer.render(scene,camera);
        }finally{
            restoreDrift();
        }
    }finally{
        restoreCamera();
    }
}


    }else{
        if(!cut){
            cut=true;
            bedroomCutTime=now;

            try{closingFX?.dispose();}catch(e){
                console.warn(e);
            }
            closingFX=null;

            try{characterLighting.dispose();}catch(e){
                console.warn(e);
            }

            window.speechSynthesis?.cancel();

            overlay.style.opacity=0;
            vignette.style.opacity=0;
            subtitle.textContent='';
            renderer.domElement.style.filter='none';

            camera.position.set(-5.05,4.91,-4.55);

            if(NEHA_OWNS_FADE){
                camera.lookAt(-1.65,5.35,-7);
            }else{
                camera.rotation.set(Math.PI/2,0,0);
            }

            timing('Bedroom cut');
        }

        const progress=Math.max(
            0,(now-bedroomCutTime)/1000
        );

        renderer.toneMappingExposure=1.1;

        if(!NEHA_OWNS_FADE){
            awakening.update(Math.min(progress,.75));
        }

        renderer.render(bedroom,camera);

        if(!firstFrameLogged && (
            progress>0 || NEHA_OWNS_FADE
        )){
            firstFrameLogged=true;
            timing('Bedroom frame rendered');
        }

        if(NEHA_OWNS_FADE || progress>=.75){

            started=false;

            awakening.dispose?.();
            overlay.remove();
            subtitle.remove();
            vignette.remove();

            renderer.domElement.style.filter='none';

            timing(
                NEHA_OWNS_FADE
                ? 'Opening delegated to Neha'
                : 'Eyes fully open'
            );

            advanceState('done');

            // Permit the scheduled wind to finish.
            const soundTail=hospitalSound;
            hospitalSound=null;
            setTimeout(()=>soundTail?.stop(),900);

            timing('Handoff to final scene');

            try{
                onComplete?.();
            }finally{
                // Do not block the first bedroom frame
                // with hospital geometry disposal.
                requestAnimationFrame(()=>{
                    requestAnimationFrame(()=>{
                        try{dispose();}catch(error){
                            console.warn(
                                '[Hospital] Cleanup:',error
                            );
                        }
                    });
                });
            }
        }
    }
}


function dispose(){

    if(disposed)return;

    disposed=true;
    started=false;

    hospitalSound?.stop();
         awakening.dispose?.();

    awakeningFX?.dispose();
    closingFX?.dispose();
    bedroomFX?.dispose();

    if(!cut)characterLighting.dispose();

    overlay.remove();
    subtitle.remove();
    vignette.remove();

    for(const actor of actors){
        restoreHospitalActor(actor);
        actor.mixer.stopAllAction();
        actor.mixer.uncacheRoot(actor.model);
    }

    const geometries=new Set();
    const materials=new Set();
    const textures=new Set();

    scene.traverse(object=>{

        if(object.geometry){
            geometries.add(object.geometry);
        }

        const list=Array.isArray(object.material)
            ?object.material:[object.material];

        for(const material of list){

            if(!material)continue;

            materials.add(material);

            for(const value of Object.values(material)){
                if(value?.isTexture)textures.add(value);
            }
        }
    });

    for(const texture of textures)texture.dispose();
    for(const material of materials)material.dispose();
    for(const geometry of geometries)geometry.dispose();

    scene.clear();
    actors.length=0;

    renderer.domElement.style.filter='none';

    console.log('[Hospital] Cinematic disposed');
}

return {
        dispose,
        get assetsReady(){return assetsReady;},
         get state(){return state;},
        begin,
        update:frame,
        get active(){return started;}
    };
}


/* Stage 5 debug handler installed */




