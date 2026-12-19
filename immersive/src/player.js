import { ATTIC_HATCH } from './attic-layout.js';
import { LAYOUT } from './layout-config.js';
import * as THREE from 'three';
import { PointerLockControls } from
    'three/addons/controls/PointerLockControls.js';

export function createPlayer(camera, colliders) {
    const controls = new PointerLockControls(
        camera, document.body
    );

    const keys = new Set();

    let distress=0;
    let ghostMode=false;
    let wobbleTime=0;

    const reducedMotion=window.matchMedia(
        '(prefers-reduced-motion: reduce)'
    );
    const velocity = new THREE.Vector3();
    const forward = new THREE.Vector3();
    const right = new THREE.Vector3();

    camera.position.set(0, 1.7, 4);

    window.addEventListener('keydown', e => {
        keys.add(e.code);
        if (e.code === 'Space' && controls.isLocked) {
            e.preventDefault();
            if (!e.repeat) jumpRequested = true;
        }
    });

    window.addEventListener('keyup', e => {
        keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
        keys.clear();
        velocity.set(0, 0, 0);
    });

    controls.addEventListener('unlock', () => {
        keys.clear();
        velocity.set(0, 0, 0);
    });

    let level = 0;
    let inAttic = false;
    const atticFloor = 8.02;
    let jumpHeight = 0;
    let jumpVelocity = 0;
    let jumpHeld = false;
    let jumpRequested = false;

    function floorHeight(x,z) {
        if(inAttic) return atticFloor;
        if(x >= 4.05 && x <= 5.75 &&
           z <= 5.2 && z >= -2.0) {
            return Math.min(3.85,
                Math.max(0,
                    (5.2-z)/7.2*3.85
                )
            );
        }
        if(level > 3.5 && z <= -2) return 3.85;
        return 0;
    }

    function canMove(x, z) {
        const hatch=ATTIC_HATCH;

        if(inAttic &&
            Math.abs(x-hatch.x)<hatch.width/2+.3 &&
            Math.abs(z-hatch.z)<hatch.depth/2+.3
        ) return false;

        if(inAttic && (
            Math.abs(x) > 1.15 ||
            Math.abs(z) > 6.3
        )) return false;
        const h = floorHeight(x,z);

        if(Math.abs(h-level)>0.35) return false;
        const indoor=x>=-5.5&&x<=5.5&&z>=-6.5&&z<=6.5;
        const grounds=LAYOUT.outdoors.bounds;
        const outsideWalk=h<=.35&&level<=.35&&x>=grounds.minX&&x<=grounds.maxX&&z>=grounds.minZ&&z<=grounds.maxZ;
        const gate=LAYOUT.outdoors.gate;
        const roadWalk=h<=.35&&level<=.35&&z>=grounds.maxZ&&z<=gate.walkEnd&&Math.abs(x-gate.x)<=gate.width/2-.30;
        if(!indoor&&!outsideWalk&&!roadWalk)return false;
        const body = new THREE.Box3(
            new THREE.Vector3(x - 0.3, h + 0.1, z - 0.3),
            new THREE.Vector3(x + 0.3, h + 1.85, z + 0.3)
        );

        return !colliders.some(
            collider => collider.intersectsBox(body)
        );
    }


    let stride = .25, foot = 1;
    const clips = new Map();

    const O = LAYOUT.outdoors;
    const K = LAYOUT.kitchen;

    const tracks = [
        O.path, O.forestTrail, O.road
    ].filter(Boolean).map(r => [
        r.width/2,
        new THREE.CatmullRomCurve3(
            r.points.map(([x,z]) =>
                new THREE.Vector3(x,0,z)
            )
        ).getPoints(180)
    ]);

    function surface(x,z) {
        const on = r => r &&
            Math.abs(x-r.x)<=r.width/2 &&
            Math.abs(z-r.z)<=r.depth/2;

        if(level>=3.84)
            return on(LAYOUT.washroom.floor)
                ? 'tile' : 'wood';

        if(level>0) return 'stairs';

        if(on(LAYOUT.rug) ||
           on(LAYOUT.runner) ||
           on(K.runner)) return 'wool';

        if(on(K.floor)) return 'tile';

        if((Math.abs(x)<=6 && Math.abs(z)<=7.2)
            || on(O.porch)) return 'wood';

        if(on(O.parking) || tracks.some(([r,pts]) =>
            pts.some(p =>
                (x-p.x)**2+(z-p.z)**2<=r*r
            )
        )) return 'grit';

        return 'snow';
    }

    function cabinStep(x,z,fast) {
        if(ghostMode)return;
        const ear = camera.children.find(
            o => o.context && o.getInput
        );

        if(!ear || ear.context.state!=='running') return;

        const ctx=ear.context;
        const kind=surface(x,z);

        foot=-foot;
        const wc = kind==='tile' && level>3.8;
        const key=kind+foot+(wc ? '-wc' : '');

        if(!clips.has(key)) {
            const [hz,knock,scuff,grain] = {
                wood:   [128,.105,.046,0],
                stairs: [98,.12,.055,0],
                tile:   [225,.073,.085,0],
                wool:   [85,.042,.018,0],
                snow:   [74,.035,.032,.093],
                grit:   [105,.06,.055,.065]
            }[kind];

            const clip=ctx.createBuffer(1,6000,24000);
            const a=clip.getChannelData(0);

            let low=0, crunch=0;
            if (kind==='tile') {
                function tileTap(t) {
                    if(t<=0 || t>.12) return 0;

                    const w=2*Math.PI*t*(1+foot*.012);

                    return Math.min(1,t*2400)*(
                        .064*Math.sin(163*w)*Math.exp(-76*t)
                       +.045*Math.sin(422*w)*Math.exp(-115*t)
                       +.040*Math.sin(967*w)*Math.exp(-174*t)
                       +.030*Math.sin(1943*w)*Math.exp(-245*t)
                       +.019*Math.sin(3157*w)*Math.exp(-380*t)
                    );
                }

                for(let i=0;i<a.length;i++) {
                    const t=i/clip.sampleRate;

                    a[i]=tileTap(t)
                        +.30*tileTap((t-.052-foot*.003)*1.08);

                    if(wc) {
                        a[i]+=.14*tileTap(t-.021)
                            +.06*tileTap(t-.037);
                    }
                }
            } else
            if (kind==='wood' || kind==='stairs') {
                const pitch=(kind==='stairs' ? .81 : 1)
                    *(1+foot*.018);

                function woodTap(t) {
                    if(t<=0) return 0;

                    const w=2*Math.PI*pitch*t;

                    return Math.min(1,t*1100)*(
                        .073*Math.sin(107*w)*Math.exp(-39*t)
                       +.051*Math.sin(193*w)*Math.exp(-58*t)
                       +.036*Math.sin(327*w)*Math.exp(-83*t)
                       +.027*Math.sin(681*w)*Math.exp(-155*t)
                       +.018*Math.sin(1237*w)*Math.exp(-320*t)
                    );
                }

                for(let i=0;i<a.length;i++) {
                    const t=i/clip.sampleRate;

                    a[i]=woodTap(t)
                        +.32*woodTap((t-.062-foot*.004)*1.12);
                }
            } else

            for(let i=0;i<a.length;i++) {
                const t=i/24000;
                const n=Math.random()*2-1;

                low+=.16*(n-low);

                if(Math.random()<.009)
                    crunch=Math.random();

                crunch*=.972;

                const press=Math.exp(-31*t)
                    +.46*Math.exp(-47*Math.abs(t-.078));

                const hit=Math.sin(
                    6.283*hz*t*(1.18-.95*t)
                );

                a[i]=Math.min(1,t*400)*(
                    press*(knock*(hit*.42+low)+scuff*n)
                    +grain*(low+crunch*n)*Math.exp(-12*t)
                );
            }

            clips.set(key,clip);
        }

        const src=ctx.createBufferSource();
        const gain=ctx.createGain();

        src.buffer=clips.get(key);
        src.playbackRate.value=.94+Math.random()*.12;

        gain.gain.value=(fast ? .82 : .62)
            *(.9+Math.random()*.2);

        src.connect(gain).connect(ear.getInput());
        src.start();
    }

    function update(dt) {
        if (!controls.isLocked) return;


        const x0=camera.position.x;
        const z0=camera.position.z;

        camera.getWorldDirection(forward);
        forward.y = 0;
        forward.normalize();

        right.crossVectors(forward, camera.up).normalize();

        const direction = new THREE.Vector3();

        if (keys.has('KeyW')) direction.add(forward);
        if (keys.has('KeyS')) direction.sub(forward);
        if (keys.has('KeyD')) direction.add(right);
        if (keys.has('KeyA')) direction.sub(right);

        const sprint =
            keys.has('ShiftLeft') || keys.has('ShiftRight');

        wobbleTime+=dt;

        const speed=(sprint && distress<.35?4.2:2.6)
            *(1-distress*.42);

        direction.normalize().multiplyScalar(speed);

        if(direction.lengthSq()>.001){
            direction.addScaledVector(
                right,
                Math.sin(wobbleTime*3.4)*distress*.65
            );
        }

        velocity.lerp(
            direction, 1 - Math.exp(-(12-distress*8)*dt)
        );

        const x = camera.position.x + velocity.x * dt;
        const z = camera.position.z + velocity.z * dt;

        if (canMove(x, camera.position.z)) {
            camera.position.x = x;
        }

        if (canMove(camera.position.x, z)) {
            camera.position.z = z;
        }

        level = floorHeight(
            camera.position.x,
            camera.position.z
        );


        const space = keys.has('Space');

        if (!inAttic && distress<.55 && jumpRequested && space && !jumpHeld &&
            jumpHeight <= 0.001) {
            jumpVelocity = 3.4;
        }

        jumpRequested = false;
        jumpHeld = space;

        jumpVelocity -= 9.81 * dt;
        jumpHeight += jumpVelocity * dt;

        if (jumpHeight <= 0) {
            jumpHeight = 0;
            jumpVelocity = 0;
        }

        const dx=camera.position.x-x0;
        const dz=camera.position.z-z0;

        const moved=Math.hypot(dx,dz);

        if(jumpHeight>0 || moved<.0001 || !direction.lengthSq()) {
            stride=.25;
        } else {
            stride+=moved;

            const interval =
                level>0 && level<3.84
                    ? .68 : sprint ? 1.08 : .87;

            if(stride>=interval) {
                stride%=interval;

                cabinStep(
                    camera.position.x,
                    camera.position.z,
                    sprint
                );
            }
        }

        camera.position.y += (
            level + (inAttic ? 1.35 : 1.7) + jumpHeight - camera.position.y
        ) * Math.min(dt * 9,1);

        camera.position.y +=
            Math.sin(performance.now() * 0.009) *
            Math.min(velocity.length() / 4, 1) * 0.002;
    }

    return {
        setGhostMode(value){
            ghostMode=Boolean(value);
            keys.clear();
            velocity.set(0,0,0);
            distress=0;
        },
        setDistress(value){
            distress=THREE.MathUtils.clamp(value,0,1);
        },
        placeAttic(x = 0, z = 4.8) {
            inAttic = true;
            level = atticFloor;
            jumpHeight = 0;
            jumpVelocity = 0;
            jumpHeld = false;
            jumpRequested = false;
            camera.position.set(x, atticFloor + 1.35, z);
            keys.clear();
            velocity.set(0,0,0);
        },

        get inAttic() { return inAttic; },

        placeUpstairs(x, z) {
            inAttic = false;
            level = 3.85;
            jumpHeight = 0;
            jumpVelocity = 0;
            jumpHeld = false;
            jumpRequested = false;
            camera.position.set(x, 5.55, z);
            keys.clear();
            velocity.set(0,0,0);
        },
        controls, update, resetMovement() {
        keys.clear();
        velocity.set(0,0,0);
        jumpHeight = 0;
        jumpVelocity = 0;
        jumpHeld = false;
        jumpRequested = false;
    } };
}
