import { createFatigue } from './fatigue.js';
import * as THREE from 'three';
import { LAYOUT } from './layout-config.js';
import {
    washroomDialogue,
    journalClosingThought
} from './washroom-dialogue.js';

export function createWashroomEncounter({
    scene, camera, player, story, journal, cast, dialogue
}) {
    const B = LAYOUT.washroom;
    const fatigue = createFatigue(camera);
    const objective = document.querySelector('#objective');

    let phase = 'waiting';
    let journalCompleted = false;

    window.addEventListener('journal-completed', () => {
        journalCompleted = true;
    });
    let elapsed = 0;
    let waypoint = 0;
    let recoil = 0;
    let previousPitch = 0;
    const reducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
    );

    const doorX = B.door.x + B.door.width / 2;

    const route = [
    [doorX, B.base+.02, -2.65],
    [4.85, B.base+.02, -2.65],
    [4.85, B.base+.02, -2.00],
    [4.85, B.base+.02, -1.82],

    ...Array.from({length:19}, (_,i) => [
        4.85,
        (19-i)*3.85/20+.02,
        -1.82+(i+1)*.36
    ]),

    [4.85, .02, 5.42],
    [3.60, .02, 5.42]
].map(p => new THREE.Vector3(...p));

    function facePlayer(isha, dt) {
        const yaw = Math.atan2(
            camera.position.x - isha.position.x,
            camera.position.z - isha.position.z
        );

        const diff = Math.atan2(
            Math.sin(yaw-isha.rotation.y),
            Math.cos(yaw-isha.rotation.y)
        );

        isha.rotation.y += diff * Math.min(1,dt*7);
    }

    return {
        get active() {
            return phase === 'fatigue' ||
           phase === 'thought' ||
           phase === 'stepping-out' ||
           phase === 'opening' ||
                   phase === 'conversation';
        },

        get phase() {
            return phase;
        },

        update(dt) {
            fatigue.update(dt);

            camera.rotation.x -= previousPitch;
            previousPitch = 0;

            if (recoil > 0) {
                recoil = Math.max(0,recoil-dt);

                if (!reducedMotion.matches) {
                    previousPitch =
                        Math.sin(Math.PI*recoil/.4)*.035;

                    camera.rotation.x += previousPitch;
                }
            }
            const isha = cast.characters.isha;

            const door = scene.getObjectByName(
                'Clickable washroom door'
            )?.userData.scriptedDoor;

            

            if (!player.controls.isLocked && phase === 'approach') return;

            if (phase === 'waiting') {
                if ((!journalCompleted && !story.hasEvidence('journal-written')) ||
                    journal.active || dialogue.active) return;

                

                phase = 'fatigue';
                console.log('[STORY] Fatigue started');
                elapsed = 0;
                objective.hidden = true;
                player.resetMovement?.();
                
    cast.controlIsha(true);

    if (isha) {
        isha.position.set(doorX, B.base + .02, -4.05);
        isha.rotation.y = 0;
        isha.updateMatrixWorld(true);
    }

    if (door) {
        door.setOpen(false);
    }

    fatigue.start();

                return;
            }

            if (phase === 'fatigue') {
                elapsed += dt;

                if (elapsed < 4) return;

                phase = 'thought';
                console.log('[STORY] Avani inner thought');

                dialogue.playScripted(
                    journalClosingThought,
                    () => {
                        objective.textContent = 'Wash your face';
                        objective.hidden = false;
                        phase = 'prepare-bathroom';
                    }
                );

                return;
            }

            if (phase === 'prepare-bathroom') {
                if (!isha || !door) {
                    if (!this.reportedMissing) {
                        console.error(
                            '[STORY] Missing bathroom dependency',
                            {isha: !!isha, door: !!door}
                        );
                        this.reportedMissing = true;
                    }
                    return;
                }

                cast.controlIsha(true);
                isha.position.set(
                    doorX, B.base+.02, -4.05
                );
                isha.rotation.y = 0;
                door.setOpen(false);

                phase = 'approach';
                console.log('[STORY] Isha inside bathroom');
                return;
            }

            
    // ISHA_BATHROOM_POSITION_LOCK
    if (
        isha &&
        ['fatigue','thought','prepare-bathroom','approach']
            .includes(phase)
    ) {
        isha.position.set(doorX, B.base + .02, -4.05);
        isha.rotation.y = 0;
        isha.updateMatrixWorld(true);
    }

    if (!isha || !door) return;
    

            if (phase === 'approach') {
                const distance = Math.hypot(
                    camera.position.x-doorX,
                    camera.position.z-B.door.z
                );

                if (camera.position.y < 4.8 ||
                    distance > 2.0 ||
                    camera.position.z < B.door.z - .65) return;

                player.resetMovement?.();

                recoil = .4;
                door.setOpen(true);
                phase = 'opening';
                elapsed = 0;
                return;
            }

            if (phase === 'opening') {
                elapsed += dt;
                facePlayer(isha,dt);

                if (!door.isOpen || elapsed < .65) return;

                phase = 'stepping-out';
                cast.playIsha('Walk Formal');
                return;
            }

            if (phase === 'stepping-out') {
                const target = route[0];
                const delta = target.clone().sub(isha.position);
                const distance = delta.length();

                if (distance > .06) {
                    isha.rotation.y = Math.atan2(delta.x, delta.z);

                    isha.position.addScaledVector(
                        delta.normalize(),
                        Math.min(distance, dt * 1.05)
                    );
                    return;
                }

                isha.position.copy(target);
                facePlayer(isha, dt);
                cast.playIsha('Anrico Standing 11');

                phase = 'conversation';

                dialogue.playScripted(
                    washroomDialogue,
                    () => {
                        
    phase = 'departure';

    story.collect('isha-washroom-complete');

    window.dispatchEvent(
        new CustomEvent('attic-unlocked')
    );

    objective.textContent = 'Find the attic';
    objective.hidden = false;

                        waypoint = 1;
                        cast.playIsha('Walk Formal');
                    }
                );

                return;
            }

            if (phase === 'conversation') {
                facePlayer(isha,dt);
                return;
            }

            if (phase === 'departure') {
                const target = route[waypoint];

                if (!target) {
                    cast.controlIsha(false);
                    phase = 'finished';

                    
                    return;
                }

                const delta = target.clone().sub(isha.position);
                const distance = delta.length();

                if (distance < .06) {
                    isha.position.copy(target);
                    waypoint++;
                    return;
                }

                const yaw = Math.atan2(delta.x,delta.z);
                const diff = Math.atan2(
                    Math.sin(yaw-isha.rotation.y),
                    Math.cos(yaw-isha.rotation.y)
                );

                
    isha.rotation.y += diff*Math.min(1,dt*8);

    if(Math.abs(diff)>.18){
        cast.playIsha('Anrico Standing 11');
        return;
    }

    cast.playIsha('Walk Formal');


                isha.position.addScaledVector(
                    delta.normalize(),
                    Math.min(distance,dt*.95)
                );
            }
        }
    };
}
