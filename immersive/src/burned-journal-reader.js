import { avaniLine, watchAvani, watchAvaniOnce, avaniBusy } from './avani-voice.js';
import * as THREE from 'three';
import { renderBurnedPage } from './burned-page-renderer.js';
import { burnedEntries, postJournalThoughts } from './burned-entries.js';
import { loadLeatherJournal } from './leather-journal.js';

export function createBurnedJournalReader({
    scene, camera, player, story, sound, avani
}) {
    const objective=document.querySelector('#objective');
    const crosshair=document.querySelector('#crosshair');

    let active=false,completed=false;
    let page=0,elapsed=0;
    let phase='idle';
    let savedPosition,savedQuaternion,savedFov;
    let savedEnabled;
    let thoughtIndex=0;

    const root=new THREE.Group();
    root.name='Physical burnt journal';
    root.visible=false;
    scene.add(root);

    const closed=new THREE.Group();
    root.add(closed);
    loadLeatherJournal(closed);

    const opened=new THREE.Group();
    root.add(opened);
    opened.visible=false;

    const leather=new THREE.MeshStandardMaterial({
        color:0x211b17,
        roughness:.98
    });

    const charcoal=new THREE.MeshStandardMaterial({
        color:0x211b17,
        roughness:1
    });

    function cover(side){
        const pivot=new THREE.Group();
        opened.add(pivot);

        const geo=new THREE.BoxGeometry(
            .225,.012,.32,24,2,32
        );

        const pos=geo.attributes.position;

        for(let i=0;i<pos.count;i++){
            const x=pos.getX(i);
            const z=pos.getZ(i);

            const edge=Math.pow(
                Math.abs(x)/.1125,4
            );

            pos.setY(i,pos.getY(i)
                +edge*.012*Math.sin(z*24+side)
                +Math.sin(z*36+x*40)*.002);

            pos.setX(i,x+Math.sin(z*83)*edge*.003);
        }

        geo.computeVertexNormals();

        const mesh=new THREE.Mesh(geo,leather);
        mesh.position.x=side*.1125;
        mesh.castShadow=true;
        mesh.receiveShadow=true;

        pivot.add(mesh);
        return pivot;
    }

    const leftCover=cover(-1);
    const rightCover=cover(1);

    const spine=new THREE.Mesh(
        new THREE.BoxGeometry(.023,.024,.315),
        charcoal
    );

    opened.add(spine);

    // Exposed binding threads.
    const thread=new THREE.MeshStandardMaterial({
        color:0x76644b,roughness:1
    });

    for(let i=0;i<9;i++){
        const stitch=new THREE.Mesh(
            new THREE.TorusGeometry(.009,.0012,5,12),
            thread
        );

        stitch.rotation.y=Math.PI/2;
        stitch.position.set(0,.012,-.13+i*.032);
        opened.add(stitch);
    }

    const sheets=[];

    for(let i=0;i<8;i++){
        const texture=new THREE.CanvasTexture(
            renderBurnedPage(i)
        );

        texture.colorSpace=THREE.SRGBColorSpace;
        texture.anisotropy=8;

        const geo=new THREE.PlaneGeometry(
            .207,.295,40,48
        );

        geo.rotateX(-Math.PI/2);
        geo.translate(.105,0,0);

        const pos=geo.attributes.position;
        const original=pos.array.slice();

        const mat=new THREE.MeshStandardMaterial({
            map:texture,
            bumpMap:texture,
            bumpScale:.001,
            alphaTest:.45,
            side:THREE.DoubleSide,
            roughness:.96
        });

        mat.side=THREE.FrontSide;

        const reverseCanvas=document.createElement('canvas');
        reverseCanvas.width=texture.image.width;
        reverseCanvas.height=texture.image.height;

        const rc=reverseCanvas.getContext('2d');

        rc.translate(reverseCanvas.width,0);
        rc.scale(-1,1);
        rc.drawImage(renderBurnedPage(i,true),0,0);

        const reverseTexture=new THREE.CanvasTexture(
            reverseCanvas
        );

        reverseTexture.colorSpace=THREE.SRGBColorSpace;
        reverseTexture.anisotropy=8;

        const reverseMaterial=mat.clone();
        reverseMaterial.map=reverseTexture;
        reverseMaterial.bumpMap=reverseTexture;
        reverseMaterial.side=THREE.BackSide;

        const mesh=new THREE.Mesh(geo,mat);

        const reverse=new THREE.Mesh(
            geo,reverseMaterial
        );

        mesh.add(reverse);
        mesh.position.y=.018+(7-i)*.0012;
        mesh.castShadow=true;
        mesh.receiveShadow=true;

        opened.add(mesh);
        sheets.push({mesh,original});
    }


    function deform(index,turn){
        const {mesh,original}=sheets[index];
        const pos=mesh.geometry.attributes.position;

        for(let i=0;i<pos.count;i++){
            const x=original[i*3];
            const z=original[i*3+2];
            const u=Math.max(0,x/.21);

            const angle=turn*Math.PI;
            const curl=Math.sin(angle)*1.15;
            const segments=24;

            let px=0,py=0;
            const step=x/segments;

            for(let k=0;k<segments;k++){
                const local=u*(k+.5)/segments;
                const a=angle+curl*(local-.45);
                px+=Math.cos(a)*step;
                py+=Math.sin(a)*step;
            }

            pos.setXYZ(i,
                px,
                py+Math.pow(u,4)*.003
                    +Math.sin(z*48+index)*.001,
                z
            );
        }

        pos.needsUpdate=true;
        mesh.geometry.computeVertexNormals();
    }

    const subtitle=document.createElement('div');
    watchAvani(subtitle,'journal');
    subtitle.style.cssText=`
        position:fixed;bottom:8%;left:10%;width:80%;
        text-align:center;color:#e9dfce;
        font:italic 21px Georgia,serif;
        text-shadow:0 2px 8px black;
        pointer-events:none;z-index:1300;
    `;

    const hint=document.createElement('div');
    hint.style.cssText=`
        position:fixed;bottom:3%;right:4%;
        color:#d8cbb7;font:15px Georgia,serif;
        text-shadow:0 2px 5px black;
        pointer-events:none;z-index:1300;
    `;

    document.body.append(subtitle,hint);

    let audioContext;

    function rustle(){
        try{
            audioContext ||= new AudioContext();
            audioContext.resume();

            const rate=audioContext.sampleRate;
            const buffer=audioContext.createBuffer(
                1,Math.floor(rate*.85),rate
            );

            const data=buffer.getChannelData(0);

            for(let i=0;i<data.length;i++){
                const t=i/data.length;
                data[i]=(Math.random()*2-1)
                    *Math.sin(Math.PI*t)*.3;
            }

            const source=audioContext.createBufferSource();
            const filter=audioContext.createBiquadFilter();
            const gain=audioContext.createGain();

            source.buffer=buffer;
            filter.type='bandpass';
            filter.frequency.value=1900;
            gain.gain.value=.045;

            source.connect(filter);
            filter.connect(gain);
            gain.connect(audioContext.destination);
            source.start();
        }catch{}
    }

    function changePhase(next){
        phase=next;
        elapsed=0;
    }

    function updatePageVisibility(turning=false){
        sheets.forEach(({mesh},i)=>{
            mesh.visible=
                i===page ||
                i===page-1 ||
                (turning && i===page+1);

            mesh.position.y=.022;

            if(i===page-1){
                mesh.position.y=.024;
            }

            if(turning && i===page+1){
                mesh.position.y=.019;
            }
        });
    }


    function isolatePages(){
        sheets.forEach(({mesh},i)=>{
            mesh.visible=i===page || i===page-1;
            mesh.position.y=.024;
        });
    }

    function readPage(){
        updatePageVisibility();
        isolatePages();
        changePhase('reading');
        hint.textContent=page===7
            ? 'E - Close journal'
            : 'E - Turn page  '+(page+1)+'/8';
    }


    function advance(){
        if(!active||phase!=='reading')return;

        hint.textContent='';
        rustle();

        if(page<7){
            sheets.forEach(({mesh},i)=>{
                mesh.visible=
                    i===page-1 ||
                    i===page ||
                    i===page+1;

                mesh.position.y=
                    i===page?.028:
                    i===page-1?.024:.019;
            });
        }

        changePhase(page===7?'closing':'turning');
    }

    window.addEventListener('keydown',e=>{
        if(e.code!=='KeyE'||e.repeat||!active)return;
        e.preventDefault();
        advance();
    });

    const bookPosition=new THREE.Vector3(
        -2.65,4.88,-5.1
    );

    const readPosition=new THREE.Vector3(
        -2.65,5.46,-4.87
    );

    const readTarget=bookPosition.clone();

    function frameCamera(dt){
        const t=1-Math.exp(-dt*4);
        camera.position.lerp(readPosition,t);
        camera.lookAt(readTarget);
    }

    function finish(){
        root.visible=false;
        subtitle.textContent='';
        hint.textContent='';

        camera.position.copy(savedPosition);
        camera.quaternion.copy(savedQuaternion);
        camera.fov=savedFov;
        camera.updateProjectionMatrix();

        player.controls.enabled=savedEnabled;
        player.resetMovement?.();

        sound.setJournalQuiet?.(false);

        active=false;
        completed=true;

        if(crosshair)crosshair.hidden=false;

        story.collect('post-journal-completed');

        window.dispatchEvent(
            new CustomEvent('post-journal-completed')
        );

        if(!player.controls.isLocked){
            const resume=document.createElement('button');
            resume.textContent='Click to resume';
            resume.style.cssText=`
                position:fixed;bottom:12%;left:50%;
                transform:translateX(-50%);
                z-index:1500;padding:12px 24px;
            `;

            document.body.append(resume);

            resume.onclick=()=>{
                player.controls.lock();
                resume.remove();
            };
        }
    }

    return {
        open(){
            if(active||completed)return;

            active=true;
            page=0;

            savedPosition=camera.position.clone();
            savedQuaternion=camera.quaternion.clone();
            savedFov=camera.fov;
            savedEnabled=player.controls.enabled;

            player.resetMovement?.();
            player.controls.enabled=false;

            sound.setJournalQuiet?.(true);

            objective.hidden=true;
            crosshair.hidden=true;

            root.position.copy(bookPosition);
            root.visible=true;
            closed.visible=false;
            opened.visible=true;
            leftCover.rotation.z=-Math.PI;
            leftCover.position.y=.045;

            sheets.forEach(({mesh},i)=>{
                deform(i,0);
                mesh.visible=i===0;
                mesh.position.y=.022;
            });

            camera.fov=48;
            camera.updateProjectionMatrix();

            changePhase('approach');
        },

        update(dt){
            if(!active)return;

            dt=Math.min(dt,.05);
            elapsed+=dt;

            frameCamera(dt);

            if(phase==='approach'&&elapsed>1.5){

                // Reuse the imported model's leather material.
                closed.traverse(obj=>{
                    if(!obj.isMesh||!/cover/i.test(obj.name))return;

                    const m=Array.isArray(obj.material)
                        ? obj.material[0]:obj.material;

                    if(m?.map){
                        if(!leather.userData.smoked){

                            const soot=document.createElement('canvas');
                            soot.width=1024;
                            soot.height=1024;

                            const ctx=soot.getContext('2d');
                            ctx.drawImage(m.map.image,0,0,1024,1024);

                            ctx.fillStyle='rgba(38,36,33,.18)';
                            ctx.fillRect(0,0,1024,1024);

                            for(let i=0;i<35000;i++){
                                const size=.3+Math.random()*1.5;

                                ctx.fillStyle='rgba(12,11,10,.23)';
                                ctx.fillRect(
                                    Math.random()*1024,
                                    Math.random()*1024,
                                    size,size
                                );
                            }

                            const smoked=new THREE.CanvasTexture(soot);
                            smoked.colorSpace=THREE.SRGBColorSpace;
                            smoked.flipY=m.map.flipY;
                            smoked.anisotropy=8;

                            leather.map=smoked;
                            leather.userData.smoked=true;
                        }
                        leather.color.set(0x302820);
                        leather.needsUpdate=true;
                    }
                });

                closed.visible=false;
                opened.visible=true;
                updatePageVisibility();
                leftCover.rotation.z=-Math.PI;

                rustle();
                changePhase('opening');
            }

            if(phase==='opening'){
                const t=Math.min(1,elapsed/1.3);

                const ease=t*t*(3-2*t);
                leftCover.rotation.z=-Math.PI*(1-ease);
                leftCover.position.y=.045*(1-ease);

                if(t===1)readPage();
            }

            if(phase==='turning'){
                const t=Math.min(1,elapsed/1.25);

                deform(page,t*t*(3-2*t));

                if(t===1){
                    page++;
                    readPage();
                }
            }

            if(phase==='closing'){

                const t=Math.min(1,elapsed/1.6);
                const ease=t*t*(3-2*t);

                sheets[6].mesh.visible=false;
                sheets[7].mesh.visible=true;

                leftCover.rotation.z=-Math.PI*ease;
                leftCover.position.y=.045*ease;

                if(t===1){
                    opened.visible=true;
                    closed.visible=false;
                    thoughtIndex=0;
                    changePhase('silence');
                }
            }

            if(phase==='silence'&&elapsed>4){
                subtitle.textContent=postJournalThoughts[0];
                changePhase('thoughts');
            }

            if(phase==='thoughts'&&elapsed>4.5&&!avaniBusy('journal')){
                thoughtIndex++;

                if(thoughtIndex>=postJournalThoughts.length){
                    subtitle.textContent='';
                    changePhase('end');
                }else{
                    subtitle.textContent=
                        postJournalThoughts[thoughtIndex];

                    elapsed=0;
                }
            }

            if(phase==='end'&&elapsed>2)finish();
        },

        setPhoto(){},
        get active(){return active;},
        get completed(){return completed;}
    };
}
