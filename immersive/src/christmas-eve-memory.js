import { avaniLine, watchAvani, watchAvaniOnce, avaniStep, avaniBusy } from './avani-voice.js';
import { taraLine, taraCaption, taraBusy, stopTara } from './tara-voice.js';
import { watchVoice } from './voice-lines.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import taraFile from './characters/tara-animated.glb?url';

export function createChristmasEveMemory({
    scene,camera,player,cast,avani,objective,crosshair,exterior
}){
    let active=false, elapsed=0, stage='intro';
    let tara=null, mixer=null, audio=null;

    const overlay=document.createElement('div');
    overlay.style.cssText=`
        position:fixed;inset:0;background:black;
        z-index:290;pointer-events:none;
        display:none;opacity:1;
        transition:opacity 1.8s;
        color:#eee;text-align:center;
        font:24px Georgia;align-items:center;
        justify-content:center;
    `;
    document.body.appendChild(overlay);

    const subtitle=document.createElement('div');
    watchAvani(subtitle,'confront');
    subtitle.style.cssText=`
        position:fixed;bottom:12%;left:10%;right:10%;
        text-align:center;color:white;z-index:291;
        font:21px Georgia;text-shadow:0 2px 8px black;
        pointer-events:none;display:none;
    `;
    document.body.appendChild(subtitle);
    watchVoice(subtitle, false);


    const board=scene.getObjectByName(
        'Cutting board with chef knife'
    );

    const originalKnife=scene.getObjectByName(
        'Chef knife resting flat on board'
    );

    const fruit=new THREE.Group();
    fruit.visible=false;
    board?.add(fruit);

    const flesh=new THREE.MeshStandardMaterial({
        color:0xffe4ac,roughness:.8
    });

    const peel=new THREE.MeshStandardMaterial({
        color:0xb52b22,roughness:.55
    });

    const orange=new THREE.MeshStandardMaterial({
        color:0xffa32b,roughness:.75
    });

    function piece(geo,mat,x,y,z){
        const mesh=new THREE.Mesh(geo,mat);
        mesh.position.set(x,y,z);
        mesh.castShadow=true;
        fruit.add(mesh);
        return mesh;
    }

    // Apple wedges with red peel.
    for(let i=0;i<5;i++){
        const x=-.105+i*.035;
        const wedge=piece(
            new THREE.SphereGeometry(
                .038,20,12,0,Math.PI/3
            ),flesh,x,.052,.062
        );
        wedge.scale.set(.65,.55,1);
        wedge.rotation.y=i*.22;

        const skin=piece(
            new THREE.SphereGeometry(
                .039,20,12,0,Math.PI/3,
                Math.PI*.34,Math.PI*.32
            ),peel,x,.052,.062
        );
        skin.scale.copy(wedge.scale);
        skin.rotation.copy(wedge.rotation);
    }

    // Small orange pieces.
    for(let i=0;i<4;i++){
        const slice=piece(
            new THREE.SphereGeometry(
                .026,16,12,0,Math.PI/2
            ),orange,-.10+i*.052,.05,-.065
        );
        slice.scale.y=.65;
        slice.rotation.y=i*.7;
    }

    const handRig=new THREE.Group();
    handRig.visible=false;
    camera.add(handRig);

    const skinMat=new THREE.MeshStandardMaterial({
        color:0xb98668,roughness:.82
    });

    const sleeveMat=new THREE.MeshStandardMaterial({
        color:0x70564b,roughness:1
    });

    function handPart(geo,mat,x,y,z){
        const mesh=new THREE.Mesh(geo,mat);
        mesh.position.set(x,y,z);
        handRig.add(mesh);
        return mesh;
    }

    handPart(
        new THREE.CapsuleGeometry(.038,.16,6,12),
        sleeveMat,.025,-.10,.06
    ).rotation.x=.7;

    const palm=handPart(
        new THREE.SphereGeometry(.042,20,16),
        skinMat,0,0,0
    );
    palm.scale.set(.8,1,.75);

    for(let i=0;i<4;i++){
        const finger=handPart(
            new THREE.CapsuleGeometry(.009,.026,4,8),
            skinMat,.025,-.025+i*.015,-.018
        );
        finger.rotation.z=Math.PI/2;
    }

    handPart(
        new THREE.CapsuleGeometry(.013,.025,5,10),
        skinMat,-.025,.018,-.018
    ).rotation.z=-.65;

    if(originalKnife){
        const heldKnife=originalKnife.clone(true);
        heldKnife.position.set(.085,.015,-.025);
        heldKnife.rotation.set(Math.PI/2,0,.12);
        handRig.add(heldKnife);
    }

    const doorPrompt=document.createElement('div');
    doorPrompt.style.cssText=`
        position:fixed;left:50%;top:60%;
        transform:translateX(-50%);
        background:rgba(20,16,12,.85);
        padding:10px 18px;border-radius:5px;
        color:#f4ddbe;font:15px system-ui;
        z-index:292;display:none;
        pointer-events:none;
    `;
    doorPrompt.textContent='E · Open door';
    document.body.appendChild(doorPrompt);

    function nearDoor(){
        return Math.hypot(
            camera.position.x,
            camera.position.z-7
        )<2.2;
    }

    window.addEventListener('keydown',e=>{
        if(!active || stage!=='door' ||
           e.code!=='KeyE' || e.repeat ||
           !nearDoor())return;

        e.preventDefault();
        exterior.openDoor();
    });

    function knock(){
        try{
            audio ||= new AudioContext();
            audio.resume();
            for(let i=0;i<3;i++){
                const t=audio.currentTime+i*.29;
                const osc=audio.createOscillator();
                const gain=audio.createGain();
                osc.type='sine';
                osc.frequency.setValueAtTime(155,t);
                osc.frequency.exponentialRampToValueAtTime(65,t+.12);
                gain.gain.setValueAtTime(.45,t);
                gain.gain.exponentialRampToValueAtTime(.001,t+.18);
                osc.connect(gain);
                gain.connect(audio.destination);
                osc.start(t);
                osc.stop(t+.2);
            }
        }catch(e){console.warn(e);}
    }

    async function loadTara(){
        const gltf=await new GLTFLoader().loadAsync(taraFile);
        tara=new THREE.Group();
        const model=gltf.scene;
        const box=new THREE.Box3().setFromObject(model);
        model.scale.setScalar(1.65/(box.max.y-box.min.y));
        model.updateMatrixWorld(true);
        model.position.y=-new THREE.Box3()
            .setFromObject(model).min.y;
        tara.add(model);

        // Volumetric hand-knitted winter scarf.
        const scarf=new THREE.Group();
        scarf.name='Tara knitted burgundy scarf';

        const canvas=document.createElement('canvas');
        canvas.width=canvas.height=512;
        const ctx=canvas.getContext('2d');

        const bumpCanvas=document.createElement('canvas');
        bumpCanvas.width=bumpCanvas.height=512;
        const bump=bumpCanvas.getContext('2d');

        ctx.fillStyle='#581a2b';
        ctx.fillRect(0,0,512,512);
        bump.fillStyle='#383838';
        bump.fillRect(0,0,512,512);

        // Individual knitted stitches.
        for(let x=0;x<512;x+=16){
            for(let y=0;y<512;y+=20){
                const variation=Math.sin(x*17+y*13)*9;

                for(const side of [-1,1]){
                    ctx.strokeStyle=
                        `rgb(${137+variation},${32+variation*.3},${49+variation*.5})`;
                    ctx.lineWidth=6;
                    ctx.lineCap='round';

                    ctx.beginPath();
                    ctx.moveTo(x+8,y+17);
                    ctx.bezierCurveTo(
                        x+8+side*7,y+10,
                        x+8+side*6,y+4,
                        x+8+side*3,y+1
                    );
                    ctx.stroke();

                    bump.strokeStyle='#d0d0d0';
                    bump.lineWidth=5;
                    bump.lineCap='round';
                    bump.beginPath();
                    bump.moveTo(x+8,y+17);
                    bump.quadraticCurveTo(
                        x+8+side*8,y+7,
                        x+8+side*3,y+1
                    );
                    bump.stroke();
                }
            }
        }

        const knit=new THREE.CanvasTexture(canvas);
        knit.colorSpace=THREE.SRGBColorSpace;
        knit.wrapS=knit.wrapT=THREE.RepeatWrapping;
        knit.anisotropy=8;

        const relief=new THREE.CanvasTexture(bumpCanvas);
        relief.wrapS=relief.wrapT=THREE.RepeatWrapping;

        const wool=new THREE.MeshStandardMaterial({
            map:knit,
            bumpMap:relief,
            bumpScale:.0025,
            roughness:1,
            metalness:0,
            side:THREE.DoubleSide
        });

        const stripe=wool.clone();
        stripe.color.set('#d4a49a');

        const darkStripe=wool.clone();
        darkStripe.color.set('#743b47');

        // Closed fabric volume with an elliptical cross-section.
        function paddedFabric(parent,points,width,depth,striped=false){
            const curve=new THREE.CatmullRomCurve3(
                points.map(p=>new THREE.Vector3(...p))
            );

            const rows=72,sides=24;
            const vertices=[],uv=[],indices=[];
            const geo=new THREE.BufferGeometry();

            for(let i=0;i<=rows;i++){
                const t=i/rows;
                const center=curve.getPoint(t);
                const tangent=curve.getTangent(t).normalize();

                const normal=new THREE.Vector3(
                    center.x,0,center.z
                ).normalize();

                if(normal.lengthSq()<.01)
                    normal.set(0,0,1);

                const across=new THREE.Vector3()
                    .crossVectors(tangent,normal)
                    .normalize();

                if(striped){
                    across.set(1,0,0);
                    across.addScaledVector(
                        tangent,-across.dot(tangent)
                    ).normalize();
                }

                normal.crossVectors(across,tangent)
                    .normalize();

                const taper=1;
                const bunch=1+.018*Math.sin(t*Math.PI);

                for(let j=0;j<=sides;j++){
                    const angle=j/sides*Math.PI*2;

                    const fold=
                        Math.sin(t*Math.PI+j*.52)*.0015+
                        Math.sin(t*Math.PI+j*.8)*.0005;

                    const v=center.clone()
                        .addScaledVector(
                            across,
                            Math.cos(angle)*width*.5*taper*bunch
                        )
                        .addScaledVector(
                            normal,
                            Math.sin(angle)*(depth*.5+fold)
                        );

                    vertices.push(v.x,v.y,v.z);
                    uv.push(j/sides*.65,t*2.5);

                    if(i<rows&&j<sides){
                        const a=i*(sides+1)+j;
                        const b=a+sides+1;
                        indices.push(a,a+1,b,b,a+1,b+1);
                    }
                }
            }

            // Close both ends.
            for(let j=1;j<sides-1;j++){
                indices.push(0,j+1,j);

                const last=rows*(sides+1);
                indices.push(last,last+j,last+j+1);
            }

            geo.setAttribute('position',
                new THREE.Float32BufferAttribute(vertices,3));
            geo.setAttribute('uv',
                new THREE.Float32BufferAttribute(uv,2));
            geo.setIndex(indices);
            geo.computeVertexNormals();

            if(striped){
                for(let i=0;i<rows;i++){
                    const t=i/rows;
                    let mat=0;

                    if(t>.82&&t<.85)mat=1;
                    if(t>.88&&t<.91)mat=2;
                    if(t>.94&&t<.97)mat=1;

                    geo.addGroup(i*sides*6,sides*6,mat);
                }

                geo.addGroup(
                    rows*sides*6,
                    indices.length-rows*sides*6,
                    0
                );
            }

            const mesh=new THREE.Mesh(
                geo,striped?[wool,stripe,darkStripe]:wool
            );

            mesh.castShadow=true;
            mesh.receiveShadow=true;
            parent.add(mesh);
            return mesh;
        }

        // Even, centred neck wraps resting on the collar.
        for(let layer=0;layer<2;layer++){
            const points=[];

            for(let i=0;i<=64;i++){
                const a=i/64*Math.PI*2;

                points.push([
                    Math.cos(a)*(.111+layer*.008),
                    1.375-layer*.034
                        -.009*Math.sin(a)
                        +layer*.009*Math.cos(a),
                    Math.sin(a)*(.108+layer*.008)+.012
                ]);
            }

            paddedFabric(scarf,points,.0736,.0437);
        }

        // Clean front tail, without a separate knot.
        const frontTail=new THREE.Group();
        frontTail.position.set(-.045,1.318,.135);
        scarf.add(frontTail);

        paddedFabric(frontTail,[
            [0,0,0],
            [-.012,-.045,.045],
            [-.020,-.110,.090],
            [-.010,-.180,.115],
            [.005,-.235,.112],
            [.008,-.265,.105]
        ],.145,.028,true);

        // Short tail draped behind the shoulder.
        const shoulderTail=new THREE.Group();
        shoulderTail.position.set(.070,1.355,.065);
        scarf.add(shoulderTail);

        paddedFabric(shoulderTail,[
            [0,0,0],
            [.055,-.012,.035],
            [.090,-.035,.085],
            [.085,-.090,.145],
            [.070,-.155,.175],
            [.065,-.210,.180]
        ],.105,.028,true);

        const fringeTip=wool.clone();
        fringeTip.color.set('#b58a94');

        const fringePivots=[];

        function fringe(parent,x,y,z,width,phase){
            const count=26;

            for(let i=0;i<count;i++){
                const variation=Math.sin(i*12.9898+phase);
                const length=.058+variation*.010;

                const pivot=new THREE.Group();
                pivot.position.set(
                    x+(i/(count-1)-.5)*width,
                    y,
                    z+Math.sin(i*2.3)*.004
                );
                parent.add(pivot);

                const curl=.006*Math.sin(i*4.7);

                const path=new THREE.CatmullRomCurve3([
                    new THREE.Vector3(0,0,0),
                    new THREE.Vector3(
                        curl*.3,-length*.3,.003
                    ),
                    new THREE.Vector3(
                        curl,-length*.7,.006
                    ),
                    new THREE.Vector3(
                        curl*.65,-length,.003
                    )
                ]);

                const geo=new THREE.TubeGeometry(
                    path,8,.0032,6,false
                );

                const strand=new THREE.Mesh(geo,wool);
                strand.castShadow=true;
                strand.receiveShadow=true;
                pivot.add(strand);

                const tip=new THREE.Mesh(
                    new THREE.SphereGeometry(.0022,5,4),
                    fringeTip
                );
                tip.position.copy(path.getPoint(1));
                pivot.add(tip);

                pivot.rotation.z=variation*.13;

                fringePivots.push({
                    pivot,
                    phase:i*.43+phase,
                    tilt:variation*.13
                });
            }
        }

        // Fringe follows each tail and sits beyond its edge.
        fringe(frontTail,.008,-.265,.105,.138,0);
        fringe(shoulderTail,.065,-.210,.180,.098,2);

        tara.userData.scarfFringe=fringePivots;

        tara.add(scarf);
        tara.updateMatrixWorld(true);

        // Preserve garment scale when attaching to the skeleton.
        let neck=null,chest=null;

        model.traverse(o=>{
            if(!o.isBone)return;
            if(/neck$/i.test(o.name))neck=o;
            if(/spine2$|upperchest$/i.test(o.name))chest=o;
        });

        if(chest||neck){
            (chest||neck).attach(scarf);
        }

        tara.userData.scarfTails=[
            frontTail,shoulderTail
        ];



        tara.position.set(0,0,7.85);
        tara.rotation.y=Math.PI;
        tara.visible=false;
        scene.add(tara);
        mixer=new THREE.AnimationMixer(model);
        const clip=gltf.animations.find(
            a=>/standing/i.test(a.name) && !/sitting|seated/i.test(a.name)
        ) || gltf.animations.find(a=>/idle/i.test(a.name) && !/sit|seat|floor/i.test(a.name));
        const talkClip=gltf.animations.find(
            a=>/talk/i.test(a.name) &&
               !/sit|seat|phone/i.test(a.name)
        );

        const walkClip=gltf.animations.find(
            a=>/walk/i.test(a.name) &&
               !/backward/i.test(a.name)
        );

        taraActions={
            idle:clip?mixer.clipAction(clip):null,
            talk:talkClip?mixer.clipAction(talkClip):null,
            walk:walkClip?mixer.clipAction(walkClip):null
        };

        if(!taraActions.talk)
            taraActions.talk=taraActions.idle;

        if(!taraActions.walk)
            taraActions.walk=taraActions.idle;

        taraPose('idle');

        console.log(
            'Tara animations:',
            gltf.animations.map(a=>a.name)
        );
    }


    let confrontationIndex=0;
    let confrontationTime=0;
    let taraActions={};
    let currentAction=null;
    let walkingStart=null;
    let walkingTarget=null;

    function taraPose(name){
        const action=taraActions[name];
        if(!action || action===currentAction)return;

        action.reset().fadeIn(.35).play();

        if(currentAction)
            currentAction.fadeOut(.35);

        currentAction=action;
    }

    const confrontation=[
        ['Avani','Oh my God, you’re here!',3.0,'idle'],
        ['', '',3.5,'walk'],
        ['', '',1.8,'idle'],
        ['Tara','How could you?',2.8,'talk'],
        ['Avani','What happened?',2.5,'idle'],
        ['Tara','I heard him, Avani. I heard him say your name.',5.0,'talk'],
        ['', '',1.8,'idle'],
        ['Tara','Please tell me I’m wrong.',3.5,'talk'],
        ['Avani','Tara, I can explain.',3.0,'idle'],
        ['Tara','It was you? All this time, it was you?',4.5,'talk'],



        ['Avani','I never wanted Dev. I just wanted my best friend back.',5.5,'idle'],
        ['Tara','I was your best friend! How could you do this to me?',5.0,'talk'],
        ['Avani','Please, Tara. Don’t let him get between us. We can go back to normal.',6.5,'idle'],
        ['Tara','Normal? You slept with my husband, Avani!',4.5,'talk'],
        ['Avani','Please, just listen to me.',3.0,'idle'],
        ['Tara','You’ve always been like this. You couldn’t stand me having anyone else in my life.',7.0,'talk'],
        ['Avani','Please don’t leave me.',3.5,'idle'],
        ['', '',1.5,'idle'],
        ['Tara','Never show your face to me again.',4.0,'talk'],
        ['Avani','Tara, please!',2.5,'idle'],
        ['Tara','I’m disgusted to even say your name, Avani.',5.0,'talk'],
        ['', '',2.0,'idle']
    ];

    function startConfrontation(){
        stage='confrontation';
        confrontationIndex=0;
        confrontationTime=0;
        player.resetMovement();
        player.controls.pointerSpeed=0;
        objective.hidden=true;
        crosshair.hidden=true;
    }

    function updateConfrontation(dt){
        const line=confrontation[confrontationIndex];

        if(!line){
            subtitle.textContent='';
            taraPose('idle');
            stage='confrontation-complete';

            window.dispatchEvent(
                new CustomEvent('tara-confrontation-complete')
            );
            return;
        }

        const [speaker,text,duration,pose]=line;

        if(confrontationTime===0){
            subtitle.textContent=
                speaker?speaker+': '+text:'';

            taraLine('confront', speaker, text);
            taraPose(pose);

            if(pose==='walk'){
                walkingStart=tara.position.clone();
                walkingTarget=new THREE.Vector3(
                    1.1,0,4.65
                );
            }
        }

        confrontationTime+=dt;

        if(pose==='walk' && walkingStart){
            const t=Math.min(
                1,confrontationTime/duration
            );

            tara.position.lerpVectors(
                walkingStart,walkingTarget,t
            );

            const direction=walkingTarget.clone()
                .sub(walkingStart);

            tara.rotation.y=Math.atan2(
                direction.x,direction.z
            );

        }else{
            // Tara maintains eye contact with Avani.
            const dx=camera.position.x-tara.position.x;
            const dz=camera.position.z-tara.position.z;

            const targetYaw=Math.atan2(dx,dz);

            const difference=Math.atan2(
                Math.sin(targetYaw-tara.rotation.y),
                Math.cos(targetYaw-tara.rotation.y)
            );

            tara.rotation.y+=difference*
                Math.min(1,dt*4);
        }

        // Smooth first-person attention towards Tara.
        const focus=tara.position.clone();
        focus.y+=1.49;

        const lookMatrix=new THREE.Matrix4().lookAt(
            camera.position,
            focus,
            new THREE.Vector3(0,1,0)
        );

        const desired=new THREE.Quaternion()
            .setFromRotationMatrix(lookMatrix);

        camera.quaternion.slerp(
            desired,Math.min(1,dt*2.8)
        );

        if(confrontationTime>=duration && !avaniBusy('confront') && !taraBusy('confront')){
            confrontationIndex++;
            confrontationTime=0;
        }
    }


    let rageTime=0;
    let heartbeatTime=0;
    let rageAudio=null;
    let knifePicked=false;

    const rageOverlay=document.createElement('div');

    rageOverlay.style.cssText=`
        position:fixed;
        inset:0;
        z-index:280;
        pointer-events:none;
        opacity:0;
        background:radial-gradient(
            ellipse at center,
            transparent 28%,
            rgba(65,0,0,.35) 65%,
            rgba(25,0,0,.94) 100%
        );
    `;

    document.body.appendChild(rageOverlay);

    function heartbeat(){
        try{
            if(!rageAudio)
                rageAudio=new AudioContext();

            if(rageAudio.state==='suspended')
                rageAudio.resume();

            const now=rageAudio.currentTime;

            for(const offset of [0,.16]){
                const osc=rageAudio.createOscillator();
                const gain=rageAudio.createGain();

                osc.type='sine';
                osc.frequency.setValueAtTime(
                    68,now+offset
                );

                osc.frequency.exponentialRampToValueAtTime(
                    32,now+offset+.15
                );

                gain.gain.setValueAtTime(
                    .001,now+offset
                );

                gain.gain.exponentialRampToValueAtTime(
                    .48,now+offset+.025
                );

                gain.gain.exponentialRampToValueAtTime(
                    .001,now+offset+.22
                );

                osc.connect(gain);
                gain.connect(rageAudio.destination);

                osc.start(now+offset);
                osc.stop(now+offset+.24);
            }
        }catch(e){
            console.warn(e);
        }
    }

    const rageDialogue=[
        [0,''],
        [2,'Avani: Don’t say that.'],
        [5,'Tara: I’m leaving.'],
        [8,'Avani: No! You can’t just leave me!'],
        [12,'Tara: Stop it, Avani!'],
        [15,'Avani: Why are you doing this to me?!'],
        [19,'Tara: Stay away from me!'],
        [23,'']
    ];

    let lastShake=new THREE.Quaternion();


    let disturbingDrone=null;

    function canReachKnife(){
        if(!originalKnife)return false;

        const pos=new THREE.Vector3();
        originalKnife.getWorldPosition(pos);

        return Math.hypot(
            camera.position.x-pos.x,
            camera.position.z-pos.z
        )<2.3;
    }

    function startDisturbingMusic(){
        try{
            if(!rageAudio)
                rageAudio=new AudioContext();

            rageAudio.resume();

            const gain=rageAudio.createGain();
            gain.gain.value=.001;
            gain.connect(rageAudio.destination);

            const oscillators=[];

            for(const frequency of [43,47,65.4,92.5]){
                const osc=rageAudio.createOscillator();

                osc.type='sine';
                osc.frequency.value=frequency;
                osc.connect(gain);
                osc.start();

                oscillators.push(osc);
            }

            disturbingDrone={gain,oscillators};

            gain.gain.linearRampToValueAtTime(
                .065,rageAudio.currentTime+8
            );

        }catch(e){
            console.warn(e);
        }
    }

    function beginRage(){
        stage='rage';
        startDisturbingMusic();
        rageTime=0;
        heartbeatTime=0;

        player.resetMovement();
        player.controls.pointerSpeed=0;

        objective.hidden=true;
        crosshair.hidden=true;

        subtitle.textContent='';
        lastShake.identity();
    }

    function updateRage(dt){
        // Hold only the next cut if the line is still playing.
        let step = avaniStep('confront', rageTime, dt, [5, 12, 19]);
        if(taraBusy('confront')){
            const next = rageDialogue.find(([start]) => start > rageTime);
            if(next)step = Math.min(step, Math.max(0, next[0] - rageTime - .00001));
        }
        rageTime += step;

        const strength=Math.min(
            1,.15+rageTime*.045
        );

        heartbeatTime-=dt;

        if(heartbeatTime<=0){
            heartbeat();
            heartbeatTime=.95-strength*.48;
        }

        const pulse=Math.pow(
            Math.max(0,Math.sin(rageTime*10)),
            4
        );

        rageOverlay.style.opacity=
            strength*(.62+pulse*.25);

        const canvas=document.querySelector('canvas');

        if(canvas){
            canvas.style.filter=
                'blur('+(strength*(.25+pulse*1.5))+
                'px) saturate('+
                (1-strength*.3)+')';
        }

        if(rageTime<23){

            let text='';

            for(const [time,line] of rageDialogue){
                if(rageTime>=time)text=line;
            }

            if(subtitle.textContent !== text){
                subtitle.textContent=text;
                taraCaption('confront', text);
            }

            taraPose(
                text.startsWith('Tara:')
                    ?'talk':'idle'
            );

            if(rageTime>4 && rageTime<7){
                tara.rotation.y+=dt*.8;
            }

            if(rageTime>7 && rageTime<23){
                const yaw=Math.atan2(
                    camera.position.x-tara.position.x,
                    camera.position.z-tara.position.z
                );

                const diff=Math.atan2(
                    Math.sin(yaw-tara.rotation.y),
                    Math.cos(yaw-tara.rotation.y)
                );

                tara.rotation.y+=diff*
                    Math.min(1,dt*4);
            }

        }else{
            player.controls.pointerSpeed=.75;
            player.update(dt);

            subtitle.textContent='';
            crosshair.hidden=false;
            objective.hidden=false;
            objective.textContent='Pick up the knife';

            const nearKnife=canReachKnife();

            doorPrompt.textContent='F · Pick up knife';

            doorPrompt.style.display=
                nearKnife?'block':'none';
        }

        const shake=new THREE.Quaternion()
            .setFromEuler(new THREE.Euler(
                Math.sin(rageTime*23)*.012*strength,
                Math.sin(rageTime*17)*.015*strength,
                Math.sin(rageTime*29)*.009*strength
            ));

        camera.quaternion.multiply(shake);
        lastShake.copy(shake);
    }

    window.addEventListener('keydown',event=>{
        if(!active || stage!=='rage')return;
        if(rageTime<23 || event.repeat)return;
        if(event.code!=='KeyF')return;

        const nearKnife=canReachKnife();

        if(!nearKnife || knifePicked)return;

        knifePicked=true;

        if(originalKnife)
            originalKnife.visible=false;

        stage='knife-picked';

        camera.quaternion.multiply(
            lastShake.clone().invert()
        );

        lastShake.identity();

        player.resetMovement();
        player.controls.pointerSpeed=0;

        doorPrompt.style.display='none';
        objective.hidden=true;
        crosshair.hidden=true;

        subtitle.textContent='';

        rageOverlay.style.opacity=.85;

        window.dispatchEvent(
            new CustomEvent('christmas-knife-picked')
        );
    });


    let climaxTime=0;
    let climaxBeat=0;
    let climaxBlackout=false;
    let aftermathShown=false;

    function stopDisturbingMusic(){
        if(!disturbingDrone || !rageAudio)return;

        const now=rageAudio.currentTime;

        disturbingDrone.gain.gain
            .cancelScheduledValues(now);

        disturbingDrone.gain.gain
            .setTargetAtTime(.0001,now,.08);

        for(const osc of disturbingDrone.oscillators){
            try{osc.stop(now+.5);}catch(e){}
        }

        disturbingDrone=null;
    }


    const fatalChoice=document.createElement('button');

    fatalChoice.innerHTML=`
        STAB HER
        <span style="
            display:block;
            margin-top:12px;
            font-size:13px;
            letter-spacing:3px;
            color:#ffffff;
        ">PRESS E</span>
    `;

    fatalChoice.style.cssText=`
        position:fixed;
        left:50%;
        bottom:23%;
        transform:translateX(-50%);
        display:none;
        z-index:295;
        padding:18px 60px;
        background:rgba(35,0,0,.92);
        border:1px solid #a52222;
        color:#ef3535;
        font:bold 25px Georgia;
        letter-spacing:4px;
        cursor:pointer;
    `;

    document.body.appendChild(fatalChoice);

    let kabirStart=null;
    let kabirTarget=null;
    let kabirArrived=false;
    let aftermathShake=new THREE.Quaternion();


    const stabSound=new Audio(
        new URL('../../web/assets/audio/sfx/stab-single.m4a',
        import.meta.url).href
    );

    const thudSound=new Audio(
        new URL('../../web/assets/audio/sfx/thud.mp3',
        import.meta.url).href
    );

    stabSound.preload='auto';
    thudSound.preload='auto';

    stabSound.volume=.85;
    thudSound.volume=.95;


    function impactAudio(){
        stabSound.pause();
        thudSound.pause();

        stabSound.currentTime=0;
        thudSound.currentTime=0;

        stabSound.onended=()=>{
            thudSound.play().catch(console.warn);
        };

        stabSound.play().catch(console.warn);
    }

    let aftermathStain=null;


    function createAftermathStain(){
        tara.updateMatrixWorld(true);

        let chest=null;

        tara.traverse(o=>{
            if(o.isBone &&
               /spine2$|upperchest$/i.test(o.name)){
                chest=o;
            }
        });

        const center=new THREE.Vector3();

        if(chest){
            chest.getWorldPosition(center);
        }else{
            new THREE.Box3()
                .setFromObject(tara)
                .getCenter(center);
        }

        const tex=document.createElement('canvas');
        tex.width=512;
        tex.height=512;

        const ctx=tex.getContext('2d');

        ctx.translate(256,256);
        ctx.scale(1,.76);

        const gradient=ctx.createRadialGradient(
            0,0,12,0,0,225
        );

        gradient.addColorStop(0,'rgba(43,5,5,.92)');
        gradient.addColorStop(.65,'rgba(65,8,8,.85)');
        gradient.addColorStop(1,'rgba(90,10,10,0)');

        ctx.beginPath();

        for(let i=0;i<=180;i++){
            const a=i/180*Math.PI*2;

            const r=205+
                Math.sin(a*5)*12+
                Math.cos(a*9)*7+
                Math.sin(a*17)*4;

            const x=Math.cos(a)*r;
            const y=Math.sin(a)*r;

            if(i===0)ctx.moveTo(x,y);
            else ctx.lineTo(x,y);
        }

        ctx.closePath();
        ctx.fillStyle=gradient;
        ctx.fill();

        const texture=new THREE.CanvasTexture(tex);
        texture.colorSpace=THREE.SRGBColorSpace;

        aftermathStain=new THREE.Mesh(
            new THREE.PlaneGeometry(1.65,1.35),
            new THREE.MeshStandardMaterial({
                map:texture,
                transparent:true,
                roughness:.38,
                metalness:0,
                depthWrite:false,
                polygonOffset:true,
                polygonOffsetFactor:-2,
                polygonOffsetUnits:-2
            })
        );

        aftermathStain.rotation.x=-Math.PI/2;

        aftermathStain.position.set(
            center.x,.004,center.z
        );

        aftermathStain.scale.set(.15,.15,1);

        scene.add(aftermathStain);
    }

    function beginClimax(){
        stage='approach-tara';

        climaxTime=0;
        climaxBeat=0;
        climaxBlackout=false;
        aftermathShown=false;

        player.resetMovement();
        player.controls.pointerSpeed=.85;

        crosshair.hidden=false;

        subtitle.textContent=
            'Tara: Avani… what are you doing?';
        taraCaption('confront', subtitle.textContent);

        taraPose('talk');
    }

    function updateApproach(dt){
        climaxTime+=dt;
        player.update(dt);

        climaxBeat-=dt;

        if(climaxBeat<=0){
            heartbeat();
            climaxBeat=.42;
        }

        rageOverlay.style.opacity=
            .72+Math.sin(climaxTime*12)*.12;

        const distance=Math.hypot(
            camera.position.x-tara.position.x,
            camera.position.z-tara.position.z
        );

        objective.hidden=false;
        objective.textContent='Approach Tara';

        if(distance<1.8 && !taraBusy('confront')){
            stage='final-choice';

            player.resetMovement();
            player.controls.pointerSpeed=0;

            crosshair.hidden=true;
            objective.hidden=true;

            subtitle.textContent=
                'Avani: I just wanted you to stay.';

            fatalChoice.style.display='block';
        }
    }

    function triggerBlackout(){

        aftermathMusic.volume=.15;
        aftermathMusic.loop=true;

        aftermathMusic.play().then(()=>{
            console.log('Horror music started');
        }).catch(error=>{
            console.error('Horror playback failed:',error);
        });


        if(stage!=='final-choice')return;

        fatalChoice.style.display='none';

        stage='climax';
        climaxTime=0;
        climaxBlackout=true;
        aftermathShown=false;
        kabirArrived=false;

        player.resetMovement();
        player.controls.pointerSpeed=0;

        objective.hidden=true;
        crosshair.hidden=true;

        overlay.style.display='flex';
        overlay.style.transition='none';
        overlay.style.opacity=1;
        overlay.textContent='';

        subtitle.textContent='';

        stopDisturbingMusic();
        impactAudio();

        const redFlash=document.createElement('div');

        redFlash.style.cssText=`
            position:fixed;
            inset:0;
            z-index:9999;
            pointer-events:none;
            background:radial-gradient(
                ellipse at center,
                #a20b0b,
                #310000 75%,
                #090000
            );
            opacity:.85;
            transition:opacity .25s ease-out;
        `;

        document.body.appendChild(redFlash);

        requestAnimationFrame(()=>{
            requestAnimationFrame(()=>{
                redFlash.style.opacity=0;
            });
        });

        setTimeout(()=>redFlash.remove(),300);


        rageOverlay.style.opacity=0;

        const canvas=document.querySelector('canvas');
        if(canvas)canvas.style.filter='';

        mixer?.stopAllAction();

        tara.rotation.set(Math.PI/2,0,0);
        tara.position.y=.18;

        const kabir=cast.characters.kabir;

        if(kabir){
            kabirStart=new THREE.Vector3(
                4.85,.02,5.55
            );

            kabirTarget=new THREE.Vector3(
                tara.position.x+1.1,
                .02,
                tara.position.z+.65
            );

            kabir.position.copy(kabirStart);
            kabir.visible=true;

            cast.playKabir('Walk Formal');
        }
    }

    fatalChoice.addEventListener(
        'click',triggerBlackout
    );

    window.addEventListener('keydown',event=>{
        if(stage==='final-choice' &&
           !event.repeat &&
           event.code==='KeyE'){
            triggerBlackout();
        }
    });


    let shockTime=0;

    const shockOverlay=document.createElement('div');

    shockOverlay.style.cssText=`
        position:fixed;
        inset:0;
        z-index:275;
        pointer-events:none;
        display:none;
        background:
            radial-gradient(
                ellipse at center,
                transparent 35%,
                rgba(0,0,0,.25) 75%,
                rgba(0,0,0,.58) 100%
            ),
            linear-gradient(
                to top,
                rgba(190,205,220,.20),
                transparent 19%
            );
    `;

    document.body.appendChild(shockOverlay);

    function updateShock(dt){
        shockTime+=dt;

        shockOverlay.style.display='block';

        shockOverlay.style.opacity=
            .78+Math.sin(shockTime*2.8)*.15;

        const canvas=document.querySelector('canvas');

        if(canvas){
            const blur=.45+
                Math.pow(Math.sin(shockTime*1.7),2)*1.1;

            canvas.style.filter=
                'brightness(.79) blur('+blur+'px)';
        }
    }

    function persistentShock(dt){
        updateShock(dt);

        camera.rotation.order='YXZ';

        camera.rotation.z=
            Math.sin(shockTime*13)*.006;

        aftermathShake.identity();
    }


    let aftermathTime=0;
    let aftermathVoiceHold=0;

    const outdoorStorage=new THREE.Group();
    outdoorStorage.name='Outdoor maintenance storage';
    outdoorStorage.position.set(-4.5,0,8.3);
    outdoorStorage.visible=false;
    scene.add(outdoorStorage);

    function storageBox(w,h,d,x,y,z,color){
        const mesh=new THREE.Mesh(
            new THREE.BoxGeometry(w,h,d),
            new THREE.MeshStandardMaterial({
                color,roughness:.9
            })
        );

        mesh.position.set(x,y,z);
        mesh.castShadow=true;
        mesh.receiveShadow=true;
        outdoorStorage.add(mesh);
        return mesh;
    }

    // Wooden storage bench.
    storageBox(1.65,.12,.65,0,.85,0,0x59402b);

    for(const x of [-.68,.68]){
        for(const z of [-.24,.24]){
            storageBox(.1,.85,.1,x,.425,z,0x493321);
        }
    }

    // Maintenance crate.
    storageBox(.48,.36,.42,-.48,1.09,0,0x806044);

    // Folded household supplies.
    for(let i=0;i<4;i++){
        storageBox(
            .35,.035,.27,
            .45,.93+i*.037,0,
            0x202326
        );
    }

    // Snow on the bench edges.
    storageBox(1.65,.025,.09,0,.925,-.28,0xe1e8ed);



    const aftermathMusic=new Audio(
        import.meta.env.DEV
        ? '/immersive/public/assets/audio/bgm/aftermath.mp3'
        : import.meta.env.BASE_URL+'assets/audio/bgm/aftermath.mp3'
    );

    aftermathMusic.loop=true;
    aftermathMusic.preload='auto';

    window.addEventListener('click',()=>{
        aftermathMusic.volume=0;

        aftermathMusic.play().then(()=>{
            aftermathMusic.pause();
            aftermathMusic.currentTime=0;
            console.log('Horror audio unlocked');
        }).catch(console.error);

    },{once:true});

    aftermathMusic.volume=0;

    let aftermathMusicStarted=false;

    function updateAftermathMusic(dt){

        if(aftermathMusic.paused &&
           !aftermathMusicStarted){

            aftermathMusicStarted=true;

            aftermathMusic.play().then(()=>{
                console.log('Horror soundtrack playing');
            }).catch(error=>{
                aftermathMusicStarted=false;
                console.error(error);
            });
        }

        aftermathMusic.volume=Math.min(
            .15,aftermathMusic.volume+dt*.08
        );
    }


    let kabirExitStart=null;
    let kabirReturned=false;
    let reactionPose='';

    function faceTarget(actor,target,dt){
        const yaw=Math.atan2(
            target.x-actor.position.x,
            target.z-actor.position.z
        );

        const diff=Math.atan2(
            Math.sin(yaw-actor.rotation.y),
            Math.cos(yaw-actor.rotation.y)
        );

        actor.rotation.y+=diff*Math.min(1,dt*4);
    }

    function kabirReaction(name){
        if(reactionPose===name)return;
        reactionPose=name;
        cast.playKabir(name);
    }

    function updateKabirReaction(dt){
        const kabir=cast.characters.kabir;

        if(!kabir || !kabirArrived)return;

        const confronting=
            climaxTime>=12 && climaxTime<20;

        faceTarget(
            kabir,
            confronting?camera.position:tara.position,
            dt
        );

        kabirReaction(
            confronting?'Idle Talking':'Standing 02'
        );

        let head=null;

        kabir.traverse(o=>{
            if(o.isBone && /head$/i.test(o.name))
                head=o;
        });

        if(head && !confronting){
            head.rotateX(.24);
        }
    }

    function beginNextAftermath(){
        stage='next-aftermath';
        aftermathTime=0;
        kabirReturned=false;

        const kabir=cast.characters.kabir;

        if(kabir)
            kabirExitStart=kabir.position.clone();
    }

    function updateNextAftermath(dt){
        updateAftermathMusic(dt);

        const voiceStep = avaniStep(
            'confront', aftermathTime, dt,
            [13, 17, 31, 47]
        );

        if(voiceStep < 0.0001 && dt > 0){
            aftermathVoiceHold += dt;
        }else{
            aftermathVoiceHold = 0;
        }

        aftermathTime += aftermathVoiceHold > 10
            ? dt
            : voiceStep;

        persistentShock(dt);

        const kabir=cast.characters.kabir;

        if(aftermathTime<4){
            subtitle.textContent=
                'Kabir: I’ll bring the car.';

            if(kabir)
                kabirReaction('Idle Talking');

        }else if(aftermathTime<9){

            subtitle.textContent='';

            if(kabir && kabirExitStart){
                const exit=new THREE.Vector3(
                    0,.02,7.5
                );

                faceTarget(kabir,exit,dt);
                kabirReaction('Walk Formal');

                kabir.position.lerpVectors(
                    kabirExitStart,
                    exit,
                    Math.min(1,(aftermathTime-4)/5)
                );

                exterior.openDoor();
            }

        }else if(aftermathTime<17){

            if(kabir)kabir.visible=false;

            subtitle.textContent=
                aftermathTime<13
                ?'Avani: Tara… please.'
                :'Avani: What have I done?';

        }else if(aftermathTime<22){

            if(kabir && kabirExitStart){

                kabir.visible=true;

                kabir.position.lerpVectors(
                    new THREE.Vector3(0,.02,7.5),
                    kabirExitStart,
                    Math.min(1,(aftermathTime-17)/5)
                );

                faceTarget(kabir,kabirExitStart,dt);
                kabirReaction('Walk Formal');
            }

            subtitle.textContent='';

        }else if(aftermathTime<27){

            if(!kabirReturned){
                kabirReturned=true;
                exterior.setDoorForCapture(false);
            }

            if(kabir){
                faceTarget(kabir,tara.position,dt);
                kabirReaction('Standing 02');
            }

            subtitle.textContent='Kabir: Tara…';

        }else if(aftermathTime<31){

            subtitle.textContent=
                'Avani: Kabir… what should we do?';

        }else if(aftermathTime<37){

            if(kabir){
                faceTarget(kabir,camera.position,dt);
                kabirReaction('Idle Talking');
            }

            subtitle.textContent=
                "Kabir: Don't panic. We can't take her to the hospital now. She's dead.";

        }else if(aftermathTime<42){

            subtitle.textContent=
                "Kabir: And we can't just bury her here.";

        }else if(aftermathTime<47){

            if(kabir)
                kabirReaction('Standing 02');

            const recovery=Math.min(
                1,(aftermathTime-42)/5
            );

            shockOverlay.style.opacity=1-recovery*.8;

            document.querySelector('canvas').style.filter=
                `brightness(${.79+recovery*.16})`;

            subtitle.textContent=
                "Avani: I'll take care of her.";

        }else if(aftermathTime<52){

            if(kabir)
                kabirReaction('Idle Talking');

            subtitle.textContent=
                "Kabir: I'll get the floor cleaner.";

        }else if(aftermathTime<61){

            subtitle.textContent='';

            if(kabir && kabirExitStart){

                const points=[
                    kabirExitStart.clone(),
                    new THREE.Vector3(2.8,.02,5.3),
                    new THREE.Vector3(2.8,.02,6.5),
                    new THREE.Vector3(0,.02,6.5),
                    new THREE.Vector3(0,.02,9.5)
                ];

                const path=new THREE.CurvePath();

                for(let i=0;i<points.length-1;i++){
                    path.add(new THREE.LineCurve3(
                        points[i],points[i+1]
                    ));
                }

                const t=Math.min(
                    1,(aftermathTime-52)/9
                );

                const next=path.getPointAt(t);

                faceTarget(kabir,next,dt);
                kabirReaction('Walk Formal');

                kabir.position.copy(next);

                if(next.z>6.1)
                    exterior.openDoor();
            }

        }else{

            if(kabir)kabir.visible=false;

            exterior.setDoorForCapture(false);

            camera.quaternion.multiply(
                aftermathShake.clone().invert()
            );

            aftermathShake.identity();

            shockOverlay.style.display='none';
            document.querySelector('canvas').style.filter='';

            player.resetMovement();
            player.controls.pointerSpeed=.85;

            crosshair.hidden=false;
            subtitle.textContent='';

            stage='aftermath-exploration';

            window.dispatchEvent(
                new CustomEvent(
                    'christmas-coverup-ready'
                )
            );
        }
    }




    function updateClimax(dt){
        climaxTime+=avaniStep('confront',climaxTime,dt,[5,12,25,30]);

        if(climaxTime<3)return;
        updateShock(dt);

        if(aftermathStain){
            const spread=Math.min(
                1, .15+.85*(1-Math.pow(1-Math.min(1,(climaxTime-3)/8),3))
            );

            aftermathStain.scale.set(
                spread,spread,1
            );
        }


        if(!aftermathShown){
            aftermathShown=true;
            createAftermathStain();
            overlay.style.transition='opacity 1.8s';
            overlay.style.opacity=0;
        }

        const kabir=cast.characters.kabir;

        if(kabir && kabirStart && kabirTarget &&
           !kabirArrived){

            const t=Math.min(
                1,(climaxTime-3)/2.2
            );

            kabir.position.lerpVectors(
                kabirStart,kabirTarget,t
            );

            kabir.rotation.y=Math.atan2(
                kabirTarget.x-kabirStart.x,
                kabirTarget.z-kabirStart.z
            );

            if(t>=1){
                kabirArrived=true;
                cast.playKabir('Idle Talking');
            }
        }

        updateKabirReaction(dt);

        camera.quaternion.multiply(
            aftermathShake.clone().invert()
        );

        const focus=tara.position.clone();
        focus.y+=.25;

        const matrix=new THREE.Matrix4().lookAt(
            camera.position,
            focus,
            new THREE.Vector3(0,1,0)
        );

        camera.quaternion.slerp(
            new THREE.Quaternion()
                .setFromRotationMatrix(matrix),
            Math.min(1,dt*1.5)
        );

        aftermathShake.setFromEuler(
            new THREE.Euler(
                Math.sin(climaxTime*22)*.028,
                Math.sin(climaxTime*17)*.022,
                Math.sin(climaxTime*28)*.016
            )
        );

        camera.quaternion.multiply(
            aftermathShake
        );

        if(climaxTime<5){
            subtitle.textContent='Avani: Tara…?';
        }else if(climaxTime<8){
            subtitle.textContent='Kabir: TARA! NO!';
        }else if(climaxTime<12){
            subtitle.textContent=
                'Avani: I’m sorry… I’m so sorry.';
        }else if(climaxTime<17){
            subtitle.textContent=
                'Kabir: Avani! What did you do?!';
        }else if(climaxTime<20){
            subtitle.textContent='Kabir: WHY?!';
        }else if(climaxTime<25){
            subtitle.textContent=
                'Avani: I love you. I really do.';
        }else if(climaxTime<30){
            subtitle.textContent=
                'Avani: I’m so sorry, Tara.';
        }else{
            subtitle.textContent='';

            camera.quaternion.multiply(
                aftermathShake.clone().invert()
            );

            aftermathShake.identity();

            beginNextAftermath();

            window.dispatchEvent(
                new CustomEvent(
                    'christmas-aftermath-ready'
                )
            );
        }
    }

    window.addEventListener(
        'christmas-knife-picked',
        beginClimax
    );

    function begin(){
        if(active)return;
        active=true;
        elapsed=0;
        stage='intro';
        exterior.setDoorForCapture(false);

        // Only one parked car during Christmas 2025.
        scene.traverse(obj=>{
            if(/^Parked car [0-9]+$/.test(obj.name)){
                obj.visible=obj.name==='Parked car 1';
            }
        });

        fruit.visible=true;
        handRig.visible=false;
        if(originalKnife)originalKnife.visible=true;

        for(const npc of Object.values(cast.characters))
            npc.visible=false;

        avani.body.visible=false;
        player.setGhostMode(false);
        player.resetMovement();
        player.controls.enabled=true;
        player.controls.pointerSpeed=1;

        camera.position.set(-4.25,1.7,3.70);
        camera.lookAt(-5.38,.90,3.70);

        objective.hidden=true;
        crosshair.hidden=true;

        overlay.style.display='flex';
        overlay.style.opacity=1;
        overlay.textContent='24 December 2025 · Shimla';

        subtitle.style.display='block';
        subtitle.textContent='';

        loadTara().catch(console.error);
    }


    let diaryTime=0;

    let finalDiaryTime=0;

    function beginFinalDiaryMemory(){
        stage='final-diary-memory';
        finalDiaryTime=0;

        player.resetMovement();
        player.controls.enabled=false;

        objective.hidden=true;
        crosshair.hidden=true;
        subtitle.textContent='';

        overlay.textContent='';
        overlay.style.display='flex';
        overlay.style.opacity=0;

        montageFireAudio.volume=.5;
        montageFireAudio.play().catch(()=>{});
    }

    function updateFinalDiaryMemory(dt){
        finalDiaryTime+=dt;

        if(finalDiaryTime>=3){
            overlay.style.opacity=1;
        }

        if(finalDiaryTime>=5){
            overlay.textContent=
                "Some memories never disappear.";

            aftermathMusic.volume=Math.max(
                0,aftermathMusic.volume-dt*.2
            );

            montageFireAudio.volume=Math.max(
                0,montageFireAudio.volume-dt*.15
            );
        }

        if(finalDiaryTime>=10){
            aftermathMusic.pause();
            montageFireAudio.pause();

            overlay.textContent='';
            stage='historical-memory-finished';

            window.dispatchEvent(
                new Event('historical-memory-complete')
            );
        }
    }



    let historicalNotebook=null;

    function createHistoricalNotebook(){
        const book=new THREE.Group();

        const leather=new THREE.MeshStandardMaterial({
            color:0x493023,roughness:.92
        });

        const paper=new THREE.MeshStandardMaterial({
            color:0xe1d4b7,roughness:1
        });

        function piece(w,h,d,x,y,z,material){
            const mesh=new THREE.Mesh(
                new THREE.BoxGeometry(w,h,d),
                material
            );
            mesh.position.set(x,y,z);
            book.add(mesh);
            return mesh;
        }

        piece(.32,.018,.23,0,0,0,leather);

        for(const side of [-1,1]){
            piece(.149,.018,.215,
                side*.078,.018,0,paper);
        }

        const ink=new THREE.MeshBasicMaterial({
            color:0x65594a
        });

        for(const side of [-1,1]){
            for(let i=0;i<12;i++){
                piece(.105-(i%3)*.012,.001,.002,
                    side*.078,.028,-.085+i*.014,ink);
            }
        }

        book.rotation.y=Math.PI/2;
        book.position.set(-2.30,4.99,-5.1);
        scene.add(book);

        return book;
    }



    let montageTime=0;
    let montageGlow=null;

    const montageFireAudio=new Audio(
        import.meta.env.DEV
        ? '/immersive/public/assets/audio/sfx/fireplace.mp3'
        : import.meta.env.BASE_URL+
          'assets/audio/sfx/fireplace.mp3'
    );

    montageFireAudio.loop=true;
    montageFireAudio.volume=.65;



    window.addEventListener(
        'historical-diary-cinematic',()=>{
            if(!active)return;

            stage='historical-montage';
            montageTime=0;

            player.resetMovement();
            player.controls.enabled=false;

            if(tara)tara.visible=false;

            player.placeUpstairs(1.1,2.8);

            objective.hidden=true;
            crosshair.hidden=true;
            subtitle.textContent='';
        }
    );

    function updateHistoricalMontage(dt){
        montageTime+=dt;

        if(montageTime<4){
            camera.position.set(1.1,1.65,2.8);
            camera.lookAt(1.1,.03,4.65);

            if(tara)tara.visible=false;

        }else if(montageTime<10){


            if(!player.inAttic){
                player.placeAttic(-.15,4.3);
            }

            const stove=scene.getObjectByName(
                'attic-broken-furnace'
            );

            const y=camera.position.y;

            if(stove){
                stove.updateWorldMatrix(true,true);

                const center=new THREE.Box3()
                    .setFromObject(stove)
                    .getCenter(new THREE.Vector3());

                camera.position.set(
                    center.x+1.35,
                    center.y+.45,
                    center.z-1.25
                );

                camera.lookAt(center);
            }

            if(montageFireAudio.paused){
                montageFireAudio.play().catch(()=>{});
            }

            if(!montageGlow){
                montageGlow=new THREE.PointLight(
                    0xff7020,5,3.5,2
                );

                montageGlow.position.set(
                    -1.1,y-.8,5.65
                );

                scene.add(montageGlow);
            }

            montageGlow.intensity=
                4.5+Math.sin(montageTime*17)*.65;

        }else{


            montageFireAudio.pause();
            montageFireAudio.currentTime=0;

            if(montageGlow){
                scene.remove(montageGlow);
                montageGlow=null;
            }

            window.dispatchEvent(
                new Event('historical-bedroom-start')
            );
        }
    }



    window.addEventListener(
        'historical-bedroom-start',()=>{
            if(!active)return;

            stage='historical-diary';
            diaryTime=0;

            if(tara)tara.visible=false;

            player.placeUpstairs(-2.1,-5.1);
            player.resetMovement();
            player.controls.enabled=false;

            avani.sitAt(
                -2.48,4.40,-5.1,Math.PI/2
            );

            avani.body.visible=true;
            camera.layers.enable(1);

            camera.position.set(-1.25,5.25,-3.65);
            camera.lookAt(-2.48,5.35,-5.1);

            objective.hidden=true;
            crosshair.hidden=true;
        }
    );

    function updateHistoricalDiary(dt){

        objective.hidden=true;
        crosshair.hidden=true;

        const bedroomDoor=scene.getObjectByName(
            'Clickable bedroom door'
        );

        if(bedroomDoor){
            const progress=THREE.MathUtils.clamp(
                (diaryTime-1.5)/1.2,0,1
            );

            const smooth=progress*progress*(3-2*progress);

            bedroomDoor.userData.setScriptedAngle(
                Math.PI/2*smooth
            );
            bedroomDoor.updateWorldMatrix(true,true);
        }



        if(!historicalNotebook){
            historicalNotebook=createHistoricalNotebook();
        }

        historicalNotebook.visible=diaryTime<31;

        camera.position.set(-.85,5.45,-5.95);
        camera.lookAt(-2.15,5.15,-4.65);


        diaryTime += avaniStep('confront', diaryTime, dt, [14, 23]);
        avani.setSpeaking(
            (diaryTime>=9 && diaryTime<14) ||
            (diaryTime>=20 && diaryTime<23)
        );

        avani.update(dt);

        avani.body.traverse(node=>{
            if(!node.isBone)return;

            if(/head$/i.test(node.name)){
                node.rotation.x=diaryTime<6?.18:.02;
                node.rotation.y=diaryTime<6?0:-.30;
            }
        });

        const kabir=cast.characters.kabir;


        if(kabir){
            kabir.visible=diaryTime>=3;

            if(diaryTime>=3 && diaryTime<6){
                const t=THREE.MathUtils.clamp(
                    (diaryTime-3)/3,0,1
                );

                const doorwayX=-1.525;

                if(t<.75){
                    const walk=t/.75;

                    kabir.position.set(
                        doorwayX,
                        3.85,
                        THREE.MathUtils.lerp(
                            -2.45,-3.85,walk
                        )
                    );

                    kabir.rotation.y=Math.PI;

                }else{
                    const turn=(t-.75)/.25;

                    kabir.position.set(
                        THREE.MathUtils.lerp(
                            doorwayX,-1.65,turn
                        ),
                        3.85,
                        THREE.MathUtils.lerp(
                            -3.85,-4.0,turn
                        )
                    );

                    kabir.rotation.y=Math.atan2(
                        -.125,-.15
                    );
                }

                cast.playKabir('Walk Formal');

            }else if(diaryTime>=6){
                kabir.position.set(-1.65,3.85,-4.0);

                kabir.rotation.y=Math.atan2(
                    -2.48-kabir.position.x,
                    -5.1-kabir.position.z
                );

                const speaking=
                    diaryTime<9 ||
                    (diaryTime>=14 && diaryTime<20) ||
                    (diaryTime>=23 && diaryTime<31);

                cast.playKabir(
                    speaking?'Idle Talking':'Standing 02'
                );
            }
        }

        const lines=[
            [0,6,''],
            [6,9,'Kabir: What are you doing?'],
            [9,14,'Avani: I wrote down what happened.'],
            [14,20,"Kabir: Avani, that's evidence! If anyone finds it, you're done."],
            [20,23,'Avani: Kabir...'],
            [23,31,"Kabir: I've already lost Tara. I can't lose you too. You're all I have left."]
        ];

        const line=lines.find(
            l=>diaryTime>=l[0] && diaryTime<l[1]
        );

        subtitle.textContent=line?line[2]:'';


        if(diaryTime>=31){
            stage='diary-return';

            overlay.style.opacity=0;
            overlay.style.display='none';
            subtitle.textContent='';

            if(historicalNotebook)
                historicalNotebook.visible=false;

            avani.setSpeaking(false);
            avani.leaveDinner();

            player.placeUpstairs(-2.1,-5.1);
            player.resetMovement();
            player.controls.enabled=true;
            player.pointerSpeed=.85;

            camera.layers.disable(1);
            camera.lookAt(-2.1,5.55,-3.3);

            objective.hidden=false;
            objective.textContent='Return to the attic';
            crosshair.hidden=false;
        }
    }

    function update(dt){

        if(active && stage==='intro' &&
            cast.characters.kabir &&
            new URLSearchParams(location.search)
                .has('bedroom2025')){

            overlay.style.opacity=0;
            overlay.textContent='';

            window.dispatchEvent(
                new Event('historical-bedroom-start')
            );

            return;
        }




        if(active && stage==='historical-memory-finished'){
            return;
        }

        if(active && stage==='final-diary-memory'){
            updateFinalDiaryMemory(dt);
            return;
        }

        if(active && stage==='diary-return'){

            if(player.inAttic){
                beginFinalDiaryMemory();
                return;
            }


            player.update(dt);
            objective.hidden=false;
            objective.textContent='Return to the attic';
            return;
        }



        if(active && stage==='historical-diary'){
            avani.body.visible=true;
            camera.layers.enable(1);
            updateHistoricalDiary(dt);
            return;
        }



        if(stage==='historical-montage'){
            updateHistoricalMontage(dt);
            return;
        }


        if(!active)return;

        // Hide present-day characters throughout this memory.
        for(const [name,npc] of Object.entries(cast.characters)){
            if(!npc)continue;

            if(name!=='kabir'){
                npc.visible=false;
            }else if(![
                'climax',
                'aftermath',
                'next-aftermath'
            ].includes(stage)){
                npc.visible=false;
            }
        }

        elapsed+=dt;

        if(stage==='door'){
            objective.hidden=false;
            objective.textContent='Open the front door';
        }else{
            objective.hidden=true;
        }


        if(stage==='intro' && tara &&
           new URLSearchParams(location.search)
               .has('taraAnger')){

            overlay.style.opacity=0;
            overlay.textContent='';

            tara.visible=true;
            tara.position.set(1.1,0,4.65);
            tara.rotation.y=Math.PI;

            camera.position.set(1.1,1.7,2.8);
            camera.lookAt(1.1,1.49,4.65);

            startConfrontation();

            confrontationIndex=confrontation.findIndex(
                line=>line[1]==='How could you?'
            );

            confrontationIndex=Math.max(
                0,confrontationIndex
            );

            return;
        }


        if(stage==='intro' && tara &&
           new URLSearchParams(location.search)
               .has('knifeTest')){

            overlay.style.opacity=0;
            overlay.textContent='';

            tara.visible=true;
            tara.position.set(1.1,0,4.65);
            tara.rotation.y=Math.PI;

            camera.position.set(-4.25,1.7,3.70);
            camera.lookAt(-5.38,.90,3.70);

            knifePicked=false;

            if(originalKnife)
                originalKnife.visible=true;

            beginRage();
            rageTime=23;

            player.controls.pointerSpeed=.75;
            crosshair.hidden=false;

            return;
        }

        mixer?.update(dt);

        // Restrained secondary wool movement.
        if(tara?.userData.scarfTails){
            const time=performance.now()*.001;
            const [front,shoulder]=tara.userData.scarfTails;

            front.rotation.x=Math.sin(time*1.4)*.008;
            front.rotation.z=Math.sin(time*1.1)*.006;

            shoulder.rotation.x=Math.sin(time*1.3+.7)*.006;
            shoulder.rotation.z=Math.sin(time*1.0)*.005;

            // Individual tassels lag slightly behind the tails.
            for(const f of tara.userData.scarfFringe||[]){
                f.pivot.rotation.x=
                    Math.sin(time*2.1+f.phase)*.035;

                f.pivot.rotation.z=f.tilt+
                    Math.sin(time*1.7+f.phase)*.025;
            }

        }


        if(stage==='arrival'){
            if(elapsed>2.5 && !avaniBusy('confront'))
                startConfrontation();
            return;
        }

        if(stage==='confrontation'){
            updateConfrontation(dt);
            return;
        }

        if(stage==='confrontation-complete'){
            beginRage();
            return;
        }

        if(stage==='rage'){
            camera.quaternion.multiply(
                lastShake.clone().invert()
            );

            lastShake.identity();

            updateRage(dt);
            return;
        }

        if(stage==='approach-tara'){
            updateApproach(dt);
            return;
        }

        if(stage==='final-choice'){
            climaxBeat-=dt;

            if(climaxBeat<=0){
                heartbeat();
                climaxBeat=.38;
            }

            return;
        }

        if(stage==='climax'){
            updateClimax(dt);
            return;
        }




        if(stage==='attic-memory'){
            updateAftermathMusic(dt);
            player.update(dt);

            camera.rotation.z=0;

            objective.hidden=false;
            objective.textContent='Find the attic';

            return;
        }

        if(stage==='aftermath-exploration'){
            updateAftermathMusic(dt);
            player.update(dt);

            camera.rotation.z=0;
            outdoorStorage.visible=false;

            objective.hidden=false;
            objective.textContent='Find the storage box';

    if(import.meta.env.DEV &&
        new URLSearchParams(location.search).has('attic2025') &&
        !player.inAttic){
        player.placeAttic(0,-1.52);
    }

            doorPrompt.style.display='none';

            return;
        }


        if(stage==='intro' && tara &&
            cast.characters.kabir &&
            new URLSearchParams(location.search)
                .has('afterCare')){

            overlay.style.opacity=0;
            overlay.textContent='';

            tara.visible=true;
            tara.position.set(1.1,.18,4.65);
            mixer?.stopAllAction();
            tara.rotation.set(Math.PI/2,0,0);

            camera.position.set(1.1,1.7,2.8);
            camera.lookAt(1.1,.3,4.65);

            createAftermathStain();
            aftermathStain.scale.set(1,1,1);

            const kabir=cast.characters.kabir;
            kabir.visible=true;
            kabir.position.set(2.2,.02,5.3);

            beginNextAftermath();

            aftermathTime = new URLSearchParams(location.search)
        .has('attic2025') ? 62 : 47;
            return;
        }

        if(stage==='next-aftermath'){
            updateNextAftermath(dt);
            return;
        }

        if(stage==='diary-transition'){
            return;
        }

        if(stage==='aftermath'){
            persistentShock(dt);
            return;
        }

        if(stage==='knife-picked'){
            return;
        }

        if(stage==='intro'){
            if(elapsed>3){
                overlay.style.opacity=0;
                overlay.textContent='';
                stage='kitchen';
                elapsed=0;
            }
            return;
        }

        if(stage==='kitchen'){
            handRig.position.set(
                .19,
                -.24+Math.sin(elapsed*5)*.025,
                -.48
            );
            handRig.rotation.z=
                -.12+Math.sin(elapsed*5)*.06;

            if(elapsed>3){
                handRig.visible=false;
                if(originalKnife)originalKnife.visible=true;
                knock();
                subtitle.textContent='Avani: Who could that be?';
                objective.hidden=false;
                objective.textContent='Open the front door';
                crosshair.hidden=false;
                stage='door';
                elapsed=0;
            }
            return;
        }

        if(stage==='door'){
            if(elapsed>4 && !avaniBusy('confront'))subtitle.textContent='';
            player.update(dt);
            handRig.position.set(.28,-.38,-.48);
            handRig.rotation.z=-.22;

            doorPrompt.style.display=
                nearDoor()&&!exterior.isOpen()
                    ?'block':'none';

            if(tara)tara.visible=true;

            if(exterior.isOpen()&&tara&&!avaniBusy('confront')){
                stage='arrival';
                elapsed=0;
                player.resetMovement();
                objective.hidden=true;
                crosshair.hidden=true;
                doorPrompt.style.display='none';
                subtitle.textContent='Avani: Tara?!';
            }
        }
    }

    function release(){
        stopTara('confront');
        active=false;
        stage='released';

        overlay.style.display='none';
        subtitle.style.display='none';

        aftermathMusic.pause();
        montageFireAudio.pause();

        if(tara)tara.visible=false;
        if(aftermathStain)aftermathStain.visible=false;
        if(historicalNotebook)historicalNotebook.visible=false;

        outdoorStorage.visible=false;
        fruit.visible=false;
        handRig.visible=false;

        if(originalKnife)originalKnife.visible=true;

        avani.body.visible=false;

        scene.traverse(obj=>{
            if(/^Parked car [0-9]+$/.test(obj.name)){
                obj.visible=true;
            }
        });

        player.setGhostMode(false);
        camera.layers.disable(1);
    }

    return {
        begin,update,release,
        get active(){return active;}
    };
}
