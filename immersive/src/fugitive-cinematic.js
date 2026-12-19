import * as THREE from 'three';
import { LAYOUT } from './layout-config.js';

export function createFugitiveCinematic({
    scene, camera, avani, player, sound
}) {
    const view = camera.clone();
    view.layers.enable(1);
    view.fov = 48;

    const cfg = LAYOUT.outdoors.cars[0];
    const W = cfg.width;
    const L = cfg.length;

    const path = new THREE.CurvePath();

    const v = (x,z) => new THREE.Vector3(x,-.10,z);

    path.add(new THREE.CubicBezierCurve3(
        v(6.6,17.4),
        v(6.6,19.2),
        v(8.35,19.8),
        v(8.35,23.5)
    ));

    path.add(new THREE.CubicBezierCurve3(
        v(8.35,23.5),
        v(8.35,29),
        v(9.5,34),
        v(12.2,38.5)
    ));

    let car, active = false;
    let elapsed = 0;
    let startedAt = 0;
    let callback;
    let wheels = [];
    let lights = [];
    let originalPosition;
    let originalRotation;
    let engineContext, engine, engineGain, engineFilter;
    let tyreGain;
    const sadMusic = new Audio('/assets/original/audio/bgm/childhood.mp3');
    sadMusic.volume = 0;
    sadMusic.loop = true;

    const overlay = document.createElement('div');

    overlay.style.cssText = `
        position:fixed;
        inset:0;
        z-index:900;
        pointer-events:none;
        display:none;
    `;

    overlay.innerHTML = `
        <div style="position:absolute;top:0;width:100%;
            height:9%;background:black"></div>
        <div style="position:absolute;bottom:0;width:100%;
            height:9%;background:black"></div>
        <div class="escape-fade" style="
            position:absolute;inset:0;background:black">
        </div>
        <div class="escape-title" style="
            position:absolute;inset:0;
            display:flex;flex-direction:column;
            align-items:center;justify-content:center;
            color:#eee6dc;text-align:center;
            font-family:Georgia,serif;
            opacity:0">
            <div style="font-size:13px;letter-spacing:7px">
                THE FIFTH GIFT
            </div>
            <div style="font-size:48px;letter-spacing:9px;
                margin-top:25px">
                THE FUGITIVE
            </div>
            <div style="font-size:17px;margin-top:35px;
                opacity:.7">
                She left Shimla. But Tara never left her.
            </div>
        </div>
    `;

    document.body.appendChild(overlay);

    const fade = overlay.querySelector('.escape-fade');
    const title = overlay.querySelector('.escape-title');

    function prepareCar() {
        car = scene.getObjectByName('Parked car 1');

        if (!car) {
            console.error('Departure: blue car not found');
            return false;
        }

        if (originalPosition) return true;

        originalPosition = car.position.clone();
        originalRotation = car.rotation.clone();

        const children = [...car.children];

        for (const side of [-1,1]) {
            for (const z of [-L*.30,L*.30]) {
                const pivot = new THREE.Group();

                pivot.position.set(
                    side*(W/2-.06), .335, z
                );

                car.add(pivot);
                pivot.updateWorldMatrix(true,false);

                for (const mesh of children) {
                    const p = mesh.position;

                    if (
                        Math.sign(p.x) === side &&
                        Math.abs(p.x) > W*.39 &&
                        Math.abs(p.z-z) < .17 &&
                        Math.abs(p.y-.335) < .18
                    ) {
                        pivot.attach(mesh);
                    }
                }

                wheels.push(pivot);
            }
        }

        for (const side of [-1,1]) {
            const head = new THREE.SpotLight(
                0xffefd2,0,35,.34,.6,1.5
            );

            head.position.set(side*W*.33,.72,L/2);

            head.target.position.set(
                side*.65,.10,L/2+12
            );

            car.add(head,head.target);
            lights.push(head);

            const rear = new THREE.PointLight(
                0xff2020,0,4,2
            );

            rear.position.set(
                side*W*.35,.72,-L/2
            );

            car.add(rear);
            lights.push(rear);

            for (const front of [true,false]) {
                const glow = new THREE.Mesh(
                    new THREE.BoxGeometry(
                        front?.30:.25,.09,.025
                    ),
                    new THREE.MeshBasicMaterial({
                        color:front?0xffefd0:0xff2020
                    })
                );

                glow.position.set(
                    side*W*(front?.33:.35),
                    .72,
                    (front?1:-1)*(L/2+.025)
                );

                glow.visible=false;
                car.add(glow);
                lights.push(glow);
            }
        }

        return true;
    }

    function startEngine() {
        try {
            const AudioCtx =
                window.AudioContext ||
                window.webkitAudioContext;

            engineContext = new AudioCtx();
            engineContext.resume();

            engine = engineContext.createOscillator();
            engine.type = 'sawtooth';
            engine.frequency.value = 42;

            engineFilter =
                engineContext.createBiquadFilter();

            engineFilter.type = 'lowpass';
            engineFilter.frequency.value = 240;

            engineGain = engineContext.createGain();
            engineGain.gain.value = 0;

            engine.connect(engineFilter);
            engineFilter.connect(engineGain);
            engineGain.connect(engineContext.destination);

            engine.start();

            const buffer = engineContext.createBuffer(
                1,
                engineContext.sampleRate * 2,
                engineContext.sampleRate
            );

            const data = buffer.getChannelData(0);

            for(let i=0;i<data.length;i++){
                data[i]=Math.random()*2-1;
            }

            const tyres = engineContext.createBufferSource();
            tyres.buffer=buffer;
            tyres.loop=true;

            const tyreFilter=engineContext.createBiquadFilter();
            tyreFilter.type='lowpass';
            tyreFilter.frequency.value=650;

            tyreGain=engineContext.createGain();
            tyreGain.gain.value=0;

            tyres.connect(tyreFilter);
            tyreFilter.connect(tyreGain);
            tyreGain.connect(engineContext.destination);
            tyres.start();
        } catch(error) {
            console.warn('Engine audio unavailable',error);
        }
    }

    function begin(done) {
        if(active) return;

        if(!prepareCar()) {
            done?.();
            return;
        }

        callback = done;
        active = true;
        elapsed = 0;
        startedAt = performance.now();

        car.position.copy(originalPosition);
        car.rotation.copy(originalRotation);

        const heading = path.getTangentAt(0);
        car.rotation.y = Math.atan2(
            heading.x,heading.z
        );

        player.resetMovement();
        player.controls.enabled = false;

        sound.setMemoryMix?.(0);

        overlay.style.display = 'block';
        fade.style.opacity = 1;
        title.style.opacity = 0;

        startEngine();

        sadMusic.currentTime = 0;
        sadMusic.play().catch(console.warn);
    }

    function update(dt) {
        if(!active) return camera;

        elapsed = (performance.now()-startedAt)/1000;

        const t = elapsed;

        sadMusic.volume = .20 *
            THREE.MathUtils.smoothstep(t,0,1.8) *
            (1-THREE.MathUtils.smoothstep(t,11,13));

        const progress = THREE.MathUtils.clamp(
            (t-1.2)/8,0,1
        );

        const distance = Math.pow(progress,1.15);

        const pos = path.getPointAt(distance);
        const direction = path.getTangentAt(distance);

        car.position.copy(pos);

        car.rotation.y = Math.atan2(
            direction.x,direction.z
        );

        car.updateMatrixWorld(true);

        const wheelAngle =
            distance*path.getLength()/.335;

        for(const wheel of wheels) {
            wheel.rotation.x = wheelAngle;
        }

        for(const light of lights) {
            if(light.isSpotLight) {
                light.intensity = t>.7 ? 65 : 0;
            } else if(light.isPointLight) {
                light.intensity = t>.7 ? .35 : 0;
            } else {
                light.visible = t>.7;
            }
        }

        if(engineGain) {
            const now = engineContext.currentTime;

            if(tyreGain){
                tyreGain.gain.setTargetAtTime(
                    progress*.025*
                    (1-THREE.MathUtils.smoothstep(t,7,9)),
                    now,.25
                );
            }

            engine.frequency.setTargetAtTime(
                42+progress*65,now,.4
            );

            engineGain.gain.setTargetAtTime(
                t<.7 ? 0 :
                t>7 ? .035*(1-progress) : .035,
                now,.5
            );
        }

        function local(x,y,z) {
            return car.localToWorld(
                new THREE.Vector3(x,y,z)
            );
        }




        // One continuous rear tracking shot.
        const pullback = THREE.MathUtils.smoothstep(
            t,1.2,8
        );

        view.fov = 48+pullback*4;

        view.position.copy(local(
            -1.4*(1-pullback),
            2.1+pullback*1.9,
            -5.5-pullback*3.5
        ));

        view.lookAt(local(
            0,.85,.5+pullback
        ));

        view.aspect = camera.aspect;
        view.updateProjectionMatrix();

        fade.style.opacity = Math.max(
            1-THREE.MathUtils.smoothstep(t,0,.7),
            THREE.MathUtils.smoothstep(t,7.5,9)
        );

        title.style.opacity =
            THREE.MathUtils.smoothstep(t,9,10);

        if(t>=13) finish();

        return view;
    }

    function finish() {
        sadMusic.pause();
        sadMusic.volume = 0;
        active = false;

        if(engineContext) {
            engineContext.close().catch(()=>{});
            engineContext = null;
            engineGain = null;
        }

        overlay.style.display = 'none';

        car.position.copy(originalPosition);
        car.rotation.copy(originalRotation);

        for(const wheel of wheels) {
            wheel.rotation.x=0;
        }

        for(const light of lights) {
            if(light.isLight) light.intensity=0;
            else light.visible=false;
        }

        avani.sitAt(-2.48,4.40,-5.1,Math.PI/2);

        callback?.();
    }

    return {
        begin,
        update,
        get active(){return active;}
    };
}
