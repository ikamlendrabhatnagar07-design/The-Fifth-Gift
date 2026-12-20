import { avaniPlay, avaniStep, stopAvani } from './avani-voice.js';

import * as THREE from 'three';

export function createConfessionCinematic({
    scene, camera, player, avani, sound
}) {
    const view = camera.clone();
    view.layers.enable(1);

    let active = false;
    let startedAt = 0, storyTime = 0;
    let callback;
    let car;
    let audio, oscillator, gain;

    const smooth = THREE.MathUtils.smoothstep;

    const path = new THREE.CatmullRomCurve3([
        [6.9,19],
        [8.35,22],
        [8.35,26],
        [8.45,29],
        [10.3,35],
        [14.2,42],
        [19.6,51]
    ].map(([x,z]) => new THREE.Vector3(x,-.10,z)));

    const overlay = document.createElement('div');

    overlay.style.cssText = `
        position:fixed;inset:0;z-index:900;
        display:none;pointer-events:none;
        font-family:Georgia,serif;
    `;

    overlay.innerHTML = `
        <div style="position:absolute;top:0;width:100%;
            height:9%;background:black"></div>
        <div style="position:absolute;bottom:0;width:100%;
            height:9%;background:black"></div>
        <div class="cf-fade" style="position:absolute;
            inset:0;background:black"></div>
        <div class="cf-subtitle" style="position:absolute;
            bottom:14%;left:12%;width:76%;
            text-align:center;color:#eee5da;
            font-size:22px;text-shadow:0 2px 12px black">
        </div>
        <div class="cf-title" style="position:absolute;
            inset:0;display:flex;flex-direction:column;
            align-items:center;justify-content:center;
            color:#eee5da;opacity:0">
            <div style="font-size:13px;letter-spacing:7px">
                THE FIFTH GIFT
            </div>
            <div style="font-size:44px;letter-spacing:8px;
                margin-top:25px">
                THE CONFESSION
            </div>
        </div>
    `;

    document.body.append(overlay);

    const fade = overlay.querySelector('.cf-fade');
    const subtitle = overlay.querySelector('.cf-subtitle');
    const title = overlay.querySelector('.cf-title');

    const music = new Audio(
        '/assets/original/audio/bgm/childhood.mp3'
    );
    music.volume = 0;

    const voice = new Audio(
        new URL('./audio/voices/avani/confession-avani.wav',import.meta.url).href
    );
    voice.volume = .85;

    const operator = new Audio(
        '/assets/original/confession-operator.m4a'
    );
    operator.volume = .8;

    let voiceStarted = false;
    let operatorStarted = false;

    const emergencyLights = [];

    function prepareCar() {
        if(car) return;

        const original = scene.getObjectByName('Parked car 1');

        if(!original) {
            console.warn('Confession: parked car unavailable');
            return;
        }

        car = original.clone(true);
        car.name = 'Confession police vehicle';

        car.traverse(o => {
            if(!o.isMesh || !o.material) return;

            const recolor = mat => {
                const copy = mat.clone();

                if(copy.color) {
                    const c = copy.color;

                    if(c.b > c.r*1.25 && c.b > c.g*1.1)
                        c.set(0xe5e7eb);
                }

                return copy;
            };

            o.material = Array.isArray(o.material)
                ? o.material.map(recolor)
                : recolor(o.material);
        });

        const bar = new THREE.Mesh(
            new THREE.BoxGeometry(1.12,.09,.23),
            new THREE.MeshStandardMaterial({
                color:0x151515
            })
        );

        bar.position.set(0,1.65,-.15);
        car.add(bar);

        for(const side of [-1,1]) {
            const color = side<0 ? 0xff1625 : 0x165aff;

            const bulb = new THREE.Mesh(
                new THREE.BoxGeometry(.50,.13,.21),
                new THREE.MeshBasicMaterial({color})
            );

            bulb.position.set(side*.28,1.75,-.15);

            const light = new THREE.PointLight(
                color,0,14,2
            );

            light.position.copy(bulb.position);
            light.position.y += .08;

            car.add(bulb,light);
            emergencyLights.push({bulb,light,side});
        }

        car.visible = false;
        scene.add(car);
    }

    function startAudio() {
        try {
            const AudioCtx =
                window.AudioContext ||
                window.webkitAudioContext;

            audio = new AudioCtx();
            audio.resume().catch(()=>{});

            oscillator = audio.createOscillator();
            oscillator.type = 'sine';

            gain = audio.createGain();
            gain.gain.value = 0;

            oscillator.connect(gain);
            gain.connect(audio.destination);
            oscillator.start();
        } catch(error) {
            console.warn('Confession audio unavailable',error);
        }
    }

    function updateAudio(t) {
        if(!audio || !gain) return;

        let volume = 0;
        let frequency = 440;

        if(t<5) {
            const ring = t%2.5;
            volume = (
                ring<.4 ||
                (ring>.6 && ring<1.0)
            ) ? .15 : 0;
            frequency = 425;
        }

        if(t>=12 && t<25) {
            const p = (t-12)/13;
            frequency = 780 + 240*Math.sin(t*5);
            volume = .085*(1-p);
        }

        oscillator.frequency.setTargetAtTime(
            frequency,audio.currentTime,.05
        );

        gain.gain.setTargetAtTime(
            volume,audio.currentTime,.08
        );
    }

    function begin(done) {
        if(active) return;

        prepareCar();

        active = true;
        callback = done;
        startedAt = performance.now();
        storyTime=0;

        voiceStarted = false;
        operatorStarted = false;

        player.resetMovement();
        player.controls.enabled = false;

        avani.sitAt(-2.48,4.40,-5.1,Math.PI/2);

        sound.setMemoryMix?.(0);

        overlay.style.display = 'block';
        fade.style.opacity = 1;
        title.style.opacity = 0;
        subtitle.textContent = '';

        if(car) car.visible = false;

        music.currentTime = 0;
        music.volume = 0;
        music.play().catch(()=>{});

        startAudio();
    }

    function update(dt) {
        if(!active) return camera;

        const now=performance.now();
        const delta=Math.min(.15,Math.max(0,(now-startedAt)/1000));
        startedAt=now;
        storyTime+=avaniStep('confession',storyTime,delta,[10]);
        const t=storyTime;

        updateAudio(t);

        view.aspect = camera.aspect;

        if(t<12) {
            fade.style.opacity = 1;

            if(t<5) {
                subtitle.textContent = '';
            } else if(t<10) {
                subtitle.textContent =
                    'Hello, police? I want to confess to a murder.';

                if(!voiceStarted) {
                    voiceStarted = true;
                    voice.currentTime = 0;
                    avaniPlay('confession','confession-avani.wav',voice);
                }
            } else {
                subtitle.textContent = '';
            }
        } else {
            subtitle.textContent = '';

            if(car) {
                car.visible = true;

                const p = THREE.MathUtils.clamp(
                    (t-12)/12,0,1
                );

                const distance = Math.pow(p,1.1);

                car.position.copy(path.getPointAt(distance));

                const direction = path.getTangentAt(distance);

                car.rotation.y = Math.atan2(
                    direction.x,direction.z
                );

                for(const {bulb,light,side} of emergencyLights) {
                    const pulse = Math.sin(t*5)*side>0;
                    bulb.visible = pulse;
                    light.intensity = pulse ? 22 : 0;
                }

                car.updateMatrixWorld(true);

                // Stationary roadside camera.
                view.position.set(5.1,2.8,18.0);

                view.lookAt(
                    car.position.x,
                    car.position.y+.85,
                    car.position.z
                );

                view.fov = 52;

                fade.style.opacity = Math.max(
                    1-smooth(t,12,13),
                    smooth(t,23,25)
                );
            } else {
                fade.style.opacity = 1;
            }

            title.style.opacity = smooth(t,25,26);
        }

        music.volume = .12*smooth(t,12,15)*(1-smooth(t,26,29));

        view.updateProjectionMatrix();

        if(t>=29) finish();

        return view;
    }

    function finish() {
        if(!active) return;

        active = false;

        music.pause();
        stopAvani('confession');
        voice.pause();
        operator.pause();

        if(audio) {
            audio.close().catch(()=>{});
            audio = null;
        }

        if(car) car.visible = false;

        for(const {light} of emergencyLights)
            light.intensity = 0;

        overlay.style.display = 'none';
        subtitle.textContent = '';

        callback?.();
    }

    return {
        begin, update, finish,
        get active(){return active;}
    };
}
