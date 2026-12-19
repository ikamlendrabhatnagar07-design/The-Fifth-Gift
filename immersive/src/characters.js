import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import devFile from './characters/dev-animated.glb?url';

import kabirFile from './characters/kabir-animated.glb?url';
import ishaFile from './characters/isha-animated.glb?url';

export function createCharacters(scene, camera, colliders = []) {
    const loader = new GLTFLoader();
    const mixers = [];
    const characters = {};
    const devActions = {};
    const ishaActions = {};
    let currentIshaAction = null;
    const kabirActions = {};
    let kabirCurrentAction = null;
    let kabirSeated = false;
    const kabirHome = new THREE.Vector3(-3.8, 0.02, 0.45);
    let kabirRoamTimer = 15;
    let kabirTarget = null;
    let kabirReturning = false;

    function kabirCanStand(pos) {
        const body = new THREE.Box3(
            new THREE.Vector3(
                pos.x - 0.28, pos.y + 0.08, pos.z - 0.28
            ),
            new THREE.Vector3(
                pos.x + 0.28, pos.y + 1.75, pos.z + 0.28
            )
        );

        return !colliders.some(c => c.intersectsBox(body));
    }

    function kabirPathClear(from, to) {
        const steps = Math.max(
            1, Math.ceil(from.distanceTo(to) / 0.1)
        );

        for (let i = 1; i <= steps; i++) {
            const point = from.clone().lerp(to, i / steps);

            if (!kabirCanStand(point)) return false;
        }

        return true;
    }


    // Autonomous movement for Dev and Isha.
    let ishaScripted=false;
    let celebrationSeating=false;
    const routines = {
        dev: {
            timer: 7,
            target: null,
            home: new THREE.Vector3(2.3,.02,-3.3),
            walk: 'Walk',
            idle: 'Standing 02'
        },
        isha: {
            timer: 11,
            target: null,
            home: new THREE.Vector3(-1.5,.02,-3.3),
            walk: 'Walk Formal',
            idle: 'Anrico Standing 11'
        }
    };


    const npcSeats = {
        dev: {
            seat: new THREE.Vector3(-2.82,.02,1.26),
            approach: new THREE.Vector3(-1.85,.02,.65),
            yaw: -Math.PI/2,
            animation: 'Sitting Idle'
        },
        isha: {
            seat: new THREE.Vector3(-2.82,.02,2.04),
            approach: new THREE.Vector3(-1.85,.02,2.75),
            yaw: -Math.PI/2,
            animation: 'Sitting Idle 02'
        }
    };

    function updateRoutine(name, dt, paused, play) {
        if(name==='isha' && ishaScripted)return;
        if(celebrationSeating)return;
        const npc = characters[name];
        const r = routines[name];

        if (!npc) return;

        const near =
            Math.hypot(
                camera.position.x-npc.position.x,
                camera.position.z-npc.position.z
            ) < 2.5 &&
            Math.abs(camera.position.y-npc.position.y)<2.5;


        const chair = npcSeats[name];

        if (r.seated) {
            npc.rotation.y = chair.yaw;
            play(chair.animation);

            if (!paused && !near) {
                r.timer -= dt;

                if (r.timer <= 0 &&
                    kabirCanStand(chair.approach)) {
                    r.seated = false;
                    npc.position.copy(chair.approach);
                    r.timer = 10;
                    r.target = null;
                    play(r.idle);
                }
            }
            return;
        }

        if (paused || near) {
            if (r.walking) {
                play(r.idle);
                r.walking = false;
            }
            return;
        }

        if (!r.target) {
            r.timer -= dt;
            if (r.timer > 0) return;


            if (kabirPathClear(npc.position, chair.approach)) {
                r.target = chair.approach.clone();
                r.goingToSeat = true;
            }

            for (let i=0; i<30 && !r.target; i++) {
                const angle = Math.random()*Math.PI*2;
                const radius = .7+Math.random()*1.5;

                const target = r.home.clone();
                target.x += Math.cos(angle)*radius;
                target.z += Math.sin(angle)*radius;

                if (kabirPathClear(npc.position,target)) {
                    r.target = target;
                    break;
                }
            }

            r.timer = 5;
        }

        if (!r.target) return;

        const direction = r.target.clone().sub(npc.position);
        direction.y = 0;
        const distance = direction.length();

        if (distance < .07) {
            r.target = null;
            r.walking = false;

            if (r.goingToSeat) {
                r.goingToSeat = false;
                r.seated = true;
                npc.position.copy(chair.seat);
                npc.rotation.y = chair.yaw;
                r.timer = 15 + Math.random()*10;
                play(chair.animation);
                return;
            }

            r.timer = 5+Math.random()*8;
            play(r.idle);
            return;
        }

        direction.normalize();

        const next = npc.position.clone().addScaledVector(
            direction, Math.min(.75*dt,distance)
        );

        if (!kabirCanStand(next)) {
            r.target = null;
            r.walking = false;
            play(r.idle);
            return;
        }

        const angle = Math.atan2(direction.x,direction.z);
        const diff = Math.atan2(
            Math.sin(angle-npc.rotation.y),
            Math.cos(angle-npc.rotation.y)
        );

        npc.rotation.y += diff*(1-Math.exp(-6*dt));
        npc.position.copy(next);

        play(r.walk);
        r.walking = true;
    }

    let currentAction = null;

    loader.load(devFile, (gltf) => {
        const model = gltf.scene;
        const group = new THREE.Group();

        model.updateMatrixWorld(true);

        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());

        // Normalise Dev to 183 cm.
        model.scale.multiplyScalar(1.83 / size.y);
        model.updateMatrixWorld(true);

        bounds.setFromObject(model);

        const center = bounds.getCenter(new THREE.Vector3());

        model.position.x -= center.x;
        model.position.z -= center.z;
        model.position.y -= bounds.min.y;

        model.traverse(obj => {
            if (obj.isMesh) {
                obj.frustumCulled = false;
                obj.castShadow = true;
                obj.receiveShadow = true;
            }
        });

        group.add(model);
        group.name = 'Dev';

        // Temporary standing position for testing.
        group.position.set(2.3, 0.02, -3.3);
        group.rotation.y = -Math.PI / 6;

        scene.add(group);

        characters.dev = group;

        console.log('Dev loaded successfully');
        console.log('Dev animations:',
            gltf.animations.map(a => a.name));

        if (gltf.animations.length) {
            const mixer = new THREE.AnimationMixer(model);

            gltf.animations.forEach(clip => {
                devActions[clip.name] = mixer.clipAction(clip);
            });

            currentAction = devActions['Standing 02'];

            if (currentAction) currentAction.play();

            mixers.push(mixer);
        }

        model.traverse(obj => {
            if (obj.isMesh) {
                console.log('Dev mesh:', obj.name,
                    obj.material);
            }
        });

    }, undefined, error => {
        console.error('Dev loading failed:', error);
    });

    loader.load(kabirFile, (gltf) => {
        const model = gltf.scene;
        const group = new THREE.Group();

        model.updateMatrixWorld(true);

        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());

        model.scale.multiplyScalar(1.83 / size.y);
        model.updateMatrixWorld(true);

        bounds.setFromObject(model);
        const center = bounds.getCenter(new THREE.Vector3());

        model.position.x -= center.x;
        model.position.z -= center.z;
        model.position.y -= bounds.min.y;

        model.traverse(obj => {
            if (obj.isMesh) {
                obj.frustumCulled = false;
                obj.castShadow = true;
                obj.receiveShadow = true;
            }
        });

        group.add(model);
        group.name = 'Kabir';

        group.position.set(-3.8, 0.02, 0.45);
        group.rotation.y = Math.PI / 6;

        scene.add(group);
        characters.kabir = group;

        console.log('Kabir loaded successfully');
        console.log('Kabir animations:',
            gltf.animations.map(a => a.name));

        if (gltf.animations.length) {
            const mixer = new THREE.AnimationMixer(model);

            const idle = gltf.animations.find(a =>
                /standing|stand/i.test(a.name)
            ) || gltf.animations.find(a =>
                /idle/i.test(a.name) &&
                !/sit|talk/i.test(a.name)
            );

            gltf.animations.forEach(clip => {
                kabirActions[clip.name] = mixer.clipAction(clip);
            });

            kabirCurrentAction =
                kabirActions['Standing 02'];

            if (kabirCurrentAction) {
                kabirCurrentAction.play();
            }

            mixers.push(mixer);
        }

    }, undefined, error => {
        console.error('Kabir loading failed:', error);
    });

    loader.load(ishaFile, (gltf) => {
        const model = gltf.scene;
        const group = new THREE.Group();

        model.updateMatrixWorld(true);

        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());

        model.scale.multiplyScalar(1.67 / size.y);
        model.updateMatrixWorld(true);

        bounds.setFromObject(model);
        const center = bounds.getCenter(new THREE.Vector3());

        model.position.x -= center.x;
        model.position.z -= center.z;
        model.position.y -= bounds.min.y;

        model.traverse(obj => {
            if (obj.isMesh) {
                obj.frustumCulled = false;
                obj.castShadow = true;
                obj.receiveShadow = true;
            }
        });

        group.add(model);
        group.name = 'Isha';
        group.position.set(-1.5, 0.02, -3.3);
        group.rotation.y = Math.PI / 6;

        scene.add(group);
        characters.isha = group;

        const mixer = new THREE.AnimationMixer(model);

        gltf.animations.forEach(clip => {
            ishaActions[clip.name] = mixer.clipAction(clip);
        });

        currentIshaAction = ishaActions['Anrico Standing 11'];

        if (currentIshaAction) {
            currentIshaAction.play();
        }

        mixers.push(mixer);

        console.log('Isha loaded successfully');
        console.log('Isha animations:', Object.keys(ishaActions));

    }, undefined, error => {
        console.error('Isha loading failed:', error);
    });

    let attentionSpeaker=null;
    let attentionListener='avani';

    const gazeStates=new WeakMap();

    function updateConversationAttention(dt){
        if(celebrationSeating)return;

        for(const [name,npc] of Object.entries(characters)){

            const neck=npc.getObjectByName('mixamorigNeck');
            const head=npc.getObjectByName('mixamorigHead');

            if(!neck || !head)continue;

            let state=gazeStates.get(npc);

            if(!state){
                state={yaw:0,pitch:0};
                gazeStates.set(npc,state);
            }

            let yaw=0;
            let pitch=0;

            if(attentionSpeaker){

                const targetName=name===attentionSpeaker
                    ?attentionListener
                    :attentionSpeaker;

                const targetNPC=characters[targetName];

                const target=targetName==='avani'
                    ?camera.position.clone()
                    :targetNPC?.getObjectByName(
                        'mixamorigHead'
                    )?.getWorldPosition(new THREE.Vector3());

                if(target){

                    const seated=name==='kabir' && kabirSeated;

                    if(!seated){
                        const angle=Math.atan2(
                            target.x-npc.position.x,
                            target.z-npc.position.z
                        );

                        const diff=Math.atan2(
                            Math.sin(angle-npc.rotation.y),
                            Math.cos(angle-npc.rotation.y)
                        );

                        npc.rotation.y+=diff*
                            (1-Math.exp(-3*dt));
                    }

                    npc.updateMatrixWorld(true);

                    const direction=target.clone().sub(
                        head.getWorldPosition(new THREE.Vector3())
                    );

                    direction.applyQuaternion(
                        npc.getWorldQuaternion(
                            new THREE.Quaternion()
                        ).invert()
                    );

                    yaw=THREE.MathUtils.clamp(
                        Math.atan2(direction.x,direction.z),
                        -.95,.95
                    );

                    pitch=THREE.MathUtils.clamp(
                        -Math.atan2(direction.y,
                        Math.hypot(direction.x,direction.z)),
                        -.18,.18
                    );
                }
            }

            const blend=1-Math.exp(-4*dt);

            state.yaw+=(yaw-state.yaw)*blend;
            state.pitch+=(pitch-state.pitch)*blend;

            if(attentionSpeaker || Math.abs(state.yaw)>.01){
                neck.rotation.y=state.yaw*.45;
                head.rotation.y=state.yaw*.55;
                head.rotation.x=state.pitch;
            }
        }
    }

    
    return {
        setAttention(speaker,listener='avani'){
            attentionSpeaker=speaker?.toLowerCase()||null;
            attentionListener=listener.toLowerCase();
        },

        clearAttention(){
            attentionSpeaker=null;
        },

        characters,


        beginKabirScript(){

            const npc=characters.kabir;

            const position=npc.position.clone();
            const rotation=npc.rotation.clone();
            const visible=npc.visible;
            const seated=kabirSeated;
            const action=kabirCurrentAction;

            kabirSeated=false;

            return ()=>{

                npc.position.copy(position);
                npc.rotation.copy(rotation);
                npc.visible=visible;

                kabirSeated=seated;

                kabirCurrentAction?.stop();

                if(action){
                    action.reset()
                        .setEffectiveWeight(1)
                        .play();
                }

                kabirCurrentAction=action;
            };
        },

        tickKabirScript(dt){
            kabirCurrentAction?.getMixer().update(dt);
        },

        playKabir(name) {
            if (name === 'Anrico Standing 11') name = 'Standing 02';
            if (kabirSeated) {
                if (name === 'Idle Talking')
                    name = 'Sitting Talking';

                if (name === 'Standing 02')
                    name = 'Sitting Idle 02';
            }
            const next = kabirActions[name];

            if (!next || next === kabirCurrentAction) return;

            next.reset().setEffectiveWeight(1).play();

            if (kabirCurrentAction) {
                kabirCurrentAction.crossFadeTo(next, 0.4, false);
            }

            kabirCurrentAction = next;
        },

        playDev(name) {
            const next = devActions[name];

            if (!next || next === currentAction) return;

            next.reset().setEffectiveWeight(1).play();

            if (currentAction) {
                currentAction.crossFadeTo(next, 0.4, false);
            }

            currentAction = next;
        },
        seatKabir(){
            celebrationSeating=true;
            kabirSeated=true;
            const npc=characters.kabir;
            npc.position.set(-4.08,.02,1.26);
            npc.rotation.y=Math.PI/2;
            this.playKabir('Sitting Idle 02');
        },

        seatDev(){
            const npc=characters.dev;
            npc.position.set(-2.82,.02,1.26);
            npc.rotation.y=-Math.PI/2;
            routines.dev.seated=true;
            this.playDev('Sitting Idle');
        },

        seatIsha(){
            const npc=characters.isha;
            npc.position.set(-2.82,.02,2.04);
            npc.rotation.y=-Math.PI/2;
            routines.isha.seated=true;
            ishaScripted=true;
            this.playIsha('Sitting Idle 02');
        },

        controlIsha(value){
            ishaScripted=value;
            routines.isha.seated=false;
            routines.isha.target=null;
            routines.isha.goingToSeat=false;
            routines.isha.walking=false;
            this.playIsha('Anrico Standing 11');
        },

        ishaCanStand(position){
            return kabirCanStand(position);
        },

        ishaPathClear(from,to){
            return kabirPathClear(from,to);
        },

        playIsha(name) {
            const next = ishaActions[name];

            if (!next || next === currentIshaAction) return;

            next.reset().setEffectiveWeight(1).play();

            if (currentIshaAction) {
                currentIshaAction.crossFadeTo(next, 0.4, false);
            }

            currentIshaAction = next;
        },

        
        prepareArgument(){

            celebrationSeating=false;
            kabirSeated=false;
            ishaScripted=true;

            attentionSpeaker=null;

            kabirTarget=null;
            kabirReturning=false;

            for(const r of Object.values(routines)){
                r.seated=false;
                r.target=null;
                r.walking=false;
                r.goingToSeat=false;
            }

            this.playKabir('Standing 02');
            this.playDev('Standing 02');
            this.playIsha('Anrico Standing 11');
        },

        tickArgument(dt){
            mixers.forEach(mixer=>mixer.update(dt));
        },

        update(dt, movementPaused = false) {
            updateConversationAttention(dt);
            mixers.forEach(mixer => mixer.update(dt));
            updateRoutine(
                'dev', dt, movementPaused,
                name => this.playDev(name)
            );

            updateRoutine(
                'isha', dt, movementPaused,
                name => this.playIsha(name)
            );

            const kabir = characters.kabir;
                        // KABIR_AUTOMATIC_BEHAVIOR
            if (kabir && camera && !celebrationSeating && !attentionSpeaker) {

                const seat = new THREE.Vector3(
                    -4.08, 0.02, 1.26
                );

                const approach = new THREE.Vector3(
                    -3.8, 0.02, 0.45
                );

                const dx = camera.position.x - kabir.position.x;
                const dz = camera.position.z - kabir.position.z;

                const playerNear =
                    Math.hypot(dx, dz) < 2.5 &&
                    Math.abs(camera.position.y -
                        kabir.position.y) < 2.5;

                const paused = movementPaused || playerNear;

                if (kabirSeated) {

                    kabir.rotation.y = Math.PI / 2;

                    if (!paused) {
                        kabirRoamTimer -= dt;

                        if (kabirRoamTimer <= 0 &&
                            kabirCanStand(approach)) {

                            kabirSeated = false;
                            kabir.position.copy(approach);

                            this.playKabir('Standing 02');

                            kabirTarget = null;
                            kabirReturning = false;
                            kabirRoamTimer = 15;
                        }
                    }

                } else if (paused) {

                    if (kabirCurrentAction ===
                        kabirActions['Walk Formal']) {
                        this.playKabir('Standing 02');
                    }

                    if (playerNear) {
                        const angle = Math.atan2(dx, dz);

                        const diff = Math.atan2(
                            Math.sin(angle - kabir.rotation.y),
                            Math.cos(angle - kabir.rotation.y)
                        );

                        kabir.rotation.y += diff *
                            (1 - Math.exp(-3 * dt));
                    }

                } else {

                    kabirRoamTimer -= dt;

                    if (!kabirTarget && kabirRoamTimer <= 0) {

                        if (kabirReturning) {

                            if (kabirPathClear(
                                kabir.position, approach
                            )) {
                                kabirTarget = approach.clone();
                            }

                        } else {

                            for (let i = 0; i < 20; i++) {

                                const angle = Math.random() *
                                    Math.PI * 2;

                                const radius = 0.8 +
                                    Math.random() * 1.2;

                                const target = kabirHome.clone();

                                target.x += Math.cos(angle) * radius;
                                target.z += Math.sin(angle) * radius;

                                if (kabirPathClear(
                                    kabir.position, target
                                )) {
                                    kabirTarget = target;
                                    break;
                                }
                            }
                        }

                        kabirRoamTimer = 5;
                    }

                    if (kabirTarget) {

                        const direction = kabirTarget.clone()
                            .sub(kabir.position);

                        direction.y = 0;

                        const distance = direction.length();

                        if (distance < 0.05) {

                            kabirTarget = null;

                            if (kabirReturning) {

                                kabirSeated = true;
                                kabir.position.copy(seat);
                                kabir.rotation.y = Math.PI / 2;

                                this.playKabir('Sitting Idle 02');

                                kabirRoamTimer =
                                    30 + Math.random() * 15;

                            } else {

                                kabirReturning = true;

                                this.playKabir('Standing 02');

                                kabirRoamTimer =
                                    15 + Math.random() * 10;
                            }

                        } else {

                            direction.normalize();

                            const next = kabir.position.clone()
                                .addScaledVector(
                                    direction,
                                    Math.min(0.8 * dt, distance)
                                );

                            if (kabirCanStand(next)) {

                                const angle = Math.atan2(
                                    direction.x, direction.z
                                );

                                const diff = Math.atan2(
                                    Math.sin(angle - kabir.rotation.y),
                                    Math.cos(angle - kabir.rotation.y)
                                );

                                kabir.rotation.y += diff *
                                    (1 - Math.exp(-6 * dt));

                                kabir.position.copy(next);

                                this.playKabir('Walk Formal');

                            } else {

                                kabirTarget = null;
                                kabirRoamTimer = 5;

                                this.playKabir('Standing 02');
                            }
                        }
                    }
                }
            }

            const isha = characters.isha;

            if (isha && camera && !ishaScripted && !routines.isha.seated) {
                const dx = camera.position.x - isha.position.x;
                const dz = camera.position.z - isha.position.z;
                const distance = Math.hypot(dx, dz);

                if (distance < 2.5 &&
                    Math.abs(camera.position.y - isha.position.y) < 2.5) {

                    const target = Math.atan2(dx, dz);

                    const difference = Math.atan2(
                        Math.sin(target - isha.rotation.y),
                        Math.cos(target - isha.rotation.y)
                    );

                    isha.rotation.y += difference *
                        (1 - Math.exp(-3 * dt));
                }
            }


            const dev = characters.dev;

            if (dev && camera && !attentionSpeaker && !celebrationSeating && !routines.dev.seated) {
                const dx = camera.position.x - dev.position.x;
                const dz = camera.position.z - dev.position.z;
                const distance = Math.hypot(dx, dz);

                if (distance < 2.5 &&
                    Math.abs(camera.position.y - dev.position.y) < 2.5) {

                    const target = Math.atan2(dx, dz);

                    const difference = Math.atan2(
                        Math.sin(target - dev.rotation.y),
                        Math.cos(target - dev.rotation.y)
                    );

                    dev.rotation.y += difference *
                        (1 - Math.exp(-3 * dt));
                }
            }
        }
    };
}
