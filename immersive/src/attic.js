import { addAtticDetails } from './attic-details.js';
import { buildAtticAtmosphere } from './attic-atmosphere.js';
import { buildAtticModels } from './attic-models.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { aroundHatch } from './attic-layout.js';
import * as THREE from 'three';
import { LAYOUT } from './layout-config.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function buildAttic(scene,renderer) {
    const R = LAYOUT.outdoors.cabinRoof;
    const floorY = 8.02;
    const root = new THREE.Group();
    root.name = 'Hidden cabin attic';
    root.position.y = floorY;
    scene.add(root);

    const colliders = [];
    const batches = new Map();

    const pitch = (R.ridge - R.eave) / R.halfSpan;
    const peak = R.ridge - floorY - .16;
    const roofHeight = x => peak - Math.abs(x) * pitch;
    const halfLength = 6.86;
    const span = 5.25;
    const kneeX = 2.35;

    let seed = 821;
    const rnd = () =>
        (seed = seed * 16807 % 2147483647) / 2147483647;

    // Shared procedural weathered timber textures.
    function createWoodTextures() {
        const size = 512;
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;

        const ctx = canvas.getContext('2d');
        const pixels = ctx.createImageData(size,size);

        const bumpCanvas = document.createElement('canvas');
        bumpCanvas.width = bumpCanvas.height = size;

        const bumpCtx = bumpCanvas.getContext('2d');
        const bump = bumpCtx.createImageData(size,size);

        const knots = Array.from({length: 7},()=>({
            x:rnd()*size,
            y:rnd()*size,
            radius:8+rnd()*17
        }));

        for(let y=0;y<size;y++) {
            for(let x=0;x<size;x++) {
                let warp =
                    Math.sin(y*.018+x*.013)*3.8 +
                    Math.sin(y*.047)*1.7;

                let knotShade=0;

                for(const k of knots) {
                    const dx=x-k.x;
                    const dy=(y-k.y)*.34;
                    const d=Math.hypot(dx,dy);

                    if(d<k.radius*3) {
                        warp+=Math.exp(
                            -d*d/(k.radius*k.radius)
                        )*9;

                        knotShade+=Math.exp(
                            -d*d/(k.radius*k.radius*.3)
                        )*42;
                    }
                }

                const grain =
                    Math.sin((x+warp)*1.5)*8 +
                    Math.sin((x+warp)*.46)*11 +
                    Math.sin((x+warp)*.12)*13;

                const noise=(rnd()-.5)*11;

                const wear =
                    Math.sin(x*.021+y*.008)*7;

                const value=grain+noise+wear-knotShade;
                const i=(y*size+x)*4;

                pixels.data[i]=
                    THREE.MathUtils.clamp(188+value,0,255);

                pixels.data[i+1]=
                    THREE.MathUtils.clamp(164+value,0,255);

                pixels.data[i+2]=
                    THREE.MathUtils.clamp(138+value,0,255);

                pixels.data[i+3]=255;

                const b=THREE.MathUtils.clamp(
                    128+grain*1.7+noise-knotShade,
                    0,255
                );

                bump.data[i]=b;
                bump.data[i+1]=b;
                bump.data[i+2]=b;
                bump.data[i+3]=255;
            }
        }

        ctx.putImageData(pixels,0,0);
        bumpCtx.putImageData(bump,0,0);

        // Fine longitudinal scratches and worn fibres.
        for(let i=0;i<180;i++) {
            const x=rnd()*size;
            const y=rnd()*size;

            ctx.strokeStyle=i%3===0
                ? 'rgba(225,210,188,.16)'
                : 'rgba(55,35,20,.13)';

            ctx.lineWidth=.4+rnd()*.7;

            ctx.beginPath();
            ctx.moveTo(x,y);
            ctx.lineTo(
                x+(rnd()-.5)*2,
                y+12+rnd()*100
            );
            ctx.stroke();
        }

        const map=new THREE.CanvasTexture(canvas);
        map.colorSpace=THREE.SRGBColorSpace;

        const bumpMap=new THREE.CanvasTexture(bumpCanvas);

        for(const tex of [map,bumpMap]) {
            tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
            tex.anisotropy=4;
        }

        return {map,bumpMap};
    }

    const woodTextures=createWoodTextures();

    const timber = Array.from({length: 8}, (_,i) =>
        new THREE.MeshStandardMaterial({
            ...woodTextures,
            bumpScale:.018,
            color: new THREE.Color(0xb09b80)
                .multiplyScalar(.68 + i * .075),
            roughness: .95
        })
    );

    const dark = new THREE.MeshStandardMaterial({
        ...woodTextures,
        bumpScale:.022,
        color: 0x99816a,
        roughness: .96
    });

    const lining = new THREE.MeshStandardMaterial({
        ...woodTextures,
        bumpScale:.012,
        color: 0x95816b,
        roughness: .98,
        side: THREE.DoubleSide
    });

    const metal = new THREE.MeshStandardMaterial({
        color: 0x423d36,
        metalness: .65,
        roughness: .7
    });

    const pick = () => timber[Math.floor(rnd()*timber.length)];

    function queue(geometry, material, position, rotation) {
        const q = new THREE.Quaternion().setFromEuler(
            new THREE.Euler(...rotation)
        );

        // Normalize geometry before merging.
        if (geometry.index !== null) {
            const original = geometry;
            geometry = original.toNonIndexed();
            original.dispose();
        }

        if(material.map===woodTextures.map) {
            geometry.computeBoundingBox();

            const size=geometry.boundingBox.getSize(
                new THREE.Vector3()
            );

            const dims=[size.x,size.y,size.z];
            const pos=geometry.attributes.position;
            const normal=geometry.attributes.normal;
            const uv=geometry.attributes.uv;

            for(let i=0;i<pos.count;i++) {
                const coords=[
                    pos.getX(i),
                    pos.getY(i),
                    pos.getZ(i)
                ];

                const n=[
                    Math.abs(normal.getX(i)),
                    Math.abs(normal.getY(i)),
                    Math.abs(normal.getZ(i))
                ];

                const axes=[0,1,2].sort(
                    (a,b)=>n[a]-n[b]
                ).slice(0,2);

                axes.sort((a,b)=>dims[b]-dims[a]);

                const along=axes[0];
                const across=axes[1];

                uv.setXY(
                    i,
                    coords[across]/.65+position[0]*.31,
                    coords[along]/2.8+position[2]*.17
                );
            }

            uv.needsUpdate=true;
        }

        geometry.applyMatrix4(
            new THREE.Matrix4().compose(
                new THREE.Vector3(...position),
                q,
                new THREE.Vector3(1,1,1)
            )
        );

        if (!batches.has(material)) batches.set(material, []);
        batches.get(material).push(geometry);
    }

    function box(w,h,d,x,y,z,mat=dark,rotation=[0,0,0]) {
        queue(
            new THREE.BoxGeometry(w,h,d),
            mat,[x,y,z],rotation
        );
    }

    function solid(w,h,d,x,y,z) {
        colliders.push(new THREE.Box3(
            new THREE.Vector3(
                x-w/2,floorY+y-h/2,z-d/2
            ),
            new THREE.Vector3(
                x+w/2,floorY+y+h/2,z+d/2
            )
        ));
    }


    function antiqueWood(base,grain,seed){

        const canvas=document.createElement('canvas');
        canvas.width=512;
        canvas.height=512;

        const ctx=canvas.getContext('2d');

        let state=seed;
        const random=()=>{
            state=(state*16807)%2147483647;
            return state/2147483647;
        };

        ctx.fillStyle=base;
        ctx.fillRect(0,0,512,512);

        // Irregular natural wood grain.
        for(let i=0;i<850;i++){

            const x=random()*512;
            const wave=2+random()*10;
            const frequency=.008+random()*.018;

            ctx.strokeStyle=grain;
            ctx.globalAlpha=.035+random()*.17;
            ctx.lineWidth=.3+random()*2.2;

            ctx.beginPath();

            for(let y=0;y<=512;y+=4){

                const px=x+
                    Math.sin(y*frequency+i)*wave+
                    Math.sin(y*.004+i)*8;

                if(y===0)ctx.moveTo(px,y);
                else ctx.lineTo(px,y);
            }

            ctx.stroke();
        }

        // Natural knots.
        for(let i=0;i<5;i++){

            const x=40+random()*432;
            const y=40+random()*432;

            for(let r=2;r<23;r+=2){

                ctx.globalAlpha=.10+random()*.12;
                ctx.strokeStyle=grain;
                ctx.lineWidth=.8;

                ctx.beginPath();
                ctx.ellipse(x,y,r*.42,r*1.3,
                    .12,0,Math.PI*2);
                ctx.stroke();
            }
        }

        // Fine age-related scratches.
        for(let i=0;i<150;i++){

            const x=random()*512;
            const y=random()*512;

            ctx.strokeStyle='#d8c7ad';
            ctx.globalAlpha=.025+random()*.09;
            ctx.lineWidth=.5;

            ctx.beginPath();
            ctx.moveTo(x,y);
            ctx.lineTo(x+random()*3,y+8+random()*35);
            ctx.stroke();
        }

        ctx.globalAlpha=1;

        const texture=new THREE.CanvasTexture(canvas);

        texture.colorSpace=THREE.SRGBColorSpace;
        texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
        texture.anisotropy=4;

        return new THREE.MeshStandardMaterial({
            map:texture,
            roughness:.94,
            metalness:0
        });
    }

    const walnut=antiqueWood('#62402d','#24150e',742);
    const oak=antiqueWood('#898173','#45443c',916);

    const antiqueBrass=new THREE.MeshStandardMaterial({
        color:0x927548,
        roughness:.64,
        metalness:.65
    });

    const agedIron=new THREE.MeshStandardMaterial({
        color:0x4e514e,
        roughness:.82,
        metalness:.55
    });


    function storageTrunk(x,z,w,d,h){

        const body=x<0?walnut:oak;
        const fittings=x<0?antiqueBrass:agedIron;

        const trunk=new THREE.Group();
        trunk.name='historical-storage-trunk';
        trunk.position.set(x,0,z);
        root.add(trunk);

        function part(parent,w,h,d,x,y,z,mat){
            const mesh=new THREE.Mesh(
                new THREE.BoxGeometry(w,h,d),mat
            );
            mesh.position.set(x,y,z);
            mesh.castShadow=true;
            mesh.receiveShadow=true;
            parent.add(mesh);
            return mesh;
        }

        const t=.035;

        // Hollow wooden container.
        part(trunk,w,t,d,0,t/2,0,body);

        for(const side of [-1,1]){
            part(trunk,t,h,d,
                side*(w-t)/2,h/2,0,body);

            part(trunk,w,h,t,
                0,h/2,side*(d-t)/2,body);
        }

        // Hinged wooden lid.
        const lid=new THREE.Group();
        lid.position.set(0,h,-d/2);
        trunk.add(lid);

        part(lid,w+.035,.075,d+.035,
            0,.025,d/2,body);

        for(let i=0;i<4;i++){
            part(lid,w-.04,.025,d/4-.012,
                0,.075,d/8+i*d/4,body);
        }

        for(const side of [-1,1]){
            part(lid,.065,.025,d+.05,
                side*w*.32,.095,d/2,fittings);

            for(const sz of [-1,1]){
                part(trunk,.045,h,.045,
                    side*(w/2-.02),h/2,
                    sz*(d/2-.02),fittings);
            }
        }


        // Static background props.
        const steel=new THREE.MeshStandardMaterial({
            color:0x9b9da0,
            metalness:.75,
            roughness:.38
        });

        const handle=new THREE.MeshStandardMaterial({
            color:0x79502d,roughness:.85
        });

        const plastic=new THREE.MeshStandardMaterial({
            color:0x191b20,roughness:.42
        });


        const bladeShape=new THREE.Shape();
        bladeShape.moveTo(-.17,-.065);
        bladeShape.lineTo(.20,-.028);
        bladeShape.lineTo(.20,.025);
        bladeShape.lineTo(-.17,.065);
        bladeShape.closePath();

        const blade=new THREE.Mesh(
            new THREE.ShapeGeometry(bladeShape),
            new THREE.MeshStandardMaterial({
                color:0xb5b8bc,
                metalness:.65,
                roughness:.4,
                side:THREE.DoubleSide
            })
        );

        blade.rotation.x=-Math.PI/2;
        blade.position.set(.015,h*.72,-.12);
        trunk.add(blade);

        const grip=new THREE.Mesh(
            new THREE.TorusGeometry(.055,.021,12,32),
            handle
        );

        grip.rotation.x=-Math.PI/2;
        grip.scale.set(.85,1.2,1);
        grip.position.set(-.205,h*.72,-.12);
        trunk.add(grip);

        for(let i=0;i<2;i++){
            const roll=new THREE.Mesh(
                new THREE.CylinderGeometry(
                    .052,.052,.23,32
                ),plastic
            );

            roll.rotation.z=Math.PI/2;
            roll.position.set(.04,h*.72,.035+i*.12);
            trunk.add(roll);

            const core=new THREE.Mesh(
                new THREE.CylinderGeometry(
                    .019,.019,.235,24
                ),
                new THREE.MeshStandardMaterial({
                    color:0x967954,
                    roughness:1
                })
            );

            core.rotation.z=Math.PI/2;
            core.position.copy(roll.position);
            trunk.add(core);
        }

        trunk.userData.lid=lid;
        trunk.userData.opened=false;

        solid(w,h+.1,d,x,h/2,z);
    }

    const propMat=(color,roughness=1,metalness=0)=>
        new THREE.MeshStandardMaterial({
            color,roughness,metalness
        });

    const kraft=propMat(0xa48a61);
    const kraftDark=propMat(0x8c7452);
    const packingTape=propMat(0xc0a77b,.78);
    const oldPaper=propMat(0xbeb29a);
    const oldLeather=propMat(0x493128,.91);
    const leatherTrim=propMat(0x291e19,.88);
    const fadedRed=propMat(0x69403d);
    const fadedBlue=propMat(0x46535b);
    const linen=propMat(0xaaa08d);
    const carpetMat=propMat(0x785044);

    function agedSurface(base,kind){

        const c=document.createElement('canvas');
        c.width=c.height=512;
        const ctx=c.getContext('2d');

        let seed=729;
        const rand=()=>{
            seed=seed*16807%2147483647;
            return seed/2147483647;
        };

        ctx.fillStyle=base;
        ctx.fillRect(0,0,512,512);

        for(let i=0;i<16000;i++){
            ctx.fillStyle=rand()>.5?
                'rgba(255,245,220,.045)':
                'rgba(20,12,5,.065)';

            ctx.fillRect(
                rand()*512,rand()*512,
                1+rand()*3,1+rand()*4
            );
        }

        if(kind==='fabric'){
            for(let i=0;i<512;i+=3){
                ctx.fillStyle='rgba(20,15,10,.09)';
                ctx.fillRect(i,0,1,512);
                ctx.fillRect(0,i,512,1);
            }
        }

        if(kind==='cardboard'){
            for(let i=0;i<24;i++){
                const x=rand()*512,y=rand()*512;
                const r=15+rand()*65;

                const g=ctx.createRadialGradient(
                    x,y,0,x,y,r
                );

                g.addColorStop(0,'rgba(55,35,15,.15)');
                g.addColorStop(1,'rgba(55,35,15,0)');

                ctx.fillStyle=g;
                ctx.fillRect(x-r,y-r,r*2,r*2);
            }

            ctx.strokeStyle='rgba(65,43,20,.20)';
            ctx.lineWidth=2;

            for(let i=0;i<8;i++){
                ctx.beginPath();
                const x=rand()*512,y=rand()*512;
                ctx.moveTo(x,y);
                ctx.lineTo(x+40+rand()*90,y+rand()*18);
                ctx.stroke();
            }
        }

        const t=new THREE.CanvasTexture(c);
        t.colorSpace=THREE.SRGBColorSpace;
        t.anisotropy=4;
        return t;
    }

    for(const [material,color,kind] of [
        [kraft,'#ae9165','cardboard'],
        [kraftDark,'#92764e','cardboard'],
        [oldLeather,'#634332','leather'],
        [linen,'#b5aa94','fabric'],
        [fadedRed,'#754943','fabric'],
        [fadedBlue,'#59666c','fabric']
    ]){
        material.map=agedSurface(color,kind);
        material.color.setHex(0xffffff);
        material.needsUpdate=true;
    }

    function softBox(w,h,d,x,y,z,material,r=.018){
        queue(
            new RoundedBoxGeometry(w,h,d,2,r),
            material,[x,y,z],[0,0,0]
        );
    }

    function atticCarton(x,y,z,w,d,h){

        softBox(w,h,d,x,y+h/2,z,kraft,.012);

        for(const side of [-1,1]){
            box(w/2-.008,.018,d,
                x+side*w/4,y+h,z,kraftDark);
        }

        box(.075,.022,d+.01,
            x,y+h+.01,z,packingTape);

        box(.075,.15,.012,
            x,y+h-.06,z+d/2+.008,packingTape);

        box(.18,.11,.006,
            x-w*.22,y+h*.58,z+d/2+.01,oldPaper);

        for(let i=0;i<3;i++){
            box(.11-i*.015,.005,.008,
                x-w*.22,y+h*.58+.025-i*.025,
                z+d/2+.015,kraftDark);
        }

        solid(w,h,d,x,y+h/2,z);
    }


    // Low shelf, fitted beneath the sloping roof.
    {
        const x=1.81,z=-4.55;
        const w=.65,d=.95,h=.92;

        for(const sx of [-1,1]){
            for(const sz of [-1,1]){
                box(.045,h,.045,
                    x+sx*w/2,h/2,z+sz*d/2,oak);
            }
        }

        for(const y of [.09,.46,.89]){
            box(w+.055,.055,d+.055,x,y,z,oak);
        }

        // Uneven collection of old books.
        const covers=[fadedRed,fadedBlue,oldLeather,linen];

        for(let i=0;i<7;i++){

            const bh=.19+(i%3)*.045;
            const bz=z-.36+i*.095;

            box(.24,bh,.075,
                x-.08,.49+bh/2,bz,covers[i%4]);

            box(.215,bh-.018,.055,
                x-.08,.49+bh/2,bz,oldPaper);

            box(.018,bh,.077,
                x-.21,.49+bh/2,bz,covers[i%4]);
        }

        // Folded blankets on the bottom shelf.
        for(let i=0;i<4;i++){
            softBox(.48-i*.018,.045,.53,
                x,.14+i*.045,z+.08,
                i<2?linen:fadedRed);
        }

        solid(w+.1,h,d+.1,x,h/2,z);
    }

    storageTrunk(-1.78,4.2,.86,.65,.48);
    storageTrunk(1.78,2.1,.78,.60,.42);

    // Dark subfloor prevents light showing through seams.
    aroundHatch(
        -span,span,-halfLength,halfLength,
        (x0,x1,z0,z1)=>{
            box(
                x1-x0,.025,z1-z0,
                (x0+x1)/2,-.052,(z0+z1)/2,dark
            );
        }
    );

    // Staggered timber floorboards.
    let x = -span;

    while(x < span-.01) {
        const w = Math.min(.16+rnd()*.22,span-x);
        let z = -halfLength;

        while(z < halfLength-.01) {
            const d = Math.min(
                1.0+rnd()*2.6,
                halfLength-z
            );

            const plankMaterial=pick();

            aroundHatch(
                x+.002,x+w-.002,
                z+.003,z+d-.003,
                (x0,x1,z0,z1)=>{
                    box(
                        x1-x0,.065,z1-z0,
                        (x0+x1)/2,-.0325,
                        (z0+z1)/2,plankMaterial
                    );
                }
            );

            z += d;
        }

        x += w;
    }

    // Roof boards terminate below the exterior roof.
    const angle = Math.atan(pitch);
    const slope = Math.hypot(span,span*pitch);

    for(const side of [-1,1]) {
        const cx = side*span/2;
        const cy = roofHeight(cx);

        box(
            slope,.045,halfLength*2,
            cx,cy,0,lining,
            [0,0,-side*angle]
        );

        // Rafters stop short of the ridge beam.
        const start = .12;
        const end = span;
        const mid = (start+end)/2;
        const len = (end-start)/Math.cos(angle);

        for(let z=-6.5;z<6.7;z+=1.45) {
            const rz = z+(rnd()-.5)*.10;

            box(
                len,.10,.13,
                side*mid,
                roofHeight(mid)-.075,
                rz,pick(),
                [0,0,-side*angle]
            );
        }

        // Longitudinal purlins outside walking space.
        for(const px of [2.15,3.65]) {
            box(
                .13,.14,halfLength*2,
                side*px,
                roofHeight(px)-.12,
                0,dark
            );
        }
    }

    // Concealed backing closes the ridge lining seam.
    box(
        .32,.045,halfLength*2,
        0,peak-.035,0,lining
    );

    // Continuous ridge beam with clean junction.
    box(
        .22,.15,halfLength*2,
        0,peak-.085,0,dark
    );

    // High collar ties above the central passage.
    for(const z of [-5.5,-1.9,2.0,5.7]) {
        box(
            1.48,.075,.13,
            0,peak-.34,z,pick()
        );
    }

    // Knee walls and low storage recesses.
    for(const side of [-1,1]) {
        const kx = side*kneeX;
        const kh = Math.min(
            1.08,roofHeight(kx)-.17
        );

        box(.13,.09,13.6,kx,.045,0,dark);
        box(.13,.10,13.6,kx,kh,0,dark);

        for(let z=-6.5;z<6.6;z+=.85) {
            box(
                .12,kh,.10,
                kx,kh/2,z,pick()
            );
        }

        // Partial boarded sections, leaving storage bays.
        for(const [a,b] of [
            [-6.7,-4.4],
            [-1.9,.1],
            [3.8,6.7]
        ]) {
            for(let z=a;z<b;z+=.22) {
                const d = Math.min(.215,b-z);

                box(
                    .045,kh-.12,d,
                    kx,kh/2,z+d/2,pick()
                );
            }
        }

        solid(.14,kh,13.6,kx,kh/2,0);
    }

    // Individually shaped vertical gable planks.
    function gableBoard(x0,x1,bottom,top0,top1,z,mat) {
        if(Math.min(top0,top1)<=bottom) return;

        const shape = new THREE.Shape();

        shape.moveTo(x0,bottom);
        shape.lineTo(x1,bottom);
        shape.lineTo(x1,top1);
        shape.lineTo(x0,top0);
        shape.closePath();

        const geo = new THREE.ExtrudeGeometry(shape,{
            depth:.045,
            bevelEnabled:false,
            steps:1
        });

        queue(geo,mat,[0,0,z],[0,0,0]);
    }

    const windowW = .82;
    const windowBottom = .60;
    const windowTop = 1.35;

    for(const z of [-halfLength,halfLength-.045]) {
        const hasWindow = z<0;

        for(let a=-span;a<span-.001;a+=.20) {
            const b=Math.min(a+.195,span);
            const t0=roofHeight(a)-.025;
            const t1=roofHeight(b)-.025;

            const cuts=[a,b];

            if(hasWindow) {
                for(const edge of [-windowW/2,windowW/2]) {
                    if(edge>a && edge<b) cuts.push(edge);
                }
            }

            cuts.sort((a,b)=>a-b);

            for(let i=0;i<cuts.length-1;i++) {
                const l=cuts[i],r=cuts[i+1];
                const lt=roofHeight(l)-.025;
                const rt=roofHeight(r)-.025;
                const inside=hasWindow &&
                    Math.abs((l+r)/2)<windowW/2;

                if(inside) {
                    gableBoard(
                        l,r,0,windowBottom,
                        windowBottom,z,pick()
                    );

                    gableBoard(
                        l,r,windowTop,lt,rt,z,pick()
                    );
                } else {
                    gableBoard(l,r,0,lt,rt,z,pick());
                }
            }

            if(!hasWindow || Math.abs(a)>.48) {
                const h=Math.max(0,Math.min(t0,t1));

                if(h>.05) box(
                    .035,h,.035,
                    a,h/2,z+(z<0?.065:-.02),
                    dark
                );
            }
        }

        solid(
            span*2,peak,.12,
            0,peak/2,z
        );
    }

    // Gable window frame, sill and crossbars.
    const wz=-halfLength+.075;
    const wy=(windowBottom+windowTop)/2;
    const wh=windowTop-windowBottom;

    for(const side of [-1,1]) {
        box(
            .075,wh+.14,.13,
            side*(windowW/2+.025),wy,wz,dark
        );

        box(
            windowW+.15,.075,.13,
            0,wy+side*(wh/2+.025),wz,dark
        );
    }

    box(.045,wh,.06,0,wy,wz,dark);
    box(windowW,.045,.06,0,wy,wz,dark);
    box(windowW+.22,.065,.24,
        0,windowBottom-.055,wz+.04,pick());



    // Dark, dusty, blue-tinted antique window.
    {
        const glass=new THREE.MeshStandardMaterial({
            color:0x263b50,
            roughness:.72,
            metalness:.12,
            emissive:0x152333,
            emissiveIntensity:.18
        });

        for(const sx of [-1,1]){
            for(const sy of [-1,1]){
                box(
                    windowW/2-.05,
                    wh/2-.05,
                    .012,
                    sx*windowW/4,
                    wy+sy*wh/4,
                    wz-.035,
                    glass
                );
            }
        }
    }

    // Small iron nail heads, kept clear of the hatch.
    for(let z=-6.5;z<6.6;z+=.72){
        for(let x=-2.1;x<2.2;x+=.38){
            if(Math.abs(z+2.67)<.7 && Math.abs(x)<.7)continue;
            queue(new THREE.CylinderGeometry(.007,.007,.002,6),metal,[x,.001,z],[0,0,0]);
        }
    }
    // Merge static architecture by material.
    for(const [mat,geometries] of batches) {
        const merged=mergeGeometries(geometries,false);

        if(!merged) {
            throw new Error('Attic geometry merge failed');
        }

        const mesh=new THREE.Mesh(merged,mat);
        mesh.castShadow=true;
        mesh.receiveShadow=true;
        root.add(mesh);

        geometries.forEach(g=>g.dispose());
    }

    // Proper hanging bulb assembly.
    const fixture=new THREE.Group();
    fixture.position.set(.55,roofHeight(.55)-.12,-2.8);
    root.add(fixture);

    function part(geometry,material,y) {
        const mesh=new THREE.Mesh(geometry,material);
        mesh.position.y=y;
        fixture.add(mesh);
        return mesh;
    }

    part(
        new THREE.CylinderGeometry(.006,.006,.16,8),
        metal,-.08
    );

    part(
        new THREE.CylinderGeometry(.035,.029,.065,16),
        metal,-.19
    );

    const bulbMat=new THREE.MeshStandardMaterial({
        color:0xffe5bd,
        emissive:0xffc477,
        emissiveIntensity:2.1,
        roughness:.22
    });

    const bulb=part(
        new THREE.SphereGeometry(.043,16,12),
        bulbMat,-.25
    );

    bulb.scale.y=1.25;

    const warm=new THREE.PointLight(
        0xffc58a,5.5,7,2
    );

    warm.position.set(0,-.27,0);
    fixture.add(warm);

    const fill=new THREE.PointLight(
        0xd0b79a,2.0,8,2
    );

    fill.position.set(0,1.35,4.8);
    root.add(fill);

    // Continuous ridge cap conceals the remaining seam.
    const ridgeCap = new THREE.Mesh(
        new THREE.BoxGeometry(.34,.13,13.72),
        dark
    );

    ridgeCap.position.set(0,peak-.095,0);
    ridgeCap.receiveShadow=true;
    root.add(ridgeCap);

    // Cold winter moonlight from the gable window.
    const moon = new THREE.SpotLight(
        0x9fc8ff, 22, 10, .48, .65, 1.5
    );

    moon.position.set(0,1.12,-6.65);
    moon.target.position.set(.2,.05,-2.4);

    root.add(moon,moon.target);

    const blueFill = new THREE.PointLight(
        0x83aaff, 2.8, 8, 2
    );

    blueFill.position.set(0,1.15,-5.9);
    blueFill.intensity=0;

    // Reduce the overpowering orange lighting.
    warm.color.setHex(0xffd5a1);
    warm.intensity=3.8;

    fill.color.setHex(0xc5c9d2);
    fill.intensity=1.0;

    // Soft procedural light shaft.
    const shaftGeometry = new THREE.CylinderGeometry(
        .25, .95, 4.3, 24, 1, true
    );

    const shaftMaterial = new THREE.ShaderMaterial({
        transparent:true,
        depthWrite:false,
        side:THREE.DoubleSide,
        blending:THREE.AdditiveBlending,
        uniforms:{
            tint:{value:new THREE.Color(0x8fb9ff)}
        },
        vertexShader:`
            varying vec2 vUv;
            void main(){
                vUv=uv;
                gl_Position=projectionMatrix*
                    modelViewMatrix*vec4(position,1.0);
            }
        `,
        fragmentShader:`
            varying vec2 vUv;
            uniform vec3 tint;
            void main(){
                float fade=sin(vUv.y*3.14159);
                gl_FragColor=vec4(tint,fade*.008);
            }
        `
    });

    const shaft = new THREE.Mesh(
        shaftGeometry,shaftMaterial
    );

    const from = new THREE.Vector3(0,1.05,-6.6);
    const to = new THREE.Vector3(.2,.15,-2.4);

    shaft.position.copy(from).lerp(to,.5);

    shaft.quaternion.setFromUnitVectors(
        new THREE.Vector3(0,1,0),
        from.clone().sub(to).normalize()
    );

    shaft.visible=false;
    root.add(shaft);

    // Floating dust: one lightweight Points system.
    const dustCount=110;
    const dustPositions=new Float32Array(dustCount*3);
    const dustBase=new Float32Array(dustCount*3);

    for(let i=0;i<dustCount;i++){
        dustBase[i*3]=(rnd()-.5)*2.5;
        dustBase[i*3+1]=.25+rnd()*1.25;
        dustBase[i*3+2]=-6.2+rnd()*9;
    }

    dustPositions.set(dustBase);

    const dustGeo=new THREE.BufferGeometry();

    dustGeo.setAttribute(
        'position',
        new THREE.BufferAttribute(dustPositions,3)
    );

    const dustCanvas=document.createElement('canvas');
    dustCanvas.width=dustCanvas.height=32;

    const dc=dustCanvas.getContext('2d');
    const gradient=dc.createRadialGradient(
        16,16,0,16,16,16
    );

    gradient.addColorStop(0,'rgba(255,255,255,.9)');
    gradient.addColorStop(.3,'rgba(255,255,255,.35)');
    gradient.addColorStop(1,'rgba(255,255,255,0)');

    dc.fillStyle=gradient;
    dc.fillRect(0,0,32,32);

    const dust=new THREE.Points(
        dustGeo,
        new THREE.PointsMaterial({
            color:0xd8e0ec,
            map:new THREE.CanvasTexture(dustCanvas),
            size:.025,
            transparent:true,
            opacity:.45,
            depthWrite:false,
            sizeAttenuation:true
        })
    );

    root.add(dust);

    let atmosphereTime=0;

    function update(dt){
        if(!root.visible)return;

        atmosphereTime+=Math.min(dt,.05);

        warm.intensity=13*(
            1+.025*Math.sin(atmosphereTime*2.7)
            +.012*Math.sin(atmosphereTime*11.3)
        );

        fixture.rotation.z=
            Math.sin(atmosphereTime*.65)*.012;

        for(let i=0;i<dustCount;i++){
            dustPositions[i*3]=dustBase[i*3]+
                Math.sin(atmosphereTime*.23+i)*.09;

            dustPositions[i*3+1]=dustBase[i*3+1]+
                Math.sin(atmosphereTime*.31+i*2)*.055;

            dustPositions[i*3+2]=dustBase[i*3+2]+
                Math.cos(atmosphereTime*.18+i)*.12;
        }

        dustGeo.attributes.position.needsUpdate=true;
    }


    const originalLights=new Map();

    function enterAtticLighting(){

        scene.traverse(light=>{

            if(!light.isLight)return;

            let parent=light;

            while(parent){
                if(parent===root)return;
                parent=parent.parent;
            }

            if(originalLights.has(light))return;

            originalLights.set(light,light.intensity);

            if(light.isHemisphereLight ||
               light.isAmbientLight){

                light.intensity *= .075;

            }else{
                light.intensity *= .04;
            }
        });
    }

    function restoreCabinLighting(){

        for(const [light,intensity] of originalLights){
            light.intensity=intensity;
        }

        originalLights.clear();
    }

    // Unified lighting: warm practical, cool window, readable shadows.
    warm.color.setHex(0xd8e4ff);
    warm.intensity=10; warm.distance=9; warm.decay=2;
    fill.color.setHex(0x9bb5d8); fill.intensity=4; fill.distance=6;
    moon.color.setHex(0xaacaff); moon.intensity=38;
    moon.distance=10; moon.angle=.40; moon.penumbra=.85;
    blueFill.intensity=6;
    root.add(new THREE.HemisphereLight(0xa9c4ef,0x424b60,.85));
    shaft.visible=true;
    const haloCanvas=document.createElement('canvas');
    haloCanvas.width=haloCanvas.height=128;
    const hc=haloCanvas.getContext('2d');
    const hg=hc.createRadialGradient(64,64,0,64,64,64);
    hg.addColorStop(0,'rgba(255,220,165,.65)');
    hg.addColorStop(.22,'rgba(255,195,110,.18)');
    hg.addColorStop(1,'rgba(255,195,110,0)');
    hc.fillStyle=hg; hc.fillRect(0,0,128,128);
    const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(haloCanvas),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
    halo.position.y=-.25; halo.scale.set(.48,.48,1); fixture.add(halo);
    const windowLight=new THREE.PointLight(0xb5d2ff,3,3,2);
    windowLight.position.set(0,1.0,-6.45); root.add(windowLight);
    buildAtticAtmosphere(root);

    addAtticDetails(root);

    moon.intensity=0;
    moon.visible=false;

    windowLight.intensity=0;
    windowLight.visible=false;

    shaft.visible=false;



    {
        const c=document.createElement('canvas');
        c.width=c.height=256;
        const ctx=c.getContext('2d');

        ctx.strokeStyle='rgba(220,230,240,.62)';
        ctx.lineWidth=.8;

        const rays=10;

        for(let i=0;i<=rays;i++){

            const a=i/rays*Math.PI/2;

            ctx.beginPath();
            ctx.moveTo(4,4);
            ctx.lineTo(
                4+Math.cos(a)*245,
                4+Math.sin(a)*245
            );
            ctx.stroke();
        }

        for(let r=25;r<245;r+=24){

            ctx.beginPath();

            for(let i=0;i<=rays;i++){

                const a=i/rays*Math.PI/2;
                const x=4+Math.cos(a)*r;
                const y=4+Math.sin(a)*r;

                if(i===0)ctx.moveTo(x,y);
                else ctx.lineTo(x,y);
            }

            ctx.stroke();
        }

        const texture=new THREE.CanvasTexture(c);

        const mat=new THREE.MeshBasicMaterial({
            map:texture,
            transparent:true,
            opacity:.38,
            depthWrite:false,
            side:THREE.DoubleSide
        });

        const geo=new THREE.PlaneGeometry(1,1);

        const locations=[
            [-2.18,1.05,-5.9,.32],
            [2.18,1.03,-4.1,.42],
            [-2.18,1.05,3.7,.28],
            [2.18,1.03,5.8,.35],
            [-1.65,1.32,-6.6,.31],
            [1.65,1.32,6.6,.40],
            [-2.15,.85,.8,.24],
            [2.15,.92,-.8,.28]
        ];

        for(const [x,y,z,size] of locations){

            const web=new THREE.Mesh(geo,mat);

            web.position.set(x,y,z);
            web.scale.set(size,size,1);
            web.rotation.y=x<0?.85:-.85;
            web.rotation.z=x<0?-.25:.25;
            web.name='corner-cobweb';

            root.add(web);
        }
    }



    // Attic performance budget.
    root.traverse(obj=>{

        if(obj.isLight){
            obj.castShadow=false;
        }

        if(obj.isMesh){

            const name=obj.name.toLowerCase();

            if(/dust|web|paper|glass|bottle|rug/.test(name)){
                obj.castShadow=false;
            }
        }
    });



    // Twilight-inspired cold reflected light.
    const twilightFill=new THREE.HemisphereLight(
        0xa8bfdc,
        0x454653,
        .48
    );

    root.add(twilightFill);

    const twilightBounce=new THREE.PointLight(
        0x8caed9,4.5,9,2
    );

    twilightBounce.position.set(0,1.35,0);
    twilightBounce.visible=false;

    warm.color.setHex(0xc1d0e5);
    fill.color.setHex(0x8a9ebc);
    moon.color.setHex(0xa3c4ee);
    blueFill.color.setHex(0x91b0d9);

    const twilightGrade=document.createElement('div');

    twilightGrade.style.cssText=`
        position:fixed;
        inset:0;
        pointer-events:none;
        z-index:3;
        background:rgba(70,106,158,.13);
        mix-blend-mode:color;
        display:none;
    `;

    document.body.appendChild(twilightGrade);

    // Final cinematic lighting palette.
    warm.color.setHex(0xa6bfe8);
    warm.intensity=9;

    fill.color.setHex(0x819fc8);
    fill.intensity=3;

    twilightFill.color.setHex(0x91b5e4);
    twilightFill.groundColor.setHex(0x39495e);

    twilightGrade.style.background=
        'rgba(52,91,150,.26)';

    twilightGrade.style.mixBlendMode='color';





    buildAtticModels(root,renderer);

    root.visible=false;

    return {
        root,
        colliders,
        floorY,
        update,
        show(){
        root.visible=true;
        twilightGrade.style.display='block';
        enterAtticLighting();

    },
        hide(){
        twilightGrade.style.display='none';
        root.visible=false;
        restoreCabinLighting();

    }
    };
}
