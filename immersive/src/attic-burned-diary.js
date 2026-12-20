import { avaniLine, watchAvani, watchAvaniOnce, avaniAfter, avaniBusy } from './avani-voice.js';
import { renderBurnedPage } from './burned-page-renderer.js';
import { loadLeatherJournal } from './leather-journal.js';
import * as THREE from 'three';

export function createBurnedDiary(attic,camera,player,sound,story){

    let phase='waiting';
    let elapsed=0;
    let origin=null;
    let inspected=false;
    let journalCollected=false;
    const collectedPages=new Set();

    const diary=new THREE.Group();
    diary.name='avani-burned-diary';

    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=512;

    const c=canvas.getContext('2d');

    c.fillStyle='#44352b';
    c.fillRect(0,0,512,512);

    for(let i=0;i<24000;i++){

        const v=15+Math.random()*45;

        c.fillStyle=`rgba(${v+12},${v+5},${v},.35)`;

        c.fillRect(
            Math.random()*512,
            Math.random()*512,
            Math.random()*5+1,
            Math.random()*4+1
        );
    }

    for(let i=0;i<28;i++){

        const x=Math.random()*512;
        const y=Math.random()*512;
        const r=30+Math.random()*100;

        const g=c.createRadialGradient(x,y,0,x,y,r);

        g.addColorStop(0,'rgba(8,7,6,.95)');
        g.addColorStop(1,'rgba(8,7,6,0)');

        c.fillStyle=g;
        c.fillRect(x-r,y-r,r*2,r*2);
    }

    c.strokeStyle='#80654a';
    c.lineWidth=3;
    c.strokeRect(35,35,442,442);

    const map=new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;

    const cover=new THREE.MeshStandardMaterial({
        map,
        roughness:1
    });

    const paper=new THREE.MeshStandardMaterial({
        color:0xa89b7d,
        roughness:1
    });

    const burnt=new THREE.MeshStandardMaterial({
        color:0x211b16,
        roughness:1
    });

    function box(parent,w,h,d,x,y,z,mat){

        const mesh=new THREE.Mesh(
            new THREE.BoxGeometry(w,h,d),mat
        );

        mesh.position.set(x,y,z);
        mesh.castShadow=true;
        mesh.receiveShadow=true;
        parent.add(mesh);

        return mesh;
    }

    box(diary,.23,.012,.31,0,.007,0,cover);

    for(let i=0;i<22;i++){

        const page=box(
            diary,
            .207-Math.random()*.015,
            .002,
            .285-Math.random()*.025,
            Math.random()*.008-.004,
            .016+i*.002,
            0,
            i%6===0?burnt:paper
        );

        page.rotation.y=(Math.random()-.5)*.07;
    }

    box(diary,.23,.012,.31,0,.067,0,cover);
    box(diary,.023,.073,.31,-.112,.036,0,burnt);

    diary.position.set(-1.89,.885,5.08);
    diary.rotation.y=.14;

    attic.root.add(diary);

    const pages=[];

    for(let i=0;i<8;i++){

        const page=box(
            attic.root,.12,.002,.18,
            0,0,0,paper
        );

        page.visible=false;
        pages.push(page);
    }


    function damagedSheet(w,h,isCover=false,pageIndex=-1){

        const shape=new THREE.Shape();
        const points=[];
        const count=64;

        for(let i=0;i<count;i++){

            const a=i/count*Math.PI*2;

            const radius=1/Math.max(
                Math.abs(Math.cos(a)),
                Math.abs(Math.sin(a))
            );


            const index=pageIndex>=0?pageIndex:0;
            const center=index*1.37+.7;
            const notch=Math.pow(
                Math.max(0,Math.cos(a-center)),8
            );
            const secondary=Math.pow(
                Math.max(0,Math.cos(a-center-2.1)),12
            );

            const damage=Math.max(.38,
                .96-Math.random()*.09
                -notch*.46
                -secondary*.19
            );


            points.push([
                Math.cos(a)*radius*w*.5*damage,
                Math.sin(a)*radius*h*.5*damage
            ]);
        }

        points.forEach(([x,y],i)=>{
            if(i===0)shape.moveTo(x,y);
            else shape.lineTo(x,y);
        });

        shape.closePath();

        const texture=document.createElement('canvas');
        texture.width=512;
        texture.height=768;

        const g=texture.getContext('2d');

        g.fillStyle=isCover?'#493329':'#b49a70';
        g.fillRect(0,0,512,768);

        for(let i=0;i<18000;i++){

            g.fillStyle=Math.random()>.5
                ? 'rgba(35,22,12,.12)'
                : 'rgba(220,195,145,.09)';

            g.fillRect(
                Math.random()*512,
                Math.random()*768,
                1+Math.random()*4,
                1+Math.random()*5
            );
        }


        if(!isCover){

            const entries = [
                ["12 December",
                 "Kabir still",
                 "has feelings",
                 "for Tara.",
                 "He won't admit it."],

                ["16 December",
                 "Dev called",
                 "me again.",
                 "Tara doesn't",
                 "know about it."],

                ["20 December",
                 "I think she",
                 "knows something.",
                 "She barely",
                 "spoke to me."],

                ["23 December",
                 "Kabir was angry.",
                 "I have never",
                 "seen him",
                 "like this before."],

                ["24 December",
                 "Tara wants",
                 "to talk tonight.",
                 "I don't know",
                 "what to tell her."]
            ];

            const lines = entries[
                pageIndex >= 0 ? pageIndex % 5 : 0
            ];

            g.textAlign='center';
            g.textBaseline='middle';

            lines.forEach((line,i)=>{
                g.save();
                g.translate(256,235+i*70);
                g.rotate((Math.random()-.5)*.045);
                g.font=i===0
                    ? 'italic 32px cursive'
                    : 'italic 43px "Bradley Hand", cursive';

                g.fillStyle='rgba(40,27,19,.92)';
                g.fillText(line,0,0,350);
                g.restore();
            });
        }


        const index=pageIndex>=0?pageIndex:0;

        // Scorch the actual irregular paper edges.
        points.forEach(([px,py],i)=>{
            const x=(px/w+.5)*512;
            const y=(.5-py/h)*768;
            const a=i/count*Math.PI*2;

            const heavy=Math.pow(
                Math.max(0,Math.cos(a-index*1.37-.7)),5
            );

            const r=25+Math.random()*30+heavy*115;

            const burn=g.createRadialGradient(x,y,0,x,y,r);
            burn.addColorStop(0,'#100d0b');
            burn.addColorStop(.35,'#302016');
            burn.addColorStop(.65,'rgba(96,52,26,.55)');
            burn.addColorStop(1,'rgba(96,52,26,0)');

            g.fillStyle=burn;
            g.fillRect(x-r,y-r,r*2,r*2);
        });

        // Uneven smoke stains across the paper.
        for(let i=0;i<9;i++){
            const x=Math.random()*512;
            const y=Math.random()*768;
            const r=30+Math.random()*90;
            const stain=g.createRadialGradient(x,y,0,x,y,r);

            stain.addColorStop(0,'rgba(48,29,16,.24)');
            stain.addColorStop(1,'rgba(48,29,16,0)');

            g.fillStyle=stain;
            g.fillRect(x-r,y-r,r*2,r*2);
        }

        const tex=new THREE.CanvasTexture(texture);
        tex.colorSpace=THREE.SRGBColorSpace;

        const geo=new THREE.ShapeGeometry(shape);

        const pos=geo.attributes.position;
        const uv=geo.attributes.uv;

        for(let i=0;i<pos.count;i++){

            const x=pos.getX(i);
            const y=pos.getY(i);

            uv.setXY(i,x/w+.5,y/h+.5);

            pos.setZ(i,
                Math.pow(Math.abs(x)/(w*.5),3)*.012
                +Math.sin(y*42)*.002
            );
        }

        geo.computeVertexNormals();

        const mesh=new THREE.Mesh(
            geo,
            new THREE.MeshStandardMaterial({
                map:tex,
                bumpMap:tex,
                bumpScale:.003,
                roughness:1,
                side:THREE.DoubleSide
            })
        );

        mesh.rotation.x=-Math.PI/2;

        return mesh;
    }

    // Replace the clean rectangular notebook.
    diary.clear();

    for(let i=0;i<18;i++){

        const sheet=damagedSheet(.22,.30);

        sheet.position.y=.005+i*.0025;
        sheet.rotation.z=(Math.random()-.5)*.12;

        diary.add(sheet);
    }

    const top=damagedSheet(.24,.32,true);
    top.position.y=.055;
    diary.add(top);

    const bottom=damagedSheet(.24,.32,true);
    bottom.position.y=.002;
    diary.add(bottom);

    // Replace the clean scattered paper meshes.
    pages.forEach((old,i)=>{

        attic.root.remove(old);

        const holder=new THREE.Group();

        holder.add(damagedSheet(
            .12+Math.random()*.07,
            .16+Math.random()*.06,
            false,i
        ));


    const mesh=holder.children[0];

    const canvas=renderBurnedPage(i);
    const texture=new THREE.CanvasTexture(canvas);

    texture.colorSpace=THREE.SRGBColorSpace;
    texture.anisotropy=8;

    const geometry=new THREE.PlaneGeometry(
        .21,.29,48,64
    );

    const pos=geometry.attributes.position;

    for(let j=0;j<pos.count;j++){
        const x=pos.getX(j);
        const y=pos.getY(j);

        const edge=Math.pow(
            Math.max(
                Math.abs(x)/.105,
                Math.abs(y)/.145
            ),5
        );

        pos.setZ(j,
            edge*.014
            +Math.sin(x*45+y*30+i)*.003
        );
    }

    geometry.computeVertexNormals();

    mesh.geometry.dispose();
    mesh.geometry=geometry;

    mesh.material=new THREE.MeshStandardMaterial({
        map:texture,
        bumpMap:texture,
        bumpScale:.0018,
        alphaTest:.45,
        roughness:.98,
        metalness:0,
        side:THREE.DoubleSide
    });

    mesh.castShadow=true;
    mesh.receiveShadow=true;

    holder.visible=false;


        attic.root.add(holder);

        pages[i]=holder;
    });

    loadLeatherJournal(diary);

    const thought=document.createElement('div');
    watchAvani(thought,'attic');

    thought.style.cssText=`
        position:fixed;
        bottom:13%;
        left:10%;
        width:80%;
        text-align:center;
        color:#eee5da;
        font:italic 23px Georgia,serif;
        text-shadow:0 2px 8px black;
        pointer-events:none;
        z-index:190;
        display:none;
    `;

    document.body.appendChild(thought);

    let thoughtTimer;

    function say(text){

        thoughtTimer?.();

        thought.textContent=text;
        thought.style.display='block';

        thoughtTimer=avaniAfter('attic',3500,()=>{
            thought.style.display='none';
        });
    }

    window.addEventListener('attic-kabir-left',()=>{

        origin=camera.position.clone();
        phase='armed';
        elapsed=0;

    });

    const start=diary.position.clone();

    const landing=new THREE.Vector3(
        -.72,.015,4.85
    );

    const world=new THREE.Vector3();
    const direction=new THREE.Vector3();
    const forward=new THREE.Vector3();

    function nearby(){

        diary.getWorldPosition(world);

        direction.copy(world).sub(camera.position);

        if(direction.length()>2.1)return false;

        camera.getWorldDirection(forward);

        return forward.dot(direction.normalize())>.55;
    }

    function update(dt){

        if(!player.inAttic ||
           !player.controls.isLocked)return;

        elapsed+=dt;

        if(phase==='armed'){

            const moved=Math.hypot(
                camera.position.x-origin.x,
                camera.position.z-origin.z
            );

            if(moved>.45){

                phase='falling';
                elapsed=0;
            }

        }else if(phase==='falling'){

            const t=Math.min(1,elapsed/.75);

            diary.position.lerpVectors(start,landing,t);

            diary.position.y=
                start.y+(landing.y-start.y)*t*t;

            diary.rotation.set(
                t*Math.PI*2,
                .14+t*1.4,
                Math.sin(t*Math.PI)*.7
            );

            if(t>=1){

                diary.rotation.set(0,1.54,0);

                sound.diaryImpact(
                    diary.getWorldPosition(world)
                );

                phase='scattering';
                elapsed=0;

                pages.forEach(page=>{
                    page.visible=true;
                });

                say("What was that?");
            }

        }else if(phase==='scattering'){

            const t=Math.min(1,elapsed/.85);

            pages.forEach((page,i)=>{

                const angle=i*2.4+Math.sin(i*7)*.8;

                page.position.set(
                    landing.x+Math.cos(angle)*t*(.20+i*.065),
                    .008+Math.sin(t*Math.PI)*.20,
                    landing.z+Math.sin(angle)*t*(.18+i*.08)
                );

                page.rotation.set(
                    Math.sin(t*Math.PI)*2,
                    angle+t,
                    Math.sin(t*Math.PI)*.8
                );
            });

            if(t>=1)phase='found';
        }
    }


    function aimedAt(obj){
        if(!obj.visible)return false;

        obj.getWorldPosition(world);
        direction.copy(world).sub(camera.position);

        if(direction.length()>2.5)return false;

        camera.getWorldDirection(forward);
        return forward.dot(direction.normalize())>.985;
    }

    function targetPage(){
        let best=-1;
        let score=.985;

        pages.forEach((page,i)=>{
            if(collectedPages.has(i) || !aimedAt(page))return;

            const alignment=forward.dot(direction);
            if(alignment>score){
                score=alignment;
                best=i;
            }
        });

        return best;
    }

    function finishCollection(){
        if(!journalCollected || collectedPages.size!==pages.length)
            return;

        phase='collected';

        story.collect('old-journal-complete');

        say("Maybe this can tell me why I keep forgetting things. I should read it in my room.");

        window.dispatchEvent(
            new CustomEvent('old-journal-collected')
        );
    }

    function interact(){
        if(!player.inAttic || phase!=='found')return false;
        if(avaniBusy('attic'))return true;

        if(!inspected){
            if(!nearby())return false;

            inspected=true;
            say("Wait... this is my old journal. What happened to it?");
            return true;
        }

        const i=targetPage();

        if(i>=0){
            collectedPages.add(i);
            pages[i].visible=false;
            story.collect('old-journal-page-'+i);
            finishCollection();
            return true;
        }

        if(!journalCollected && aimedAt(diary)){
            journalCollected=true;
            diary.visible=false;

            story.collect('burned-diary');

            window.dispatchEvent(
                new CustomEvent('burned-diary-found')
            );

            finishCollection();
            return true;
        }

        return false;
    }

    function prompt(){
        if(phase==='collected')
            return 'Return to your bedroom';

        if(!player.inAttic)return '';

        if(phase==='armed')return 'Go downstairs';

        if(phase==='falling' || phase==='scattering')
            return 'Investigate the noise';

        if(phase==='found'){
            if(!inspected)
                return nearby()
                    ? 'E - Examine the burned journal'
                    : 'Investigate the noise';

            const count=collectedPages.size;

            if(targetPage()>=0)
                return 'E - Collect page ('+count+'/'+pages.length+')';

            if(!journalCollected && aimedAt(diary))
                return 'E - Collect old journal';

            return 'Collect the journal and pages ('+
                (count+Number(journalCollected))+'/'+(pages.length+1)+')';
        }

        return '';
    }

    function getRecoveredPages(){
        return pages.map(page=>{
            const mesh=page.children[0];
            return mesh.material.map.image.toDataURL();
        });
    }

        return {
        update,interact,prompt,getRecoveredPages,

        recoverForPreview(){
            if(!import.meta.env.DEV)return;

            pages.forEach((page,i)=>{
                collectedPages.add(i);
                page.visible=false;
            });

            phase='collected';
        },

        get collected(){return phase==='collected';}
    };
}
