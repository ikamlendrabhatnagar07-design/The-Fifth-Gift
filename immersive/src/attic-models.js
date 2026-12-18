import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export function buildAtticModels(root,renderer){

    const loader=new GLTFLoader();
    const ktx2=new KTX2Loader();

    ktx2.setTranscoderPath(
        import.meta.env.BASE_URL+
        'immersive/public/basis/'
    );

    ktx2.detectSupport(renderer);
    loader.setKTX2Loader(ktx2);

    loader.setMeshoptDecoder(MeshoptDecoder);
    const cache=new Map();

    const base=import.meta.env.BASE_URL+'immersive/public/attic-assets/';

    function load(id){

        if(!cache.has(id)){
            cache.set(id,loader.loadAsync(
                id==='furnace'
                    ? `${base}furnace/stove.glb`
                    : `${base}${id}/${id}_1k.gltf`
            ));
        }

        return cache.get(id);
    }

    async function place(id,x,y,z,width,angle=0,variant=null){

        const gltf=await load(id);
        const model=gltf.scene.clone(true);

        if(variant){
            model.traverse(node=>{
                if(node.isMesh){
                    const materials=Array.isArray(node.material)
                        ?node.material:[node.material];

                    node.visible=materials.some(
                        m=>m.name===variant
                    );
                }
            });
        }

        model.updateMatrixWorld(true);

        const bounds=new THREE.Box3();

        model.traverse(node=>{
            if(node.isMesh && node.visible){
                node.geometry.computeBoundingBox();

                bounds.union(
                    node.geometry.boundingBox.clone()
                    .applyMatrix4(node.matrixWorld)
                );

                node.receiveShadow=true;
                node.castShadow=false;
            }
        });

        if(bounds.isEmpty())
            throw new Error('Empty model: '+id);

        const size=bounds.getSize(new THREE.Vector3());
        const center=bounds.getCenter(new THREE.Vector3());

        const scale=width/Math.max(size.x,size.z);

        const group=new THREE.Group();

        model.scale.multiplyScalar(scale);

        model.position.sub(
            new THREE.Vector3(
                center.x,bounds.min.y,center.z
            ).multiplyScalar(scale)
        );

        group.add(model);
        group.position.set(x,y,z);
        group.rotation.y=angle;
        group.name=id;

        root.add(group);

        console.log('Attic model loaded:',id);

        return group;
    }

    async function populate(){

        // Additional irregular storage clusters.
        const extraClutter=[
            ['cardboard_box_01',-1.90,0,2.35,.48,.42],
            ['cardboard_box_01',-1.96,0,2.90,.39,-.18],
            ['cardboard_box_01',1.92,0,-2.10,.43,.28],
            ['cardboard_box_01',1.94,0,-2.65,.52,-.36],
            ['CheeseBox_01',-1.83,0,-3.85,.42,.35],
            ['CheeseBox_01',1.84,0,3.35,.39,-.24],
            ['CheeseBox_01',-1.94,0,6.10,.35,.51],
            ['vintage_suitcase',1.93,0,-3.05,.52,.38,
                'vintage_suitcase_02']
        ];

        Promise.allSettled(
            extraClutter.map(args=>place(...args))
        );



        // Naturally clustered cardboard storage.
        await Promise.all([
            place('cardboard_box_01',-1.76,0,-.40,.72,.29),
            place('cardboard_box_01',1.70,0,4.65,.68,-.32),
            place('cardboard_box_01',-1.92,0,-1.10,.58,-.28),
            place('cardboard_box_01',1.91,0,5.48,.62,.24),
            place('cardboard_box_01',-1.78,0,-5.25,.74,.36),

            // Two individually textured suitcases.
            place('vintage_suitcase',1.78,0,.45,.76,-.26,
                'vintage_suitcase_01'),

            place('vintage_suitcase',-1.78,.58,4.2,.64,-.09,
                'vintage_suitcase_02'),

            // Antique wooden storage boxes.
            place('CheeseBox_01',1.78,0,-1.45,.48,.18),
            place('CheeseBox_01',-1.78,0,5.55,.54,-.16),
            place('CheeseBox_01',1.78,0,-5.75,.52,.08)
        ]);


        // Additional irregular storage clusters.
        const bottom=await place(
            'cardboard_box_01',1.76,0,3.45,.78,-.24
        );

        bottom.updateWorldMatrix(true,true);

        const height=new THREE.Box3()
            .setFromObject(bottom)
            .getSize(new THREE.Vector3()).y;

        await place(
            'cardboard_box_01',
            1.73,height,3.45,.51,.19
        );

        await Promise.all([
            place('cardboard_box_01',
                -1.8,0,-6.1,.61,-.31),

            place('CheeseBox_01',
                -1.7,0,3.15,.45,.38),

            place('CheeseBox_01',
                1.7,0,1.35,.42,-.27)
        ]);


        console.log('Realistic attic assets ready.');
    }

    // Story-ready keepsake box, opposite the furnace.
    const timber=new THREE.MeshStandardMaterial({color:0x674630,roughness:.92});
    const iron=new THREE.MeshStandardMaterial({color:0x514b42,metalness:.65,roughness:.8});
    const keepsake=new THREE.Group(); keepsake.name='attic-keepsake-box'; keepsake.position.set(.65,0,-6.05); root.add(keepsake);
    function part(parent,w,h,d,x,y,z,mat){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.receiveShadow=true;parent.add(m);return m;}
    part(keepsake,.65,.045,.42,0,.045,0,timber);
    for(const x of [-.30,.30])part(keepsake,.045,.24,.42,x,.17,0,timber);
    for(const z of [-.19,.19])part(keepsake,.65,.24,.045,0,.17,z,timber);
    const lid=new THREE.Group();lid.name='keepsake-lid';lid.position.set(0,.30,-.21);keepsake.add(lid);
    part(lid,.68,.055,.45,0,.025,.225,timber);
    for(const x of [-.22,.22])part(lid,.07,.025,.10,x,.06,.04,iron);
    part(lid,.075,.10,.025,0,-.015,.45,iron);
    for(const x of [-.30,.30])for(const z of [-.19,.19])part(keepsake,.045,.24,.045,x,.17,z,iron);

    // Weathered walnut keepsake box.
    const walnutMap=new THREE.TextureLoader().load(
        new URL(
            './material-textures/timber-albedo.jpg',
            import.meta.url
        ).href
    );

    walnutMap.colorSpace=THREE.SRGBColorSpace;

    timber.map=walnutMap;
    timber.color.setHex(0x79563d);
    timber.roughness=.88;
    timber.needsUpdate=true;

    const brass=new THREE.MeshStandardMaterial({
        color:0x8e7548,
        metalness:.65,
        roughness:.65
    });

    lid.traverse(obj=>{
        if(obj.isMesh && obj.material===iron){
            obj.material=brass;
        }
    });

    const contents=new THREE.Group();
    contents.name='keepsake-interior';
    keepsake.add(contents);

    // Faded burgundy velvet lining.
    const velvet=new THREE.MeshStandardMaterial({
        color:0x48232e,
        roughness:1
    });

    part(contents,.55,.012,.33,0,.077,0,velvet);

    const agedPaper=new THREE.MeshStandardMaterial({
        color:0xc9bda0,
        roughness:.95
    });

    const photoMap=new THREE.TextureLoader().load(
        new URL(
            './walk-home/scene/photograph.webp',
            import.meta.url
        ).href
    );

    photoMap.colorSpace=THREE.SRGBColorSpace;

    const photoMat=new THREE.MeshStandardMaterial({
        map:photoMap,
        roughness:.85,
        color:0xe2d9c8
    });

    // Original childhood photograph.
    const photo=new THREE.Group();
    photo.name='keepsake-childhood-photo';
    photo.position.set(-.12,.13,.025);
    photo.rotation.y=.18;
    contents.add(photo);

    part(photo,.20,.006,.145,0,0,0,agedPaper);

    const print=new THREE.Mesh(
        new THREE.PlaneGeometry(.178,.119),
        photoMat
    );

    print.rotation.x=-Math.PI/2;
    print.position.y=.004;
    photo.add(print);

    // A folded handwritten birthday card.
    const cardCanvas=document.createElement('canvas');
    cardCanvas.width=512;
    cardCanvas.height=640;

    const cc=cardCanvas.getContext('2d');

    cc.fillStyle='#cbbca1';
    cc.fillRect(0,0,512,640);

    cc.strokeStyle='#92505a';
    cc.lineWidth=5;
    cc.strokeRect(22,22,468,596);

    cc.textAlign='center';
    cc.fillStyle='#75444c';
    cc.font='italic 46px cursive';
    cc.fillText('Happy Birthday',256,200);
    cc.fillText('Avani!',256,265);

    cc.font='italic 32px cursive';
    cc.fillText('Love, Tara',256,490);

    const cardMap=new THREE.CanvasTexture(cardCanvas);
    cardMap.colorSpace=THREE.SRGBColorSpace;

    const card=new THREE.Group();
    card.name='keepsake-birthday-card';
    card.position.set(.13,.105,-.055);
    card.rotation.y=-.22;
    contents.add(card);

    part(card,.15,.009,.19,0,0,0,agedPaper);

    const cardFace=new THREE.Mesh(
        new THREE.PlaneGeometry(.15,.19),
        new THREE.MeshStandardMaterial({
            map:cardMap,
            roughness:1
        })
    );

    cardFace.rotation.x=-Math.PI/2;
    cardFace.position.y=.005;
    card.add(cardFace);

    // Folded letter, concealed beneath a photograph.
    const letter=part(
        contents,.18,.014,.105,
        .09,.092,.075,agedPaper
    );

    letter.name='keepsake-hidden-letter';
    letter.rotation.y=.12;

    // Empty antique photograph frame.
    const frame=new THREE.Group();
    frame.name='keepsake-empty-frame';
    frame.position.set(-.13,.10,-.095);
    frame.rotation.y=-.12;
    contents.add(frame);

    for(const x of [-.082,.082]){
        part(frame,.018,.015,.12,x,0,0,timber);
    }

    for(const z of [-.055,.055]){
        part(frame,.18,.015,.018,0,0,z,timber);
    }

    const clueLight=new THREE.PointLight(0xffd7a7,1.4,1.8,2);clueLight.position.set(.65,.8,-5.8);root.add(clueLight);

    const shelfMap=new THREE.TextureLoader().load(
        new URL(
            './material-textures/timber-albedo.jpg',
            import.meta.url
        ).href
    );

    shelfMap.colorSpace=THREE.SRGBColorSpace;

    const shelfWood=new THREE.MeshStandardMaterial({
        map:shelfMap,
        color:0x9b8871,
        roughness:.96
    });

    // Elevated shelf near the stove, with reserved space for the journal.
    part(root,.48,.065,.70,-2.02,.85,5.25,shelfWood);
    for(const z of [5.0,5.5])part(root,.08,.23,.07,-2.16,.70,z,iron);
    

    for(const z of [5.0,5.5]){
        const brace=part(
            root,.055,.39,.065,
            -2.04,.67,z,shelfWood
        );
        brace.rotation.z=-.65;
    }

    // A small stack of forgotten books.
    const pages=new THREE.MeshStandardMaterial({
        color:0xa59a81,roughness:1
    });

    const covers=new THREE.MeshStandardMaterial({
        color:0x493b35,roughness:.96
    });

    for(let i=0;i<3;i++){
        const y=.902+i*.047;
        part(root,.20,.032,.25,-2.02,y,5.43,pages);
        part(root,.215,.008,.265,-2.02,y+.02,5.43,covers);
        part(root,.215,.008,.265,-2.02,y-.02,5.43,covers);
    }


    async function addRealisticBelongings(){

        const props=[
            ['painted_wooden_chair_02',
                -1.85,0,-3.65,.52,.42],

            ['wooden_lantern_01',
                -1.35,0,5.15,.22,-.18],

            ['carved_wooden_elephant',
                1.32,0,-.85,.19,.35]
        ];

        for(const args of props){
            try{
                await place(...args);
            }catch(error){
                console.warn(
                    'Optional attic prop:',args[0],error
                );
            }
        }
    }

    addRealisticBelongings();


    async function loadBrokenFurnace(){

        // Broken furnace beside the elevated shelf.
        const stove=await place(
            'furnace',-1.45,0,5.85,.72,Math.PI/2
        );

        stove.name='attic-broken-furnace';

        const fire=stove.getObjectByName('fire');
        if(fire)fire.visible=false;

        stove.traverse(node=>{
            if(!node.isMesh)return;

            const mats=Array.isArray(node.material)
                ?node.material:[node.material];

            for(const m of mats){
                if(m.emissive)m.emissive.setHex(0);
                m.emissiveIntensity=0;

                if(/iron|metal/i.test(m.name)){
                    m.roughness=.94;
                    m.color.multiplyScalar(.75);
                }
            }

            node.receiveShadow=true;
            node.castShadow=false;
        });

        stove.updateWorldMatrix(true,true);

        // Measure the imported stove.
        const bounds=new THREE.Box3();
        const inverse=stove.matrixWorld.clone().invert();

        stove.traverse(node=>{
            if(!node.isMesh || !node.visible)return;
            if(/fire/i.test(node.name))return;

            node.geometry.computeBoundingBox();

            bounds.union(
                node.geometry.boundingBox.clone()
                .applyMatrix4(
                    inverse.clone().multiply(node.matrixWorld)
                )
            );
        });

        const size=bounds.getSize(new THREE.Vector3());
        const center=bounds.getCenter(new THREE.Vector3());

        // Rusted, blackened iron.
        const rustCanvas=document.createElement('canvas');
        rustCanvas.width=rustCanvas.height=512;
        const rc=rustCanvas.getContext('2d');

        rc.fillStyle='#292826';
        rc.fillRect(0,0,512,512);

        for(let i=0;i<16000;i++){
            rc.fillStyle=[
                '#332d28','#49372b','#5c3c29',
                '#242422','#393632'
            ][Math.floor(Math.random()*5)];

            rc.globalAlpha=.12+Math.random()*.28;

            rc.fillRect(
                Math.random()*512,
                Math.random()*512,
                1+Math.random()*8,
                1+Math.random()*5
            );
        }

        rc.globalAlpha=1;

        const rustMap=new THREE.CanvasTexture(rustCanvas);
        rustMap.colorSpace=THREE.SRGBColorSpace;

        const rustyIron=new THREE.MeshStandardMaterial({
            map:rustMap,
            roughness:.96,
            metalness:.48
        });

        function detail(geometry,material,x,y,z){
            const mesh=new THREE.Mesh(geometry,material);
            mesh.position.set(x,y,z);
            mesh.receiveShadow=true;
            mesh.castShadow=false;
            stove.add(mesh);
            return mesh;
        }

        // Disconnected chimney pipe.
        const radius=.085;
        const available=Math.max(.16,1.05-bounds.max.y);
        const pipeHeight=Math.min(.30,available*.65);

        const pipe=detail(
            new THREE.CylinderGeometry(
                radius,radius,pipeHeight,32,1,true
            ),
            rustyIron,
            center.x,
            bounds.max.y+pipeHeight/2,
            center.z
        );

        rustyIron.side=THREE.DoubleSide;

        pipe.rotation.z=.13;

        const rim=detail(
            new THREE.TorusGeometry(radius,.009,8,32),
            rustyIron,
            center.x-pipeHeight*.065,
            bounds.max.y+pipeHeight,
            center.z
        );

        rim.rotation.x=Math.PI/2;

        // Detached pipe segment lying beside the furnace.
        const fallen=detail(
            new THREE.CylinderGeometry(
                radius,radius,.29,32,1,true
            ),
            rustyIron,
            size.x*.60,.09,center.z
        );

        fallen.rotation.z=Math.PI/2-.12;

        // Open the damaged door.
        const door=stove.getObjectByName('door');

        let front=1;

        if(door){
            door.updateWorldMatrix(true,true);

            const dc=new THREE.Box3()
                .setFromObject(door)
                .getCenter(new THREE.Vector3());

            stove.worldToLocal(dc);

            front=dc.z<center.z?-1:1;

            door.rotation.y-=1.05;
            door.rotation.z+=.035;
        }

        // Cold ash spilled beneath the open door.
        const ashCanvas=document.createElement('canvas');
        ashCanvas.width=ashCanvas.height=256;

        const ac=ashCanvas.getContext('2d');

        const gradient=ac.createRadialGradient(
            128,128,5,128,128,125
        );

        gradient.addColorStop(0,'rgba(90,86,80,.95)');
        gradient.addColorStop(.5,'rgba(80,77,73,.65)');
        gradient.addColorStop(1,'rgba(50,48,45,0)');

        ac.fillStyle=gradient;
        ac.fillRect(0,0,256,256);

        for(let i=0;i<1400;i++){
            const angle=Math.random()*Math.PI*2;
            const r=Math.random()*100;

            ac.fillStyle=i%2
                ?'rgba(145,140,132,.22)'
                :'rgba(25,24,22,.25)';

            ac.fillRect(
                128+Math.cos(angle)*r,
                128+Math.sin(angle)*r,
                2+Math.random()*4,2
            );
        }

        const ashMap=new THREE.CanvasTexture(ashCanvas);

        const ashMaterial=new THREE.MeshStandardMaterial({
            map:ashMap,
            transparent:true,
            depthWrite:false,
            roughness:1
        });

        const ash=detail(
            new THREE.PlaneGeometry(.48,.40),
            ashMaterial,
            center.x,.009,
            center.z+front*(size.z*.48+.10)
        );

        ash.rotation.x=-Math.PI/2;
        ash.castShadow=false;

        // Cold ashes inside the furnace chamber.
        if(fire){

            stove.updateWorldMatrix(true,true);

            const fireBounds=new THREE.Box3()
                .setFromObject(fire)
                .applyMatrix4(
                    stove.matrixWorld.clone().invert()
                );

            if(!fireBounds.isEmpty()){

                const fc=fireBounds.getCenter(
                    new THREE.Vector3()
                );

                const fs=fireBounds.getSize(
                    new THREE.Vector3()
                );

                const insideAsh=detail(
                    new THREE.PlaneGeometry(
                        fs.x*.85,fs.z*.85
                    ),
                    ashMaterial,
                    fc.x,
                    fireBounds.min.y+.012,
                    fc.z
                );

                insideAsh.rotation.x=-Math.PI/2;

                const charcoal=new THREE.MeshStandardMaterial({
                    color:0x393735,
                    roughness:1,
                    flatShading:true
                });

                const fragmentGeo=
                    new THREE.IcosahedronGeometry(.022,0);

                for(let i=0;i<9;i++){

                    const fragment=detail(
                        fragmentGeo,charcoal,
                        fc.x+(Math.random()-.5)*fs.x*.6,
                        fireBounds.min.y+.025,
                        fc.z+(Math.random()-.5)*fs.z*.6
                    );

                    fragment.scale.set(1,.35,1.3);
                    fragment.rotation.y=Math.random()*6.28;
                }
            }
        }



        // Irregular charred paper fragments.
        const burntPaper=new THREE.MeshStandardMaterial({
            color:0x413a30,
            roughness:1,
            side:THREE.DoubleSide
        });

        for(let i=0;i<12;i++){
            const shape=new THREE.Shape();
            const r=.015+Math.random()*.025;

            for(let j=0;j<7;j++){
                const a=j/7*Math.PI*2;
                const R=r*(.65+Math.random()*.5);

                const x=Math.cos(a)*R;
                const y=Math.sin(a)*R;

                if(j===0)shape.moveTo(x,y);
                else shape.lineTo(x,y);
            }

            shape.closePath();

            const scrap=detail(
                new THREE.ShapeGeometry(shape),
                burntPaper,
                center.x+(Math.random()-.5)*.28,
                .014+Math.random()*.008,
                center.z+front*(size.z*.5+
                    Math.random()*.18)
            );

            scrap.rotation.x=-Math.PI/2;
            scrap.rotation.z=Math.random()*6.28;
            scrap.castShadow=false;
        }


        // Restore readable cast-iron surface details.
        stove.traverse(node=>{
            if(!node.isMesh)return;

            const materials=Array.isArray(node.material)
                ?node.material:[node.material];

            for(const mat of materials){

                if(!mat.color)continue;

                if(/glass/i.test(node.name+' '+mat.name))
                    continue;

                if(/iron|metal|stove|door/i.test(
                    node.name+' '+mat.name
                )){
                    mat.color.setHex(0x96918a);
                    mat.metalness=.35;
                    mat.roughness=.82;
                    mat.needsUpdate=true;
                }
            }
        });

        // Preserve the original texture details.
        rustyIron.color.setHex(0xb5a99a);
        rustyIron.metalness=.25;
        rustyIron.roughness=.88;

        // Soft reflected warm light on the furnace.
        const stoveFill=new THREE.PointLight(
            0xffdfbb,2.8,2.8,2
        );

        stoveFill.position.set(-.35,1.15,5.25);
        root.add(stoveFill);

        // Subtle cool edge lighting.
        const stoveRim=new THREE.PointLight(
            0xa5b8d0,.85,1.8,2
        );

        stoveRim.position.set(-1.75,1.25,6.25);
        root.add(stoveRim);

        console.log('Broken furnace completed:',stove);


    }

    loadBrokenFurnace().catch(error=>{
        console.error('FURNACE ERROR:',error);
    });

    populate().catch(error=>{

        console.error('Attic asset loading failed:',error);
    });
}
