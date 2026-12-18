import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as THREE from 'three';

export function addAtticDetails(root){

    const group=new THREE.Group();
    group.name='attic-final-details';
    root.add(group);

    let seed=8721;

    function rnd(){
        seed=(seed*1664525+1013904223)>>>0;
        return seed/4294967296;
    }

    const loader=new THREE.TextureLoader();

    const woodMap=loader.load(
        new URL(
            './material-textures/timber-albedo.jpg',
            import.meta.url
        ).href
    );

    woodMap.colorSpace=THREE.SRGBColorSpace;

    const wood=new THREE.MeshStandardMaterial({
        map:woodMap,
        color:0x776353,
        roughness:.96
    });

    const iron=new THREE.MeshStandardMaterial({
        color:0x494b4c,
        metalness:.45,
        roughness:.88
    });

    function mesh(geo,mat,x,y,z,parent=group){
        const m=new THREE.Mesh(geo,mat);
        m.position.set(x,y,z);
        m.receiveShadow=true;
        parent.add(m);
        return m;
    }

    function box(w,h,d,x,y,z,mat,parent=group){
        return mesh(
            new THREE.BoxGeometry(w,h,d),
            mat,x,y,z,parent
        );
    }

    // Broken antique mirror.
    const mirror=new THREE.Group();

    mirror.position.set(1.91,.04,3.25);
    mirror.rotation.y=-Math.PI/2;
    mirror.rotation.x=-.12;
    group.add(mirror);

    box(.64,.88,.035,0,.44,0,wood,mirror);

    for(const x of [-.30,.30]){
        box(.055,.90,.065,x,.44,.025,wood,mirror);
    }

    for(const y of [.015,.87]){
        box(.65,.055,.065,0,y,.025,wood,mirror);
    }

    const glass=new THREE.MeshStandardMaterial({
        color:0x9ba8b1,
        metalness:.65,
        roughness:.26
    });

    const shards=[
        [[-.27,.05],[-.04,.05],[.03,.43],[-.27,.28]],
        [[-.27,.28],[.03,.43],[-.12,.83],[-.27,.83]],
        [[-.12,.83],[.03,.43],[.27,.69],[.27,.83]],
        [[.03,.43],[.27,.69],[.27,.19]],
        [[.03,.43],[.27,.19],[.13,.05],[-.04,.05]]
    ];

    for(const points of shards){
        const shape=new THREE.Shape();

        points.forEach(([x,y],i)=>{
            if(i===0)shape.moveTo(x,y);
            else shape.lineTo(x,y);
        });

        shape.closePath();

        mesh(
            new THREE.ShapeGeometry(shape),
            glass,0,0,.026,mirror
        );
    }

    // Loose fragments of broken glass.
    for(let i=0;i<8;i++){
        const shape=new THREE.Shape();

        shape.moveTo(0,0);
        shape.lineTo(.035+rnd()*.04,.015);
        shape.lineTo(.018,.04+rnd()*.04);
        shape.closePath();

        const shard=mesh(
            new THREE.ShapeGeometry(shape),
            glass,
            1.48+rnd()*.28,
            .008,
            3.0+rnd()*.5
        );

        shard.rotation.x=-Math.PI/2;
        shard.rotation.z=rnd()*6.28;
    }

    // Dusty old glass bottles.
    const bottleColors=[
        0x384c42,0x59432e,0x536268
    ];

    for(let i=0;i<5;i++){

        const bottle=new THREE.Group();

        bottle.position.set(
            -1.68+rnd()*.17,
            0,
            -4.2+rnd()*.65
        );

        group.add(bottle);

        const h=.16+rnd()*.12;

        const profile=[
            [0,0],[.045,0],[.05,.015],
            [.05,h*.65],[.034,h*.79],
            [.018,h*.84],[.018,h],
            [.024,h],[.024,h+.012]
        ].map(p=>new THREE.Vector2(...p));

        const mat=new THREE.MeshStandardMaterial({
            color:bottleColors[i%3],
            roughness:.38,
            metalness:.08
        });

        mesh(
            new THREE.LatheGeometry(profile,24),
            mat,0,0,0,bottle
        );
    }

    // Old empty picture frames.
    for(let i=0;i<3;i++){

        const frame=new THREE.Group();

        frame.position.set(
            -1.96+i*.06,.04,2.2+i*.18
        );

        frame.rotation.y=Math.PI/2;
        frame.rotation.x=-.13-i*.03;

        group.add(frame);

        const w=.27+i*.07;
        const h=.34+i*.05;

        for(const x of [-w/2,w/2]){
            box(.035,h,.035,x,h/2,0,wood,frame);
        }

        for(const y of [0,h]){
            box(w,.035,.035,0,y,0,wood,frame);
        }
    }

    // Forgotten metal tins.
    for(let i=0;i<4;i++){

        const h=.09+rnd()*.08;
        const x=1.72+rnd()*.18;
        const z=-2.1+rnd()*.65;

        mesh(
            new THREE.CylinderGeometry(.065,.065,h,24),
            iron,x,h/2,z
        );

        mesh(
            new THREE.CylinderGeometry(.071,.071,.012,24),
            iron,x,h,z
        );
    }

    // Fine textured cobwebs.
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=512;

    const ctx=canvas.getContext('2d');

    const cx=22,cy=22;
    const rays=11;

    ctx.strokeStyle='rgba(218,224,230,.72)';
    ctx.lineWidth=1.15;

    const ends=[];

    for(let i=0;i<rays;i++){

        const t=i/(rays-1);

        const x=25+460*(1-t);
        const y=25+460*t;

        ends.push([x,y]);

        ctx.beginPath();
        ctx.moveTo(cx,cy);
        ctx.lineTo(x,y);
        ctx.stroke();
    }

    for(let ring=1;ring<=8;ring++){

        const t=ring/9;

        ctx.beginPath();

        ends.forEach(([x,y],i)=>{

            const X=cx+(x-cx)*t;
            const Y=cy+(y-cy)*t;

            if(i===0)ctx.moveTo(X,Y);
            else ctx.lineTo(X,Y);
        });

        ctx.stroke();
    }

    const webMap=new THREE.CanvasTexture(canvas);

    const webMat=new THREE.MeshBasicMaterial({
        map:webMap,
        transparent:true,
        opacity:.42,
        depthWrite:false,
        side:THREE.DoubleSide
    });

    const locations=[
        [-2.20,.86,-5.8,.38,1.57],
        [2.18,.91,-4.1,.32,-1.57],
        [-2.15,.92,5.45,.42,1.57],
        [2.15,.87,3.55,.34,-1.57],
        [-1.40,1.25,-1.9,.31,.15],
        [1.45,1.22,2.0,.35,-.18],
        [-2.12,.85,.65,.28,1.57],
        [1.98,.77,5.9,.31,-1.57]
    ];

    for(const [x,y,z,size,angle] of locations){

        const web=mesh(
            new THREE.PlaneGeometry(size,size),
            webMat,x,y,z
        );

        web.rotation.y=angle;
        web.rotation.z=.4+rnd()*.5;
    }



    // Additional low-poly household clutter.
    const ceramic=new THREE.MeshStandardMaterial({
        color:0x827e70,
        roughness:.94
    });

    const leather=new THREE.MeshStandardMaterial({
        color:0x42362d,
        roughness:.98
    });

    const paper=new THREE.MeshStandardMaterial({
        color:0xb1a38a,
        roughness:1
    });

    const wicker=new THREE.MeshStandardMaterial({
        color:0x89704e,
        roughness:1
    });

    // Old ceramic pots.
    const potProfile=[
        [0,0],[.09,0],[.12,.04],
        [.14,.12],[.12,.22],
        [.075,.25],[.075,.28],
        [.065,.28],[.065,.24],
        [.105,.20],[.11,.06],[0,.02]
    ].map(p=>new THREE.Vector2(...p));

    const potGeo=new THREE.LatheGeometry(
        potProfile,16
    );

    for(const [x,z,scale] of [
        [-1.85,-4.65,1],
        [-2.02,-4.90,.72],
        [1.88,1.55,.85]
    ]){
        const pot=mesh(
            potGeo,ceramic,x,0,z
        );

        pot.scale.setScalar(scale);
    }

    // Wicker storage baskets.
    for(const [x,z] of [
        [1.85,-4.65],
        [-1.85,1.05]
    ]){

        mesh(
            new THREE.CylinderGeometry(
                .19,.135,.24,16,1,true
            ),
            wicker,x,.12,z
        );

        mesh(
            new THREE.CylinderGeometry(
                .135,.135,.018,16
            ),
            wicker,x,.012,z
        );

        for(let i=0;i<7;i++){

            const radius=.14+i*.008;

            const ring=mesh(
                new THREE.TorusGeometry(
                    radius,.009,4,16
                ),
                wicker,x,.025+i*.032,z
            );

            ring.rotation.x=Math.PI/2;
        }
    }

    // Stacks of old books and notebooks.
    for(const [x,z] of [
        [-1.84,-.1],
        [1.86,-3.8],
        [1.83,5.9]
    ]){

        for(let i=0;i<5;i++){

            const y=.035+i*.055;
            const w=.19+rnd()*.08;
            const d=.15+rnd()*.06;

            const book=new THREE.Group();

            book.position.set(x,y,z);
            book.rotation.y=(rnd()-.5)*.55;

            group.add(book);

            box(w,.038,d,0,0,0,paper,book);
            box(w+.012,.007,d+.012,
                0,.022,0,leather,book);
            box(w+.012,.007,d+.012,
                0,-.022,0,leather,book);
            box(.012,.05,d,
                -w/2,0,0,leather,book);
        }
    }

    // Forgotten rolled documents.
    for(let i=0;i<5;i++){

        const roll=mesh(
            new THREE.CylinderGeometry(
                .023,.023,.24,10
            ),
            paper,
            -1.8+rnd()*.2,
            .026,
            -3.4+rnd()*.4
        );

        roll.rotation.z=Math.PI/2;
        roll.rotation.y=rnd()*Math.PI;
    }

    // An old stopped clock.
    const clock=new THREE.Group();

    clock.position.set(1.95,.18,2.75);
    clock.rotation.y=-Math.PI/2;

    group.add(clock);

    const clockBody=mesh(
        new THREE.CylinderGeometry(
            .15,.15,.055,24
        ),
        wood,0,0,0,clock
    );

    clockBody.rotation.x=Math.PI/2;

    mesh(
        new THREE.CircleGeometry(.126,24),
        paper,0,0,.029,clock
    );

    for(let i=0;i<12;i++){

        const a=i*Math.PI/6;

        box(.006,.018,.003,
            Math.sin(a)*.108,
            Math.cos(a)*.108,
            .032,iron,clock
        ).rotation.z=-a;
    }

    box(.008,.075,.004,
        0,.032,.035,iron,clock
    ).rotation.z=-.8;

    box(.006,.105,.004,
        0,-.025,.036,iron,clock
    ).rotation.z=.65;

    // Batch static decorative objects.
    group.updateMatrixWorld(true);

    const batches=new Map();
    const originals=[];

    const inverse=group.matrixWorld.clone().invert();

    group.traverse(obj=>{

        if(!obj.isMesh)return;
        if(Array.isArray(obj.material))return;
        if(obj.material.transparent)return;

        let geo=obj.geometry.index
            ?obj.geometry.toNonIndexed()
            :obj.geometry.clone();

        geo.applyMatrix4(
            inverse.clone().multiply(obj.matrixWorld)
        );

        if(!batches.has(obj.material)){
            batches.set(obj.material,[]);
        }

        batches.get(obj.material).push(geo);
        originals.push(obj);
    });

    for(const [material,geometries] of batches){

        const merged=mergeGeometries(geometries,false);

        if(!merged)continue;

        const object=new THREE.Mesh(merged,material);

        object.castShadow=false;
        object.receiveShadow=true;

        group.add(object);

        for(const original of originals){
            if(original.material===material){
                original.removeFromParent();
            }
        }

        geometries.forEach(g=>g.dispose());
    }

    console.log('Attic decorative batches:',batches.size);

    console.log('Attic final details installed.');
}
