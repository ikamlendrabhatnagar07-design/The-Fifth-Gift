import * as THREE from 'three';

export const HOSPITAL_ENDING_CONFIG={
    unevenEyelids:true,
    closingBlur:true,
    closingBloom:true,
    closingDesaturation:true,
    softLightDissolve:true,

    bedroomWoodGrain:true,
    blanketFolds:true,
    frostedWindow:true,
    winterLighting:true,
    driftingSnow:true,
    breathMist:true,
    curtainDraft:true,
    windowDust:true,
    coldColourGrade:true,
    bedroomOpeningBlur:true,

    snowCount:60,
    dustCount:20
};

const C=HOSPITAL_ENDING_CONFIG;

const clamp=x=>Math.max(0,Math.min(1,x));

function smooth(x){
    x=clamp(x);
    return x*x*(3-2*x);
}

export function createHospitalClosingFX(renderer){

    const root=document.createElement('div');

    root.style.cssText=`
        position:fixed;
        inset:0;
        pointer-events:none;
        z-index:980;
        display:none;
        overflow:hidden;
    `;

    document.body.appendChild(root);

    function layer(css){
        const el=document.createElement('div');
        el.style.cssText=css;
        root.appendChild(el);
        return el;
    }

    const glow=layer(`
        position:absolute;
        inset:0;
        background:radial-gradient(
            ellipse at center,
            rgba(255,245,224,.75),
            transparent 85%
        );
    `);

    const top=layer(`
        position:absolute;
        top:0;
        width:100%;
        background:linear-gradient(
            #000 0%,#080303 90%,transparent
        );
    `);

    const bottom=layer(`
        position:absolute;
        bottom:0;
        width:100%;
        background:linear-gradient(
            to top,#000 0%,#080303 90%,transparent
        );
    `);

    function update(t){

        if(t<20.6 || t>=23){
            root.style.display='none';
            return;
        }

        root.style.display='block';

        if(t>=21.4){
            root.style.background='#000';
            return;
        }

        root.style.background='transparent';

        const p=clamp((t-20.6)/.8);
        const closing=smooth(p);

        if(C.unevenEyelids){

            top.style.height=
                `${smooth(p*1.13)*61}%`;

            bottom.style.height=
                `${smooth(p*.96)*53}%`;
        }

        glow.style.opacity=
            C.closingBloom
            ?Math.sin(p*Math.PI)*.34:0;

        const filters=[];

        if(C.closingBlur){
            filters.push(`blur(${closing*13}px)`);
        }

        if(C.closingDesaturation){
            filters.push(`saturate(${1-closing*.75})`);
        }

        if(C.softLightDissolve){
            filters.push(`brightness(${1-closing*.45})`);
        }

        if(filters.length){
            renderer.domElement.style.filter=
                filters.join(' ');
        }
    }

    function dispose(){
        root.remove();
        renderer.domElement.style.filter='none';
    }

    return {update,dispose};
}

export function createBedroomEndingFX(scene,renderer){

    const group=new THREE.Group();
    group.name='Stage 4 bedroom atmosphere';
    scene.add(group);

    const restores=[];

    function texture(draw,size=256){

        const canvas=document.createElement('canvas');

        canvas.width=canvas.height=size;

        draw(canvas.getContext('2d'),size);

        const tex=new THREE.CanvasTexture(canvas);
        tex.colorSpace=THREE.SRGBColorSpace;

        return tex;
    }

    // Frost crystals around the window edges.
    if(C.frostedWindow){

        const frost=texture((ctx,s)=>{

            for(let i=0;i<240;i++){

                const edge=Math.floor(Math.random()*4);

                let x=Math.random()*s;
                let y=Math.random()*s;

                if(edge===0)x=Math.random()*s*.15;
                if(edge===1)x=s-Math.random()*s*.15;
                if(edge===2)y=Math.random()*s*.15;
                if(edge===3)y=s-Math.random()*s*.15;

                ctx.strokeStyle=
                    `rgba(215,235,248,${Math.random()*.35})`;

                ctx.lineWidth=.5+Math.random();

                const length=3+Math.random()*18;

                for(let a=0;a<6;a++){

                    const angle=a*Math.PI/3;

                    ctx.beginPath();
                    ctx.moveTo(x,y);

                    ctx.lineTo(
                        x+Math.cos(angle)*length,
                        y+Math.sin(angle)*length
                    );

                    ctx.stroke();
                }
            }
        },512);

        const glass=new THREE.Mesh(
            new THREE.PlaneGeometry(1.48,1.08),
            new THREE.MeshBasicMaterial({
                map:frost,
                transparent:true,
                opacity:.65,
                depthWrite:false
            })
        );

        glass.position.set(-1.65,5.35,-6.89);

        group.add(glass);
    }

    // Cold window illumination.
    if(C.winterLighting){

        const light=new THREE.PointLight(
            0xb9d7f5,4.2,5.5,2
        );

        light.position.set(-1.65,5.6,-6.65);

        group.add(light);
    }

    // Add surface detail to existing bedroom meshes.
    const grain=texture((ctx,s)=>{

        ctx.fillStyle='#b4a08b';
        ctx.fillRect(0,0,s,s);

        for(let i=0;i<100;i++){

            ctx.strokeStyle=
                `rgba(60,36,20,${Math.random()*.18})`;

            ctx.beginPath();

            const y=Math.random()*s;

            ctx.moveTo(0,y);

            ctx.bezierCurveTo(
                s*.3,y+Math.random()*7,
                s*.7,y-Math.random()*7,
                s,y
            );

            ctx.stroke();
        }
    });

    const folds=texture((ctx,s)=>{

        ctx.fillStyle='#999999';
        ctx.fillRect(0,0,s,s);

        for(let i=0;i<12;i++){

            const y=i*s/12;

            const g=ctx.createLinearGradient(
                0,y,0,y+s/12
            );

            g.addColorStop(0,'#777777');
            g.addColorStop(.5,'#bbbbbb');
            g.addColorStop(1,'#777777');

            ctx.fillStyle=g;
            ctx.fillRect(0,y,s,s/12);
        }
    });

    scene.updateMatrixWorld(true);

    const position=new THREE.Vector3();

    scene.traverse(o=>{

        if(!o.isMesh || Array.isArray(o.material))return;

        o.getWorldPosition(position);

        const inBedroom=
            position.x<-0.5 &&
            position.y>3.85 &&
            position.z<-3.3;

        if(!inBedroom)return;

        const isBlanket=
            position.distanceTo(
                new THREE.Vector3(-3.8,4.57,-5.1)
            )<.05;

        const name=
            `${o.name} ${o.material?.name||''}`;

        const isWood=/wood|timber|plank|beam/i.test(name);

        if(
            (C.blanketFolds && isBlanket) ||
            (C.bedroomWoodGrain && isWood)
        ){

            const original=o.material;

            const material=original.clone();

            material.bumpMap=isBlanket?folds:grain;
            material.bumpScale=isBlanket?.025:.018;

            o.material=material;

            restores.push(()=>{
                o.material=original;
                material.dispose();
            });
        }
    });

    // Use a single Points object for each particle system.
    function particles(count,color,size,opacity){

        const geo=new THREE.BufferGeometry();

        geo.setAttribute(
            'position',
            new THREE.BufferAttribute(
                new Float32Array(count*3),3
            )
        );

        const points=new THREE.Points(
            geo,
            new THREE.PointsMaterial({
                color,size,opacity,
                transparent:true,
                depthWrite:false
            })
        );

        points.frustumCulled=false;

        group.add(points);

        return points;
    }

    const snow=C.driftingSnow
        ?particles(C.snowCount,0xe2efff,.023,.7)
        :null;

    const dust=C.windowDust
        ?particles(C.dustCount,0xd6e6ef,.009,.26)
        :null;

    const curtains=[];

    if(C.curtainDraft){

        scene.traverse(o=>{

            if(
                o.name==='Gathered wool drapes and sheer' &&
                Math.abs(o.position.z+6.88)<.05
            ){
                curtains.push({
                    object:o,
                    rotation:o.rotation.z
                });
            }
        });
    }

    const mist=document.createElement('div');

    mist.style.cssText=`
        position:fixed;
        left:30%;
        top:55%;
        width:40%;
        height:30%;
        border-radius:50%;
        pointer-events:none;
        z-index:90;
        opacity:0;
        filter:blur(20px);
        background:radial-gradient(
            ellipse,rgba(210,230,245,.2),transparent 70%
        );
    `;

    if(C.breathMist){
        document.body.appendChild(mist);
    }

    function update(t){

        if(snow){

            const p=snow.geometry.attributes.position;

            for(let i=0;i<p.count;i++){

                p.setXYZ(i,
                    -2.35+(i*.173+t*.09)%1.4,
                    4.8+((i*.137-t*.24)%1.1+1.1)%1.1,
                    -7.25-Math.sin(i)*.12
                );
            }

            p.needsUpdate=true;
        }

        if(dust){

            const p=dust.geometry.attributes.position;

            for(let i=0;i<p.count;i++){

                p.setXYZ(i,
                    -1.65+Math.sin(i*2.1+t*.2)*.65,
                    5.25+Math.cos(i*.8+t*.3)*.5,
                    -6.2+Math.sin(i*1.3)*.5
                );
            }

            p.needsUpdate=true;
        }

        for(const c of curtains){

            c.object.rotation.z=
                c.rotation+Math.sin(t*1.4)*.004;
        }

        if(C.breathMist){

            mist.style.opacity=
                Math.max(0,Math.sin(t*2.1))*.3;
        }

        const filters=[];

        if(C.coldColourGrade){
            filters.push(
                'saturate(.76)',
                'brightness(.94)'
            );
        }

        if(C.bedroomOpeningBlur){

            filters.push(
                `blur(${(1-smooth(t/.85))*3.5}px)`
            );
        }

        renderer.domElement.style.filter=
            filters.join(' ')||'none';
    }

    function dispose(){

        mist.remove();

        for(const c of curtains){
            c.object.rotation.z=c.rotation;
        }

        for(const restore of restores)restore();

        const textures=new Set([grain,folds]);

        group.traverse(o=>{

            o.geometry?.dispose();

            if(o.material?.map){
                textures.add(o.material.map);
            }

            o.material?.dispose();
        });

        for(const tex of textures)tex.dispose();

        scene.remove(group);

        renderer.domElement.style.filter='none';
    }

    return {update,dispose};
}
