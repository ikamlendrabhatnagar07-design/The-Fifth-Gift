import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import avaniFile from './characters/avani-animated.glb?url';

export function createAvani(scene, camera) {
    const body = new THREE.Group();
    scene.add(body);

    let distress=0;
    let tremorTime=0;

    const reducedMotion=window.matchMedia(
        '(prefers-reduced-motion: reduce)'
    );

    let mixer;
    let currentAction;
    let thirdPerson = false;
    let initialized = false;
    let seated = false;
    let seatPosition = [-4.08,.02,2.04];
    let seatRotation = Math.PI/2;
    let speaking = false;

    const actions = {};
    const previous = new THREE.Vector3();
    const movement = new THREE.Vector3();
    const forward = new THREE.Vector3();

    body.visible = true;

    new GLTFLoader().load(avaniFile, gltf => {
        const model = gltf.scene;

        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());

        model.scale.multiplyScalar(1.68 / size.y);
        model.updateMatrixWorld(true);

        bounds.setFromObject(model);
        const center = bounds.getCenter(new THREE.Vector3());

        model.position.x -= center.x;
        model.position.z -= center.z;
        model.position.y -= bounds.min.y;

        model.traverse(obj => {
            obj.layers.set(1);
            if (obj.isMesh) {
                obj.castShadow = true;
                obj.receiveShadow = true;
            }
        });

        body.add(model);

        mixer = new THREE.AnimationMixer(model);

        for (const clip of gltf.animations) {
            actions[clip.name] = mixer.clipAction(clip);
        }

        play('Standing 04');

        console.log('Avani loaded:', Object.keys(actions));
    });

    function play(name) {
        const next = actions[name];

        if (!next || next === currentAction) return;

        next.reset().play();

        if (currentAction) {
            currentAction.crossFadeTo(next, 0.22, false);
        }

        currentAction = next;
    }

    function update(dt) {
        if(seated){
            body.position.set(...seatPosition);
            body.rotation.y=seatRotation;
            play(speaking?'Sitting Talking':'Sitting Idle');
            if(mixer)mixer.update(dt);
            previous.copy(camera.position);
            return;
        }

        if (!initialized) {
            previous.copy(camera.position);
            initialized = true;
        }

        movement.subVectors(camera.position, previous);
        movement.y = 0;

        const speed = movement.length() / Math.max(dt, 0.001);

        camera.getWorldDirection(forward);
        forward.y = 0;
        forward.normalize();

        body.position.set(
            camera.position.x,
            camera.position.y - 1.7,
            camera.position.z
        );

        const target = Math.atan2(forward.x, forward.z);

        const difference = Math.atan2(
            Math.sin(target - body.rotation.y),
            Math.cos(target - body.rotation.y)
        );

        body.rotation.y += difference *
            Math.min(dt * 12, 1);

        if (speed < 0.12) {
            play('Standing 04');
        } else if (movement.dot(forward) < -0.01) {
            play('Walk Backward');
        } else if (speed > 3.2) {
            play('Run 01');
        } else {
            play('Walk Formal');
        }

        if (mixer) mixer.update(dt);

        tremorTime+=dt;

        const strength=reducedMotion.matches
            ?0:distress;

        body.rotation.z=strength*(
            Math.sin(tremorTime*9)*.012+
            Math.sin(tremorTime*17)*.006
        );

        body.rotation.x=strength*(
            Math.sin(tremorTime*7)*.009
        );

        body.position.y+=strength*
            Math.sin(tremorTime*12)*.004;

        previous.copy(camera.position);
    }

    return {
        body,
        leaveDinner(){seated=false;speaking=false;play('Standing 04');},
        sitAt(x,y,z,rotation){
            seatPosition=[x,y,z];
            seatRotation=rotation;
            seated=true;
            speaking=false;
            play('Sitting Idle');
        },

        sit(){
            seatPosition=[-4.08,.02,2.04];
            seatRotation=Math.PI/2;
            seated=true;
            play('Sitting Idle');
        },
        get seated(){return seated;},
        setSpeaking(value){speaking=value;},
        update,
        play,

        setDistress(value){
            distress=THREE.MathUtils.clamp(value,0,1);
        },
        get thirdPerson() {
            return thirdPerson;
        },
        setThirdPerson(value) {
            thirdPerson = value;
            body.visible = true;
        }
    };
}
