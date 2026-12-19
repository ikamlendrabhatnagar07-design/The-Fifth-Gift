import * as THREE from 'three';

export const HOSPITAL_ENV_CONFIG = {
    wallScuffs: true,
    blanketWrinkles: true,
    pillowIndentation: true,
    glossyFloor: true,
    monitorGlow: true,
    monitorFlicker: true,
    ecg72BPM: true,
    ivDrip: true,
    glassRefraction: true,
    curtainSway: true,
    tickingClock: true,
    blindShadows: true,
    daylightShaft: true,
    dustMotes: true,
    cornerOcclusion: true,
    colourGrade: true,
    filmGrain: true,
    dustCount: 40
};

export function createHospitalEnvironmentFX(room){

    const C=HOSPITAL_ENV_CONFIG;
    const objects=[...room.children];

    function find(x,y,z){
        return objects.find(o=>
            o.isMesh &&
            o.position.distanceTo(
                new THREE.Vector3(x,y,z)
            )<.005
        );
    }

    function texture(draw,size=256){
        const canvas=document.createElement('canvas');
        canvas.width=canvas.height=size;
        draw(canvas.getContext('2d'),size);
        const tex=new THREE.CanvasTexture(canvas);
        tex.colorSpace=THREE.SRGBColorSpace;
        return tex;
    }

    function plane(w,h,x,y,z,material,rx=0,ry=0){
        const mesh=new THREE.Mesh(
            new THREE.PlaneGeometry(w,h),
            material
        );
        mesh.position.set(x,y,z);
        mesh.rotation.set(rx,ry,0);
        room.add(mesh);
        return mesh;
    }

    function transparent(map,opacity=1){
        return new THREE.MeshBasicMaterial({
            map,
            transparent:true,
            opacity,
            depthWrite:false,
            side:THREE.DoubleSide
        });
    }

    // Wall imperfections
    if(C.wallScuffs){

        const scuffs=texture((ctx,s)=>{
            for(let i=0;i<65;i++){
                const x=Math.random()*s;
                const y=Math.random()*s;
                ctx.fillStyle='rgba(65,76,70,0.035)';
                ctx.fillRect(x,y,4+Math.random()*24,1+Math.random()*3);
            }
        });

        plane(6.7,1.05,0,.59,-3.375,
            transparent(scuffs,.65));

        plane(6.7,1.05,-3.375,.59,0,
            transparent(scuffs,.65),0,Math.PI/2);
    }

    // Fabric detailing
    if(C.blanketWrinkles){

        const blanket=find(0,.86,-.32);

        if(blanket){

            const folds=texture((ctx,s)=>{
                ctx.fillStyle='#a9bdb6';
                ctx.fillRect(0,0,s,s);

                for(let i=0;i<14;i++){

                    const y=12+i*18;

                    const g=ctx.createLinearGradient(
                        0,y-7,0,y+7
                    );

                    g.addColorStop(0,'rgba(0,0,0,0)');
                    g.addColorStop(.35,'rgba(40,65,55,.16)');
                    g.addColorStop(.65,'rgba(255,255,255,.24)');
                    g.addColorStop(1,'rgba(0,0,0,0)');

                    ctx.fillStyle=g;
                    ctx.fillRect(0,y-7,s,14);
                }
            });

            blanket.material=blanket.material.clone();
            blanket.material.color.set(0xffffff);
            blanket.material.map=folds;
            blanket.material.roughness=.96;
        }
    }

    // Soft pillow depression
    if(C.pillowIndentation){

        const pillow=find(0,.86,.72);

        if(pillow){

            const p=pillow.geometry.attributes.position;

            for(let i=0;i<p.count;i++){

                const x=p.getX(i);
                const y=p.getY(i);
                const z=p.getZ(i);

                if(y>0){

                    const depression=.025*Math.exp(
                        -(x*x/.035+z*z/.018)
                    );

                    p.setY(i,y-depression);
                }
            }

            p.needsUpdate=true;
            pillow.geometry.computeVertexNormals();
        }
    }

    // Floor finish and simulated reflection
    if(C.glossyFloor){

        const floor=find(0,-.075,0);

        if(floor){
            floor.material=floor.material.clone();
            floor.material.roughness=.24;
            floor.material.metalness=.08;
        }

        const reflection=texture((ctx,s)=>{

            const g=ctx.createRadialGradient(
                s/2,s/2,0,s/2,s/2,s/2
            );

            g.addColorStop(0,'rgba(225,240,255,.32)');
            g.addColorStop(1,'rgba(225,240,255,0)');

            ctx.fillStyle=g;
            ctx.fillRect(0,0,s,s);
        });

        plane(2.4,4,1.65,.004,0,
            transparent(reflection,.55),-Math.PI/2);
    }

    // Monitor illumination
    let monitorLight=null;

    if(C.monitorGlow){

        monitorLight=new THREE.PointLight(
            0x52ff9a,.65,1.4
        );

        monitorLight.position.set(-1.55,1.61,.47);
        room.add(monitorLight);
    }

    // IV drip chamber
    let drop=null;

    if(C.ivDrip){

        const chamber=new THREE.Mesh(
            new THREE.CylinderGeometry(.018,.018,.13,16),
            new THREE.MeshPhysicalMaterial({
                color:0xdcefed,
                transparent:true,
                opacity:.28,
                roughness:.08,
                depthWrite:false
            })
        );

        chamber.position.set(-1.70,1.56,1.1);
        room.add(chamber);

        drop=new THREE.Mesh(
            new THREE.SphereGeometry(.008,10,8),
            new THREE.MeshStandardMaterial({
                color:0xb9e6f5,
                roughness:.05,
                metalness:.12
            })
        );

        room.add(drop);
    }

    // Transparent bedside water glass
    if(C.glassRefraction){

        const glass=find(1.31,.92,.48);

        if(glass){

            glass.material=new THREE.MeshPhysicalMaterial({
                color:0xe4f4fa,
                transmission:.85,
                thickness:.025,
                ior:1.45,
                roughness:.08
            });

            const water=new THREE.Mesh(
                new THREE.CylinderGeometry(.039,.039,.075,20),
                new THREE.MeshPhysicalMaterial({
                    color:0xcde9f5,
                    transmission:.65,
                    thickness:.06,
                    ior:1.333,
                    roughness:.04
                })
            );

            water.position.set(1.31,.902,.48);
            room.add(water);
        }
    }

    // Curtain animation
    const curtains=C.curtainSway
        ? objects.filter(o=>
            o.isMesh &&
            Math.abs(o.position.x-3.12)<.01 &&
            Math.abs(o.position.y-1.68)<.01
        ).map(mesh=>({
            mesh,
            original:mesh.geometry.attributes.position.array.slice()
        }))
        : [];

    // Clock second hand
    let hand=null;

    if(C.tickingClock){

        hand=new THREE.Group();
        hand.position.set(0,2.65,-3.382);

        const needle=new THREE.Mesh(
            new THREE.BoxGeometry(.004,.17,.003),
            new THREE.MeshBasicMaterial({color:0xa04a43})
        );

        needle.position.y=.065;
        hand.add(needle);
        room.add(hand);
    }

    // Window blind light patterns
    if(C.blindShadows){

        const stripes=texture((ctx,s)=>{

            for(let i=0;i<12;i++){

                const y=i*s/12;
                const g=ctx.createLinearGradient(
                    0,y,0,y+s/12
                );

                g.addColorStop(0,'rgba(255,244,218,0)');
                g.addColorStop(.25,'rgba(255,244,218,.6)');
                g.addColorStop(.75,'rgba(255,244,218,.6)');
                g.addColorStop(1,'rgba(255,244,218,0)');

                ctx.fillStyle=g;
                ctx.fillRect(0,y,s,s/12);
            }
        });

        const floorLight=plane(
            4.8,2.3,.7,.009,0,
            transparent(stripes,.22),-Math.PI/2
        );

        floorLight.rotation.z=.13;

        plane(.84,1.35,0,.924,-.32,
            transparent(stripes,.17),-Math.PI/2);
    }

    // Lightweight daylight shaft
    if(C.daylightShaft){

        const beamTexture=texture((ctx,s)=>{

            const g=ctx.createLinearGradient(0,0,s,0);

            g.addColorStop(0,'rgba(224,239,255,0)');
            g.addColorStop(.5,'rgba(224,239,255,.13)');
            g.addColorStop(1,'rgba(224,239,255,0)');

            ctx.fillStyle=g;
            ctx.fillRect(0,0,s,s);
        });

        const beam=plane(
            3.8,1.25,1.65,1.65,0,
            transparent(beamTexture,.24)
        );

        beam.rotation.z=.35;
    }

    // Floating dust
    let dust=null;
    const particles=[];

    if(C.dustMotes){

        const positions=new Float32Array(C.dustCount*3);

        for(let i=0;i<C.dustCount;i++){

            particles.push({
                x:.3+Math.random()*2.8,
                y:.8+Math.random()*1.9,
                z:(Math.random()-.5)*2,
                phase:Math.random()*Math.PI*2
            });
        }

        const geo=new THREE.BufferGeometry();

        geo.setAttribute(
            'position',
            new THREE.BufferAttribute(positions,3)
        );

        dust=new THREE.Points(
            geo,
            new THREE.PointsMaterial({
                color:0xfff5dc,
                size:.014,
                transparent:true,
                opacity:.38,
                depthWrite:false
            })
        );

        room.add(dust);
    }

    // Soft corner contact shadows
    if(C.cornerOcclusion){

        const ao=texture((ctx,s)=>{

            const g=ctx.createRadialGradient(
                s/2,s/2,0,s/2,s/2,s/2
            );

            g.addColorStop(0,'rgba(22,42,37,.38)');
            g.addColorStop(1,'rgba(22,42,37,0)');

            ctx.fillStyle=g;
            ctx.fillRect(0,0,s,s);
        });

        for(const x of [-2.9,2.9]){
            for(const z of [-2.9,2.9]){
                plane(1.1,1.1,x,.006,z,
                    transparent(ao,.55),-Math.PI/2);
            }
        }
    }

    // Cool clinical light, gently warming at 6s
    const daylight=objects.find(o=>o.isDirectionalLight);
    const ambient=objects.find(o=>o.isHemisphereLight);

    const cool=new THREE.Color(0xd9eeef);
    const warm=new THREE.Color(0xfff1dc);

    if(C.colourGrade && ambient){
        ambient.color.set(0xe1efea);
        ambient.groundColor.set(0x9caaa3);
    }

    // Screen-space grain, hospital section only
    let grain=null;

    if(C.filmGrain){

        const noise=document.createElement('canvas');
        noise.width=noise.height=128;

        const ctx=noise.getContext('2d');
        const pixels=ctx.createImageData(128,128);

        for(let i=0;i<pixels.data.length;i+=4){
            const v=Math.random()*255;
            pixels.data[i]=v;
            pixels.data[i+1]=v;
            pixels.data[i+2]=v;
            pixels.data[i+3]=255;
        }

        ctx.putImageData(pixels,0,0);

        grain=document.createElement('div');

        grain.style.cssText=`
            position:fixed;
            inset:0;
            pointer-events:none;
            z-index:80;
            opacity:0;
            mix-blend-mode:soft-light;
            background-image:url(${noise.toDataURL()});
        `;

        document.body.appendChild(grain);
    }

    let last=-1;

    function update(t){

        if(grain){
            grain.style.opacity=t>=1.8 && t<21.4
                ? '.045' : '0';

            if(t>=21.4){
                grain.remove();
                grain=null;
            }
        }

        if(last>=0 && t-last<.041)return;
        last=t;

        if(monitorLight && C.monitorFlicker){
            monitorLight.intensity=.65+
                Math.sin(t*17)*.035;
        }

        if(drop){
            drop.position.set(
                -1.70,
                1.61-(t%1.25)/1.25*.10,
                1.1
            );
        }

        for(const {mesh,original} of curtains){

            const p=mesh.geometry.attributes.position;

            for(let i=0;i<p.count;i++){

                const y=original[i*3+1];
                const weight=(1.225-y)/2.45;

                p.setZ(i,
                    original[i*3+2]+
                    Math.sin(t*1.1+y*2)*.012*weight
                );
            }

            p.needsUpdate=true;
        }

        if(hand){
            hand.rotation.z=-Math.floor(t)*Math.PI/30;
        }

        if(dust){

            const p=dust.geometry.attributes.position;

            particles.forEach((d,i)=>{
                p.setXYZ(i,
                    d.x+Math.sin(t*.24+d.phase)*.09,
                    d.y+Math.sin(t*.19+d.phase)*.12,
                    d.z+Math.cos(t*.22+d.phase)*.07
                );
            });

            p.needsUpdate=true;
        }

        if(C.colourGrade && daylight){

            const warmth=THREE.MathUtils.smoothstep(
                t,5.5,7.5
            );

            daylight.color.copy(cool).lerp(warm,warmth);
        }
    }

    return {update};
}
