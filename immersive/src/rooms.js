// TFG celebration preview and cake fix v1
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { LAYOUT } from './layout-config.js';

export function buildCabinRooms(scene,renderer,camera,getControls) {
    const K=LAYOUT.kitchen,B=LAYOUT.washroom,colliders=[],groups=new Map();
    const material=(color,roughness=.8,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
    const maps=import.meta.glob('./material-textures/*.{jpg,png}',{eager:true,query:'?url',import:'default'});
    const loader=new THREE.TextureLoader();
    const wood=material(0x9d714a,.77),trim=material(0x4d3525,.74),oak=material(0xc49c68,.72);
    for(const [kind,prop] of [['albedo','map'],['normal','normalMap'],['roughness','roughnessMap']]){
        const url=Object.entries(maps).find(([p])=>p.includes('timber-'+kind+'.'))?.[1];
        if(url){
            const t=loader.load(url);t.wrapS=t.wrapT=THREE.RepeatWrapping;
            t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
            if(kind==='albedo')t.colorSpace=THREE.SRGBColorSpace;
            for(const m of [wood,trim,oak])m[prop]=t;
        }
    }
    const sage=material(0x78826b),ivory=material(0xe4d9bd,.4),ceramic=material(0xf1e9d8,.24);
    const brass=material(0xb89556,.33,.72),copper=material(0xb86b3e,.38,.62);
    const iron=material(0x353432,.47,.55),steel=material(0x9ea7a5,.31,.71),slate=material(0x555b59,.86);
    const grout=material(0x343a39),stone=material(0x949389,.84),tea=material(0x754528),cloth=material(0x6d3530,1);
    const glass=new THREE.MeshStandardMaterial({color:0xbfd9d8,transparent:true,opacity:.19,roughness:.20,metalness:.08,depthWrite:false,side:THREE.DoubleSide});
    const bulb=new THREE.MeshStandardMaterial({color:0xffe4b0,emissive:0xffbe70,emissiveIntensity:1.6,roughness:.65});
    const bathRoot=new THREE.Group();bathRoot.name='Upstairs washroom';bathRoot.position.y=B.base;scene.add(bathRoot);
    let bathMode=false;
    function group(name,cfg){
        const g=new THREE.Group();g.name=name;g.position.set(cfg.x,cfg.y||0,cfg.z);
        g.rotation.y=cfg.yaw||0;(bathMode?bathRoot:scene).add(g);groups.set(name,g);return g;
    }
    function mesh(g,geo,mat,x,y,z,shadow=true){
        const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;g.add(o);return o;
    }
    const boxGeo=new Map();
    function box(g,w,h,d,x,y,z,mat,r=.012){
        const key=[w,h,d,r].join(':');if(!boxGeo.has(key))boxGeo.set(key,new RoundedBoxGeometry(w,h,d,1,Math.min(r,w*.20,h*.20,d*.20)));
        return mesh(g,boxGeo.get(key),mat,x,y,z);
    }
    function cyl(g,r1,r2,h,x,y,z,mat,n=24){return mesh(g,new THREE.CylinderGeometry(r1,r2,h,n),mat,x,y,z);}
    function ball(g,r,x,y,z,mat){return mesh(g,new THREE.SphereGeometry(r,16,12),mat,x,y,z);}
    function tube(g,points,r,mat){
        const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
        return mesh(g,new THREE.TubeGeometry(curve,20,r,8,false),mat,0,0,0);
    }
    function solid(g){
        g.updateWorldMatrix(true,true);
        const b=new THREE.Box3().setFromObject(g);colliders.push(b);return b;
    }
    function hitBox(g,w,h,d,x,y,z){
        g.updateWorldMatrix(true,false);
        const b=new THREE.Box3(new THREE.Vector3(x-w/2,y-h/2,z-d/2),new THREE.Vector3(x+w/2,y+h/2,z+d/2));
        b.applyMatrix4(g.matrixWorld);colliders.push(b);return b;
    }
    function light(g,color,intensity,range,x,y,z){
        const l=new THREE.PointLight(color,intensity,range,2);l.position.set(x,y,z);g.add(l);return l;
    }
    // Slate tiles are instanced, with thin recessed grout joints.
    function tiles(name,cfg,colors,unit){
        const g=group(name,cfg);box(g,cfg.width,.022,cfg.depth,0,.011,0,grout,0);
        const nx=Math.ceil(cfg.width/unit),nz=Math.ceil(cfg.depth/unit),w=cfg.width/nx,d=cfg.depth/nz;
        const m=new THREE.InstancedMesh(new THREE.BoxGeometry(w-.007,.014,d-.007),stone.clone(),nx*nz);
        m.material.color.set(0xffffff);const v=new THREE.Object3D();let i=0;
        for(let x=0;x<nx;x++)for(let z=0;z<nz;z++){
            v.position.set(-cfg.width/2+(x+.5)*w,.027,-cfg.depth/2+(z+.5)*d);v.updateMatrix();
            m.setMatrixAt(i,v.matrix);m.setColorAt(i,new THREE.Color(colors[(x*13+z*7)%colors.length]));i++;
        }
        m.receiveShadow=true;g.add(m);return g;
    }
    tiles('Kitchen slate floor',K.floor,[0x514b43,0x626057,0x6d6255,0x56554e],.39);
    bathMode=true;tiles('Washroom stone floor',B.floor,[0xaaa89a,0x999d95,0xb9b2a4,0xa8a99f],.29);bathMode=false;
    function rug(){
        const g=group('Kitchen woven runner',K.runner);
        const c=document.createElement('canvas');c.width=128;c.height=512;const ctx=c.getContext('2d');
        ctx.fillStyle='#663e31';ctx.fillRect(0,0,128,512);ctx.strokeStyle='#d6b287';ctx.lineWidth=3;ctx.strokeRect(8,8,112,496);ctx.strokeRect(15,15,98,482);
        for(let y=35;y<495;y+=40){ctx.beginPath();ctx.moveTo(64,y-14);ctx.lineTo(90,y);ctx.lineTo(64,y+14);ctx.lineTo(38,y);ctx.closePath();ctx.stroke();}
        const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
        const m=mesh(g,new THREE.PlaneGeometry(K.runner.width,K.runner.depth),new THREE.MeshStandardMaterial({map:t,roughness:1}),0,.037,0,false);m.rotation.x=-Math.PI/2;
    }rug();
    function pull(g,x,y,z){
        box(g,.115,.027,.035,x,y,z,brass);
    }
    function base(name,cfg,hasSink=false){
        const g=group(name,cfg),w=cfg.width,d=cfg.depth,h=cfg.height;
        box(g,w-.04,.08,d-.07,0,.075,0,trim);
        // Hollow cabinet construction
        const bh=hasSink?.64:.76;
        const by=hasSink?.40:.46;
        const t=.035;

        for(const side of [-1,1]){
            box(g,t,bh,d,side*(w/2-t/2),by,0,sage);
        }

        box(g,w-2*t,bh,t,0,by,-d/2+t/2,sage);
        box(g,w-2*t,t,d,0,by-bh/2+t/2,0,wood);

        if(!hasSink){
            box(g,w-2*t,t,d-.04,0,.43,-.01,oak);
        }

        const n=w>1?2:1;

        for(let i=0;i<n;i++){
            const x=(i-(n-1)/2)*w/n;
            const ww=w/n-.035;
            const side=i===0?-1:1;
            const hingeX=x+side*ww/2;
            const hinge=new THREE.Group();

            hinge.position.set(hingeX,0,d/2+.012);
            g.add(hinge);

            const localX=x-hingeX;

            box(hinge,ww,hasSink?.56:.66,.036,
                localX,hasSink?.41:.46,0,wood);

            box(hinge,ww-.095,hasSink?.45:.55,.021,
                localX,hasSink?.41:.46,.021,oak);

            pull(hinge,localX,hasSink?.60:.70,.041);

            hinge.userData.storageDoor={
                label:name,
                target:0,
                angle:side*Math.PI*.48,
                width:ww
            };
        }
        if(hasSink)box(g,.69,.15,.04,0,.79,d/2+.015,ceramic);
        if(!hasSink)box(g,w+.025,.06,d+.035,0,h-.03,0,oak);
        else {
            // Counter has a real opening, with an inset apron-front ceramic basin.
            const bw=.69,bd=.48;
            for(const sign of [-1,1])box(g,(w-bw)/2,.06,d+.035,sign*(bw/2+(w-bw)/4),h-.03,0,oak);
            for(const sign of [-1,1])box(g,bw,.06,(d-bd)/2,0,h-.03,sign*(bd/2+(d-bd)/4),oak);
            box(g,bw,.045,bd,0,h-.18,0,ceramic);
            for(const x of [-1,1])box(g,.055,.17,bd,x*(bw/2-.024),h-.095,0,ceramic);
            for(const z of [-1,1])box(g,bw,.17,.055,0,h-.095,z*(bd/2-.024),ceramic);
            cyl(g,.039,.039,.012,0,h-.152,0,steel);
            tube(g,[[0,h,-.277],[0,h+.22,-.277],[0,h+.29,-.15],[0,h+.22,-.03]],.018,brass);
            cyl(g,.029,.029,.09,.15,h+.04,-.265,brass);
            box(g,.09,.02,.025,.15,h+.09,-.265,brass);
        }
        solid(g);return g;
    }
    base('Farmhouse sink cabinet',K.sink,true);{
        const cfg=K.prep;
        const g=group('Preparation drawers',cfg);
        const w=cfg.width,d=cfg.depth,h=cfg.height;

        // Cabinet frame.
        box(g,w-.04,.08,d-.07,0,.075,0,trim);

        for(const side of [-1,1]){
            box(g,.035,.76,d,
                side*(w/2-.0175),.46,0,sage);
        }

        box(g,w-.07,.76,.035,0,.46,-d/2+.0175,sage);
        box(g,w+.025,.06,d+.035,0,h-.03,0,oak);

        // Three independently sliding drawers.
        for(let i=0;i<3;i++){

            const y=.24+i*.245;
            const drawer=new THREE.Group();

            drawer.position.set(0,y,0);
            g.add(drawer);

            const dw=w-.075;
            const dd=d-.09;

            box(drawer,w-.025,.225,.036,
                0,0,d/2+.012,wood);

            box(drawer,w-.11,.155,.021,
                0,0,d/2+.033,oak);

            pull(drawer,0,0,d/2+.053);

            // Hollow drawer tray.
            box(drawer,dw,.025,dd,0,-.09,-.015,oak);

            for(const side of [-1,1]){
                box(drawer,.025,.15,dd,
                    side*(dw/2-.0125),-.015,-.015,wood);
            }

            box(drawer,dw,.15,.025,
                0,-.015,-dd/2,wood);

            // Searchable everyday objects.
            if(i===2){
                for(let j=0;j<3;j++){
                    box(drawer,.025,.018,.22,
                        -.12+j*.10,-.06,0,steel);
                }
            }

            if(i===1){
                box(drawer,.23,.045,.24,
                    0,-.05,-.04,cloth);
            }

            if(i===0){
                box(drawer,.16,.08,.12,
                    -.08,-.035,-.10,ivory);
            }

            drawer.userData.storageDoor={
                label:['Bottom drawer','Middle drawer','Top drawer'][i],
                target:0,
                angle:.34,
                type:'slide',
                width:dw
            };
        }

        solid(g);
    }base('Kitchen cupboard',K.cupboard);
    const refrigerator=group('Vintage refrigerator',K.fridge);

    // Hollow refrigerator body
    box(refrigerator,.69,1.64,.07,0,.86,-.30,ivory);
    for(const x of [-.31,.31])
        box(refrigerator,.07,1.64,.68,x,.86,0,ivory);

    for(const y of [.075,1.19,1.64])
        box(refrigerator,.62,.07,.68,0,y,0,ivory);

    box(refrigerator,.65,.47,.07,0,1.45,.36,ivory,.055);
    box(refrigerator,.035,.17,.045,-.24,1.36,.42,brass);

    // Hinged lower door
    const fridgeDoor=new THREE.Group();
    fridgeDoor.name='Christmas fridge door';
    fridgeDoor.position.set(.325,0,.36);
    refrigerator.add(fridgeDoor);

    box(fridgeDoor,.65,1.07,.07,-.325,.64,0,ivory,.055);
    box(fridgeDoor,.035,.17,.045,-.565,.99,.06,brass);

    box(refrigerator,.59,.025,.56,0,.78,0,ceramic);
    box(refrigerator,.59,.025,.56,0,.40,0,ceramic);

    // Photogrammetry Christmas cake
    const cake=new THREE.Group();
    cake.name='Christmas cake';
    cake.visible=false;
    cake.userData.npcOnly='isha';
    cake.position.set(0,.81,0);
    refrigerator.add(cake);

    const gold=material(0xd5ad57,.4,.5);


    // A loading error must not block the dialogue, fridge or cafe transition.
    const spareCake = new THREE.Group();
    spareCake.name='Chocolate and strawberry cake (backup)';
    const sponge=material(0x50271e,.86);
    const icing=material(0x34140f,.34);
    const cream=material(0xffefdc,.64);
    const berry=material(0xb7212b,.4);
    const leaf=material(0x446728,.7);
    const plate=material(0xf3e6ca,.28);
    cyl(spareCake,.232,.214,.011,0,.006,0,plate,48);
    cyl(spareCake,.22,.22,.004,0,.014,0,gold,48);
    cyl(spareCake,.198,.198,.112,0,.073,0,sponge,48);
    cyl(spareCake,.2,.2,.012,0,.073,0,cream,48);
    cyl(spareCake,.199,.201,.016,0,.13,0,icing,48);
    for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        const x=.156*Math.cos(a),z=.156*Math.sin(a);
        const swirl=ball(spareCake,.025,x,.148,z,cream);
        swirl.scale.y=.79;
        if(i%2===0){
            const fruit=ball(spareCake,.019,x,.174,z,berry);
            fruit.scale.y=1.32;
            fruit.rotation.z=.27;
            ball(spareCake,.01,x-.005,.196,z,leaf).scale.set(1.35,.4,.78);
        }
    }
    cake.add(spareCake);
    cake.userData.source='backup';
    const foodRoot=(import.meta.env.DEV && new URL(import.meta.url).pathname.startsWith('/immersive/src/'))
        ? '/immersive/public/assets/food/'
        : import.meta.env.BASE_URL+'assets/food/';

    const cakeLoader=new GLTFLoader();

    cakeLoader.load(
        foodRoot+'strawberry_chocolate_cake/cake.gltf',
        gltf=>{
            const model=gltf.scene;

            model.updateMatrixWorld(true);

            const bounds=new THREE.Box3().setFromObject(model);
            const size=bounds.getSize(new THREE.Vector3());

            if(!(size.y>0 && Math.max(size.x,size.z)>0) ||
               !Number.isFinite(size.x+size.y+size.z)){
                console.warn('Invalid cake dimensions. Keeping the backup cake.');
                return;
            }
            const scale=Math.min(
                .46/Math.max(size.x,size.z),
                .30/size.y
            );

            model.scale.multiplyScalar(scale);
            model.updateMatrixWorld(true);

            const fitted=new THREE.Box3().setFromObject(model);
            const center=fitted.getCenter(new THREE.Vector3());

            model.position.x-=center.x;
            model.position.z-=center.z;
            model.position.y-=fitted.min.y;

            model.traverse(obj=>{
                if(obj.isMesh){
                    obj.castShadow=true;
                    obj.receiveShadow=true;
                }
            });

            cake.remove(spareCake);
            const usedMaterials=new Set();
            spareCake.traverse(part=>{
                if(!part.isMesh)return;
                part.geometry.dispose();
                if(part.material!==gold)usedMaterials.add(part.material);
            });
            for(const m of usedMaterials)m.dispose();
            cake.add(model);
            cake.userData.source='original';
            console.log('Realistic Christmas cake loaded');
        },
        undefined,
        error=>console.warn('Cake model unavailable. Using the backup cake.',error)
    );

    // Cached realistic refrigerator assets
    const foodCache=new Map();
    const fridgeFood=[];

    function loadFood(asset){
        if(!foodCache.has(asset)){
            foodCache.set(asset,cakeLoader.loadAsync(
                foodRoot+asset+'/model.gltf'
            ));
        }
        return foodCache.get(asset);
    }

    function addFood(asset,parent,x,y,z,width,height,yaw=0){
        const holder=new THREE.Group();
        holder.position.set(x,y,z);
        holder.rotation.y=yaw;
        holder.visible=false;
        fridgeFood.push(holder);
        parent.add(holder);

        loadFood(asset).then(gltf=>{
            const model=gltf.scene.clone(true);
            model.updateMatrixWorld(true);

            const bounds=new THREE.Box3().setFromObject(model);
            const size=bounds.getSize(new THREE.Vector3());

            model.scale.multiplyScalar(Math.min(
                width/Math.max(size.x,size.z),
                height/size.y
            ));

            model.updateMatrixWorld(true);

            const fitted=new THREE.Box3().setFromObject(model);
            const center=fitted.getCenter(new THREE.Vector3());

            model.position.x-=center.x;
            model.position.z-=center.z;
            model.position.y-=fitted.min.y;

            model.traverse(obj=>{
                if(obj.isMesh){
                    obj.castShadow=false;
                    obj.receiveShadow=true;
                }
            });

            holder.add(model);
        }).catch(error=>{
            console.warn('Food unavailable:',asset,error);
        });
    }

    // Naturally arranged refrigerated groceries
    addFood('CheeseBox_01',refrigerator,
        -.17,.413,.09,.15,.10,.12);

    addFood('long_life_food',refrigerator,
        -.09,.413,-.15,.36,.27,.02);

    addFood('plastic_container',refrigerator,
        .16,.413,.09,.18,.13,-.08);

    // Vegetable crisper
    const drawer=new THREE.MeshStandardMaterial({
        color:0xc3d2d7,
        transparent:true,
        opacity:.38,
        roughness:.25,
        depthWrite:false
    });

    box(refrigerator,.55,.035,.48,0,.13,0,ceramic);
    box(refrigerator,.55,.12,.025,0,.19,.24,drawer);

    addFood('food_avocado_01',refrigerator,
        -.15,.148,.07,.12,.10,.8);

    addFood('food_avocado_01',refrigerator,
        -.10,.148,-.06,.11,.10,2.1);

    addFood('food_ginger_01',refrigerator,
        .15,.148,-.08,.13,.09,.5);

    addFood('food_lime_01',refrigerator,
        .07,.148,.12,.065,.07,1.2);

    addFood('food_lime_01',refrigerator,
        .16,.148,.10,.065,.07,2.2);

    // Door shelves with retaining rails
    for(const y of [.27,.65]){
        box(fridgeDoor,.56,.025,.13,-.325,y,-.09,ceramic);
        box(fridgeDoor,.56,.07,.018,-.325,y+.045,-.155,ceramic);
    }

    addFood('CheeseBox_01',fridgeDoor,
        -.22,.283,-.09,.14,.10,.02);

    addFood('CheeseBox_01',fridgeDoor,
        -.40,.283,-.09,.14,.10,-.02);

    solid(refrigerator);

    // Interactive refrigerator
    let fridgeOpen=false;
    let fridgeReserved=false;

    const fridgeLight=new THREE.PointLight(0xe5efff,0,1.8);
    fridgeLight.position.set(0,1.08,.12);
    refrigerator.add(fridgeLight);

    const fridgePrompt=document.createElement('div');
    fridgePrompt.style.cssText=
        'position:fixed;top:57%;left:50%;'+
        'transform:translateX(-50%);color:white;'+
        'background:rgba(0,0,0,.7);padding:6px 10px;'+
        'font:12px Arial;z-index:30;pointer-events:none';

    fridgePrompt.hidden=true;
    document.body.appendChild(fridgePrompt);

    function lookingAtFridge(){
        if(!getControls()?.isLocked)return false;

        const target=refrigerator.getWorldPosition(
            new THREE.Vector3()
        );
        target.y=.95;

        const direction=target.sub(camera.position);
        if(direction.length()>2.5)return false;

        const forward=camera.getWorldDirection(
            new THREE.Vector3()
        );

        return forward.dot(direction.normalize())>.72;
    }

    window.addEventListener('keydown',e=>{
        if(e.code!=='KeyE'||e.repeat)return;
        if(fridgeReserved || !lookingAtFridge())return;

        fridgeOpen=!fridgeOpen;
        e.preventDefault();
        e.stopImmediatePropagation();
        console.log('Fridge open:',fridgeOpen);
    },true);

    refrigerator.userData.celebration={
        reserve(value){
            fridgeReserved=value;
        },
        open(value){
            fridgeOpen=value;
        },
        get ready(){
            return cake.children.length>0;
        },
        takeCake(holder){
            holder.add(cake);
            cake.position.set(0,1.08,.44);
            cake.rotation.set(0,0,0);
            cake.visible=true;
        },
        serveCake(){
            scene.add(cake);
            cake.position.set(-3.45,.78,1.65);
            cake.rotation.set(0,0,0);
            cake.visible=true;
        }
    };

    function animateFridge(dt){
        const target=fridgeOpen?1.65:0;

        fridgeDoor.rotation.y=THREE.MathUtils.lerp(
            fridgeDoor.rotation.y,target,1-Math.exp(-5.7*(dt??1/60))
        );

        const visible=fridgeDoor.rotation.y>.12;
        if(cake.parent===refrigerator)cake.visible=visible;
        for(const food of fridgeFood)food.visible=visible;
        fridgeLight.intensity=visible?
            fridgeDoor.rotation.y*.22:0;

        fridgePrompt.hidden=fridgeReserved || !lookingAtFridge();
        fridgePrompt.textContent=fridgeOpen?
            '[E] Close refrigerator':'[E] Open refrigerator';


    }




    // Development preview
    if(import.meta.env.DEV &&
       new URLSearchParams(location.search).has('cakeTest')){

    }

    // Detailed, compact cast-iron range; the existing kitchen layout is unchanged.
    const castIron=material(0x353332,.63,.30);
    const castEdge=material(0x595650,.48,.38);
    const blackEnamel=material(0x201e1c,.44,.23);
    const warmCopper=material(0xa9663f,.41,.44);
    const copperEdge=material(0xbc8255,.32,.48);
    const brushedSteel=material(0xb2b4b1,.37,.48);
    const handleWood=material(0x67432b,.66,.05);
    const darkInside=material(0x141312,.86,0);
    // Fine brushed finish on the cookware; a shared, tiny local texture.
    const finish=document.createElement('canvas');finish.width=256;finish.height=64;
    const fc=finish.getContext('2d');let finishSeed=7631;
    const randomFinish=()=>((finishSeed=finishSeed*16807%2147483647)/2147483647);
    fc.fillStyle='#d7d2cb';fc.fillRect(0,0,256,64);
    for(let y=0;y<64;y++){
        const v=185+Math.floor(randomFinish()*58);
        fc.fillStyle='rgb('+v+','+v+','+v+')';fc.fillRect(0,y,256,1);
        for(let k=0;k<3;k++){fc.fillStyle='rgba(64,56,49,.10)';fc.fillRect(randomFinish()*256,y,15+randomFinish()*90,1);}
    }
    const finishTex=new THREE.CanvasTexture(finish);finishTex.colorSpace=THREE.SRGBColorSpace;
    finishTex.wrapS=finishTex.wrapT=THREE.RepeatWrapping;
    for(const m of [warmCopper,copperEdge,brushedSteel]){m.map=finishTex;m.bumpMap=finishTex;m.bumpScale=.0008;m.needsUpdate=true;}
    const tor=(g,r,t,x,y,z,m)=>{
        const o=mesh(g,new THREE.TorusGeometry(r,t,8,48),m,x,y,z);o.rotation.x=-Math.PI/2;return o;
    };
    const lathe=(g,profile,m,x=0,y=0,z=0)=>mesh(g,new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),48),m,x,y,z);
    function rivet(g,x,y,z,mat=copperEdge){
        const q=ball(g,.008,x,y,z,mat);q.scale.z=.53;return q;
    }
    const stove=group('Detailed cast iron cookstove',K.stove);
    // Four shaped feet, a raised base, rounded casting and overhanging cooktop.
    for(const x of [-.235,.235])for(const z of [-.235,.235]){
        box(stove,.083,.09,.085,x,.048,z,castIron,.027);
        const foot=box(stove,.11,.045,.11,x,.023,z,castEdge,.015);
    }
    box(stove,.56,.07,.60,0,.125,0,castEdge,.018);
    box(stove,.57,.68,.60,0,.49,0,castIron,.034);
    box(stove,.6,.055,.635,0,.80,0,castEdge,.012);
    box(stove,.63,.063,.67,0,.8685,0,blackEnamel,.017);
    // Real raised rings and lids rather than simple silver circles.
    for(const x of [-.145,.145])for(const z of [-.155,.155]){
        cyl(stove,.102,.107,.012,x,.905,z,castEdge,40);
        tor(stove,.089,.005,x,.914,z,castIron);
        tor(stove,.065,.003,x,.915,z,castEdge);
        cyl(stove,.063,.063,.009,x,.912,z,castIron,40);
        box(stove,.018,.004,.009,x,.918,z,blackEnamel,.002);
    }
    // Two recessed front doors: firebox with dark mica glass and an ash drawer.
    box(stove,.49,.40,.045,0,.53,.313,castEdge,.016);
    box(stove,.432,.345,.036,0,.53,.340,blackEnamel,.015);
    box(stove,.325,.227,.009,0,.53,.362,material(0x38251a,.58,.1),.009);
    // Restrained amber ember glow behind the inset grate.
    const emberMat=new THREE.MeshStandardMaterial({color:0x5e2b16,emissive:0xa74218,emissiveIntensity:.44,roughness:.94});
    for(let i=0;i<6;i++){
        const x=-.127+i*.050;
        const coal=ball(stove,.023,x,.445+(i%2)*.011,.37,emberMat);
        coal.scale.set(1.2,.65,.45);
        box(stove,.008,.19,.008,x,.53,.378,castEdge,.001);
    }
    for(const y of [.42,.64])box(stove,.34,.025,.025,0,y,.38,castIron,.003);
    for(const y of [.43,.63]){
        cyl(stove,.017,.017,.072,-.228,y,.355,castEdge,12);
        box(stove,.057,.032,.026,-.211,y,.35,castEdge,.005);
    }
    tube(stove,[[.17,.59,.368],[.19,.59,.407],[.19,.49,.407],[.17,.49,.368]],.013,brushedSteel);
    box(stove,.45,.16,.035,0,.24,.329,castEdge,.014);
    box(stove,.41,.115,.019,0,.24,.351,blackEnamel,.01);
    for(let i=0;i<6;i++)box(stove,.042,.014,.008,-.15+i*.06,.23,.365,darkInside,.002);
    cyl(stove,.028,.028,.025,0,.28,.369,castEdge,20).rotation.x=Math.PI/2;
    for(const x of [-.273,.273])for(const y of [.18,.76])rivet(stove,x,y,.307,castEdge);
    solid(stove);

    // Rectangular tapered sheet-metal extraction canopy, matching its wall run.
    const hood=group('Detailed copper chimney hood',K.hood);
    function taperedHood(w0,d0,w1,d1,h){
        const pos=[-w0/2,-h/2,-d0/2,w0/2,-h/2,-d0/2,w0/2,-h/2,d0/2,-w0/2,-h/2,d0/2,
            -w1/2,h/2,-d1/2,w1/2,h/2,-d1/2,w1/2,h/2,d1/2,-w1/2,h/2,d1/2];
        const geometry=new THREE.BufferGeometry();
        geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
        geometry.setIndex([0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0]);
        const flat=geometry.toNonIndexed();flat.computeVertexNormals();
        const v=flat.attributes.position,uv=[];
        for(let i=0;i<v.count;i++)uv.push(v.getX(i)+v.getZ(i)+.5,(v.getY(i)+h/2)/h);
        flat.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.dispose();return flat;
    }
    const canopy=mesh(hood,taperedHood(.69,.53,.28,.25,.33),warmCopper,0,0,0);
    // The thin rolled lower edge frames a dark underside with actual baffle slats.
    box(hood,.705,.038,.55,0,-.166,0,copperEdge,.012);
    box(hood,.625,.023,.47,0,-.19,0,darkInside,.007);
    for(let i=0;i<9;i++)box(hood,.56,.019,.018,0,-.205,-.18+i*.045,castEdge,.004);
    box(hood,.30,.065,.27,0,.183,0,copperEdge,.012);
    box(hood,.275,.74,.245,0,.58,0,warmCopper,.014);
    // Route the duct back into the cabin wall instead of an exposed floating end.
    box(hood,.285,.155,.38,0,.95,-.12,warmCopper,.025);
    box(hood,.322,.18,.022,0,.95,-.32,copperEdge,.011);
    for(const x of [-.13,.13])for(const y of [.275,.76])rivet(hood,x,y,.128);
    for(let i=0;i<6;i++)rivet(hood,-.29+i*.116,-.154,.276);
    box(hood,.10,.012,.055,0,-.212,-.18,material(0xf5d6a3,.7),.005);
    light(hood,0xffc786,.75,1.7,0,-.23,.02);
    solid(hood);
    const shelf=group('Open spice shelf',K.shelf);
    for(const y of [0,.36])box(shelf,.63,.045,.27,0,y,0,oak);
    for(const x of [-.29,.29])box(shelf,.045,.4,.27,x,.18,0,trim);
    solid(shelf);light(shelf,0xffe0b7,1.5,2,0,-.10,.12);
    const spices=group('Spice and tea jars',K.spices);
    for(let i=0;i<4;i++){
        const x=-.225+i*.15,colors=[0x9b5431,0xc2a35b,0x6c4b36,0x65806d];
        cyl(spices,.049,.05,.16,x,.085,0,material(colors[i]));
        cyl(spices,.054,.054,.027,x,.176,0,trim);
        box(spices,.074,.052,.013,x,.085,.049,ivory,.002);
    }
    const rack=group('Copper and steel hanging cookware',K.potRack);
    cyl(rack,.014,.014,.68,0,0,0,brass,24).rotation.z=Math.PI/2;
    for(const x of [-.32,.32]){
        box(rack,.048,.10,.022,x,0,-.055,castEdge,.005);
        box(rack,.032,.03,.09,x,0,-.023,brass,.005);
    }
    for(let i=0;i<3;i++){
        const x=-.22+i*.22,mat=i===1?brushedSteel:warmCopper;
        tube(rack,[[x,.012,0],[x,-.037,.024],[x,-.075,.044]],.007,castEdge);
        const pan=new THREE.Group();rack.add(pan);pan.position.set(x,-.244,.055);pan.rotation.x=Math.PI/2;
        // Hollow pan body, shaped sidewall, rolled rim and base ring.
        const r=i===1?.102:.092;
        lathe(pan,[[0,0],[r*.64,0],[r*.76,.009],[r*.95,.036],[r,.055],
            [r-.006,.060],[r-.011,.049],[r*.82,.020],[r*.65,.012],[0,.012]],mat);
        tor(pan,r-.004,.004,0,.057,0,mat);
        tor(pan,r*.66,.004,0,.005,0,castEdge);
        // Handle lies in the upright plane and hooks directly on the rack.
        const handle=box(pan,.034,.023,.108,0,.025,-r-.046,handleWood,.012);
        const tang=box(pan,.020,.014,.058,0,.028,-r-.012,castEdge,.005);
        cyl(pan,.016,.016,.008,0,.039,-r-.08,brushedSteel,12);
        const ring=mesh(pan,new THREE.TorusGeometry(.015,.004,8,16),brushedSteel,0,.031,-r-.10);
        ring.rotation.x=Math.PI/2;
    }
    solid(rack);
    const bar=group('Breakfast bar',K.bar);
    box(bar,K.bar.width,.64,.42,0,.62,-.07,wood);
    for(const x of [-.79,.79])box(bar,.12,.96,.54,x,.52,0,trim);
    box(bar,1.84,.07,.66,0,1.015,0,oak,.025);
    box(bar,1.58,.07,.05,0,.22,.27,brass);solid(bar);
    function stool(cfg,i){
        const g=group('Bar stool '+i,cfg);
        cyl(g,.205,.205,.08,0,.70,0,wood);
        for(const x of [-.135,.135])for(const z of [-.135,.135]){
            box(g,.05,.64,.05,x,.34,z,trim);
            if(z<0)box(g,.32,.04,.045,0,.24,z,wood);
        }solid(g);
    }K.stools.forEach(stool);
    const table=group('Dining table',K.dining);
    box(table,1.24,.075,.82,0,.72,0,oak,.025);
    for(const x of [-.51,.51])for(const z of [-.31,.31])box(table,.08,.70,.08,x,.35,z,trim);
    solid(table);
    K.chairs.forEach((cfg,i)=>{
        const g=group('Dining chair '+(i+1),cfg);
        box(g,.41,.07,.42,0,.46,0,wood);box(g,.37,.065,.36,0,.52,0,cloth);
        // seats face local +Z; backs are on -Z.
        for(const x of [-.16,.16])for(const z of [-.16,.16])box(g,.045,z<0?.88:.43,.047,x,z<0?.45:.235,z,trim);
        box(g,.37,.11,.055,0,.85,-.16,wood);
        for(const x of [-.10,0,.10])box(g,.035,.30,.035,x,.66,-.16,wood);
        solid(g);
    });
    function pendant(cfg,i){
        const g=group('Kitchen pendant '+i,cfg);
        cyl(g,.013,.013,5.22,0,2.73,0,iron);
        cyl(g,.09,.27,.24,0,0,0,copper);
        ball(g,.105,0,-.10,0,bulb);light(g,0xffd4a0,13,5,0,-.20,0);
    }K.pendants.forEach(pendant);
    const teaSet=group('Kulhads and chai tray',K.teaSet);
    box(teaSet,.42,.025,.24,0,.013,0,trim);
    for(const x of [-.12,0,.12]){
        cyl(teaSet,.049,.036,.095,x,.07,0,material(0xb36b49));
        cyl(teaSet,.041,.041,.004,x,.116,0,tea);
    }
    const fruit=group('Fruit bowl',K.fruit);
    fruit.position.z=1.22;
    cyl(fruit,.155,.09,.075,0,.043,0,ceramic);
    for(let i=0;i<5;i++)ball(fruit,.043,Math.sin(i*2.4)*.085,.10,Math.cos(i*2.4)*.085,material(i%2?0xd19b42:0xa94635));
    const cutting=group('Cutting board with chef knife',K.board);
    const maple=material(0xb79262,.74);
    box(cutting,.34,.027,.246,0,.015,0,maple,.014);
    // An elongated wooden grain pattern, routed perimeter groove and grip hole detail.
    for(let i=0;i<6;i++)box(cutting,.29,.0009,.0015,0,.029,-.09+i*.035,oak,.0001);
    for(const z of [-.108,.108])box(cutting,.29,.0015,.003,0,.029,z,trim,.0004);
    for(const x of [-.147,.147])box(cutting,.003,.0015,.21,x,.029,0,trim,.0004);
    // Non-interactive kitchen prop with a shaped blade, bolster and riveted handle.
    const knife=new THREE.Group();knife.name='Chef knife resting flat on board';knife.position.set(0,.031,-.005);knife.rotation.y=-.18;cutting.add(knife);
    const bladeShape=new THREE.Shape();
    bladeShape.moveTo(-.025,-.020);
    bladeShape.lineTo(.065,-.018);bladeShape.quadraticCurveTo(.12,-.013,.151,0);
    bladeShape.quadraticCurveTo(.095,.024,.035,.029);bladeShape.lineTo(-.025,.029);bladeShape.closePath();
    const bladeGeo=new THREE.ExtrudeGeometry(bladeShape,{depth:.002,bevelEnabled:true,bevelSize:.001,bevelThickness:.001,bevelSegments:2,steps:1,curveSegments:18});
    const blade=mesh(knife,bladeGeo,brushedSteel,0,.006,0);blade.rotation.x=-Math.PI/2;
    box(knife,.020,.015,.033,-.030,.009,-.005,brushedSteel,.004);
    box(knife,.109,.019,.032,-.093,.010,-.005,handleWood,.009);
    for(const x of [-.126,-.095,-.064])cyl(knife,.0038,.0038,.002,x,.020,-.005,brushedSteel,12);
    // Cookware follows the stove coordinate system so each item sits on a burner.
    const kettle=group('Spouted copper kettle and steel kadhai',K.kettle);
    function taperTube(g,points,radii,mat){
        const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
        const n=24,sides=16,frames=curve.computeFrenetFrames(n,false),v=[],uv=[],idx=[];
        for(let i=0;i<=n;i++){
            const t=i/n,segment=t*(radii.length-1),j=Math.min(radii.length-2,Math.floor(segment));
            const r=THREE.MathUtils.lerp(radii[j],radii[j+1],segment-j),p=curve.getPointAt(t);
            for(let s=0;s<=sides;s++){
                const a=s/sides*Math.PI*2,q=p.clone().addScaledVector(frames.normals[i],r*Math.cos(a)).addScaledVector(frames.binormals[i],r*Math.sin(a));
                v.push(q.x,q.y,q.z);uv.push(s/sides,t);
                if(i<n&&s<sides){const a0=i*(sides+1)+s,b0=a0+sides+1;idx.push(a0,a0+1,b0,a0+1,b0+1,b0);}
            }
        }
        const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();return mesh(g,geo,mat,0,0,0);
    }
    const teaKettle=new THREE.Group();teaKettle.name='Copper tea kettle with lid and loop handle';kettle.add(teaKettle);
    teaKettle.position.set(-.145,0,-.155);teaKettle.rotation.y=Math.PI;
    lathe(teaKettle,[[0,0],[.079,0],[.093,.008],[.110,.034],[.115,.075],[.106,.117],[.091,.146],[.061,.163],[.055,.164],[.055,.159],[0,.159]],warmCopper);
    tor(teaKettle,.080,.004,0,.006,0,copperEdge);
    tor(teaKettle,.058,.005,0,.164,0,copperEdge);
    lathe(teaKettle,[[0,.166],[.058,.166],[.058,.172],[.046,.182],[.020,.187],[0,.188]],copperEdge);
    cyl(teaKettle,.014,.016,.020,0,.198,0,handleWood,20);
    // Curved tapered spout, with rolled lip and a visible dark opening.
    const spoutPts=[[.089,.071,0],[.137,.079,0],[.176,.133,0],[.196,.177,0]];
    taperTube(teaKettle,spoutPts,[.033,.026,.017,.013],warmCopper);
    const mouth=cyl(teaKettle,.013,.013,.005,.196,.177,0,darkInside,20);
    mouth.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(.020,.044,0).normalize());
    const lip=mesh(teaKettle,new THREE.TorusGeometry(.014,.003,8,28),copperEdge,.196,.177,0);
    lip.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(.020,.044,0).normalize());
    tube(teaKettle,[[-.079,.124,0],[-.116,.202,0],[-.071,.262,0],[.071,.262,0],[.116,.202,0],[.079,.124,0]],.009,castEdge);
    tube(teaKettle,[[-.055,.262,0],[0,.269,0],[.055,.262,0]],.016,handleWood);
    for(const x of [-.08,.08])ball(teaKettle,.013,x,.124,0,copperEdge);
    const kadhai=new THREE.Group();kadhai.name='Hollow stainless steel kadhai';kettle.add(kadhai);kadhai.position.set(.145,0,.155);
    lathe(kadhai,[[0,.006],[.061,.006],[.079,.020],[.101,.045],[.115,.087],[.119,.094],
        [.112,.094],[.105,.080],[.091,.047],[.073,.025],[.054,.014],[0,.014]],brushedSteel);
    tor(kadhai,.116,.004,0,.093,0,brushedSteel);
    for(const sign of [-1,1]){
        tube(kadhai,[[sign*.105,.076,-.029],[sign*.145,.083,-.026],[sign*.153,.095,0],[sign*.145,.083,.026],[sign*.105,.076,.029]],.008,castEdge);
        for(const z of [-.027,.027])ball(kadhai,.009,sign*.108,.076,z,brushedSteel);
    }

    // Two rooms share the existing upstairs footprint. The outer north/east
    // walls remain intact, while the central partition is continuous to the roof.
    bathMode=true;
    const b=B.bounds,d=B.door,bd=B.bedroomDoor;
    const room=new THREE.Group();room.name='Upstairs bedroom and bathroom dividing walls';bathRoot.add(room);
    const midX=(b.left+b.right)/2,midZ=(b.north+b.south)/2,h=b.height;
    function wall(w,hh,dd,x,y,z){
        if(w<=0||hh<=0||dd<=0)return;
        const count=Math.max(1,Math.ceil(hh/.27)),course=hh/count;
        for(let i=0;i<count;i++)box(room,w,course-.002,dd,x,y-hh/2+(i+.5)*course,z,wood,.004);
        hitBox(room,w,hh,dd,x,y,z);
    }
    wall(b.thickness,h,b.south-b.north,0,h/2,midZ);
    // Both entrances face the upstairs landing. Nothing is built on the stairs.
    const openings=[bd,d];
    let cursor=-5.85;
    for(const opening of openings){
        wall(opening.x-cursor,h,b.thickness,(cursor+opening.x)/2,h/2,b.south);
        wall(opening.width,h-opening.height,b.thickness,opening.x+opening.width/2,
            (h+opening.height)/2,b.south);
        cursor=opening.x+opening.width;
    }
    wall(b.right-cursor,h,b.thickness,(cursor+b.right)/2,h/2,b.south);
    const bedroomFrame=group('Bedroom doorway casing',{x:bd.x,z:bd.z});
    for(const x of [-.028,bd.width+.028])box(bedroomFrame,.065,bd.height+.075,.16,x,(bd.height+.075)/2,0,trim,.009);
    box(bedroomFrame,bd.width+.13,.075,.16,bd.width/2,bd.height+.037,0,trim,.008);
    // Warm, hand-laid rectangular bathroom wall tiles with varied slate shades.
    const tileCanvas=document.createElement('canvas');tileCanvas.width=256;tileCanvas.height=128;
    const tc=tileCanvas.getContext('2d');tc.fillStyle='#696f69';tc.fillRect(0,0,256,128);
    let tileSeed=217;const tileRnd=()=>((tileSeed=tileSeed*16807%2147483647)/2147483647);
    for(let j=0;j<2;j++)for(let i=0;i<4;i++){
        const shade=135+Math.floor(tileRnd()*27);
        tc.fillStyle='rgb('+shade+','+(shade+6)+','+(shade+3)+')';tc.fillRect(i*64+2,j*64+2,60,60);
        for(let k=0;k<100;k++){
            tc.fillStyle='rgba(60,67,65,.055)';tc.fillRect(i*64+3+tileRnd()*58,j*64+3+tileRnd()*58,1+tileRnd()*3,1+tileRnd()*2);
        }
    }
    const tileMap=new THREE.CanvasTexture(tileCanvas);tileMap.colorSpace=THREE.SRGBColorSpace;
    tileMap.wrapS=tileMap.wrapT=THREE.RepeatWrapping;
    function tileWall(w,h,d,x,y,z,repX,repY){
        const map=tileMap.clone();map.repeat.set(repX,repY);map.needsUpdate=true;
        box(room,w,h,d,x,y,z,new THREE.MeshStandardMaterial({map,roughness:.83}),.002);
    }
    tileWall(.026,.88,b.south-b.north-.16,.082,.48,midZ,3,2);
    tileWall(.026,.88,b.south-b.north-.16,b.right-.025,.48,midZ,3,2);
    tileWall(b.right-.14,.88,.026,midX,.48,b.north+.025,5,2);
    tileWall(.025,.65,1.40,b.right-.03,1.21,B.shower.z,1.2,1.3);
    tileWall(B.shower.width,.65,.025,B.shower.x,1.21,b.north+.03,2,1.3);
    const ceiling=box(room,b.right-.05,.12,b.south-b.north-.03,midX,2.66,midZ,oak,.003);
    for(const z of [-6.45,-5.20,-3.90])box(room,b.right-.10,.12,.13,midX,2.54,z,trim,.008);
    const bench=group('Bathroom timber bench',B.bench);
    box(bench,B.bench.width,.075,B.bench.depth,0,.42,0,oak,.018);
    for(const x of [-.50,.50])for(const z of [-.14,.14])box(bench,.07,.39,.07,x,.195,z,trim);
    solid(bench);
    const hamper=group('Bathroom linen hamper',B.hamper);
    cyl(hamper,.21,.18,.50,0,.25,0,oak,24);
    for(let i=0;i<9;i++)cyl(hamper,.212-i*.003,.212-i*.003,.012,0,.46-i*.049,0,trim,24);
    cyl(hamper,.23,.23,.045,0,.515,0,wood,24);
    solid(hamper);
    const frame=group('Washroom door frame',{x:d.x,z:d.z,yaw:d.closedYaw});
    for(const x of [-.027,d.width+.027])box(frame,.06,d.height+.08,.16,x,(d.height+.08)/2,0,trim,.009);
    box(frame,d.width+.12,.08,.16,d.width/2,d.height+.04,0,trim);
    box(frame,d.width,.022,.14,d.width/2,.011,0,oak);
    const door=group('Clickable washroom door',{x:d.x,z:d.z,yaw:d.closedYaw});
    box(door,d.width-.035,d.height-.045,.055,d.width/2,d.height/2,0,wood,.008);
    for(const side of [-1,1]){
        for(const y of [.57,1.52])box(door,d.width-.22,.72,.021,d.width/2,y,side*.037,oak);
        for(const x of [.075,d.width-.075])box(door,.085,d.height-.10,.025,x,d.height/2,side*.035,trim);
        box(door,.06,.17,.022,d.width-.12,1.02,side*.049,brass);
        ball(door,.038,d.width-.12,1.02,side*.076,brass);
    }
    const doorCollider=solid(door);

    let open=false,target=d.closedYaw;

    door.userData.scriptedDoor = {
        setOpen(value) {
            open = Boolean(value);
            target = open ? d.openYaw : d.closedYaw;
        },

        get isOpen() {
            return open &&
                Math.abs(door.rotation.y - d.openYaw) < .08;
        }
    };

    const ray=new THREE.Raycaster(),center=new THREE.Vector2(0,0);
    function interact(event){
        if(!getControls().isLocked||event.button!==0)return;
        ray.setFromCamera(center,camera);ray.far=2.3;
        const hits=ray.intersectObjects(door.children,true);
        if(hits.length){open=!open;target=open?d.openYaw:d.closedYaw;}
    }
    document.addEventListener('mousedown',interact);
    const hint=document.createElement('div');
    hint.textContent='Click to open / close washroom';
    Object.assign(hint.style,{position:'fixed',left:'50%',top:'56%',transform:'translateX(-50%)',color:'#f5dfb8',
        font:'14px system-ui',background:'rgba(24,19,15,.75)',padding:'8px 13px',borderRadius:'5px',zIndex:'20',pointerEvents:'none',display:'none'});
    document.body.append(hint);

    // Clickable bedroom door
    const bedroomDoor = group('Clickable bedroom door', {
        x: bd.x, z: bd.z, yaw: 0
    });

    box(bedroomDoor, bd.width+.035, bd.height+.025, .065,
        bd.width/2, bd.height/2, 0, wood, .003);

    for (const side of [-1, 1]) {
        for (const y of [.57, 1.52]) {
            box(bedroomDoor, bd.width-.22, .72, .025,
                bd.width/2, y, side*.043, oak, .01);
        }

        for (const x of [.075, bd.width-.075]) {
            box(bedroomDoor, .09, bd.height-.08, .035,
                x, bd.height/2, side*.042, trim);
        }

        box(bedroomDoor, .065, .18, .025,
            bd.width-.13, 1.04, side*.058, brass);

        ball(bedroomDoor, .042,
            bd.width-.13, 1.04, side*.09, brass);

        for (const y of [.32, 1.78]) {
            box(bedroomDoor, .12, .045, .025,
                .065, y, side*.045, iron);
        }
    }

    const bedroomCollider = solid(bedroomDoor);

    let bedroomTarget = 0;

    bedroomDoor.userData.setScriptedAngle = angle => {
        bedroomTarget = angle;
        bedroomDoor.rotation.y = angle;
        bedroomDoor.updateWorldMatrix(true,true);
        bedroomCollider.setFromObject(bedroomDoor);
    };


    const bedroomRay = new THREE.Raycaster();
    const bedroomCenter = new THREE.Vector2(0, 0);

    function seesBedroomDoor() {
        if (!getControls().isLocked) return false;

        bedroomRay.setFromCamera(bedroomCenter, camera);
        bedroomRay.far = 2.3;

        return bedroomRay.intersectObjects(
            bedroomDoor.children, true
        ).length > 0;
    }

    const bedroomHint = document.createElement('div');

    Object.assign(bedroomHint.style, {
        position: 'fixed',
        left: '50%',
        top: '56%',
        transform: 'translateX(-50%)',
        color: '#f5dfb8',
        background: 'rgba(24,19,15,.75)',
        padding: '8px 13px',
        borderRadius: '5px',
        font: '14px system-ui',
        pointerEvents: 'none',
        display: 'none',
        zIndex: '20'
    });

    document.body.append(bedroomHint);

    document.addEventListener('mousedown', event => {
        if (event.button === 0 && seesBedroomDoor()) {
            bedroomTarget = bedroomTarget === 0
                ? Math.PI/2 : 0;
        }
    });

    function updateBedroomDoor(dt) {
        const seen = seesBedroomDoor();

        bedroomHint.style.display = seen ? 'block' : 'none';

        bedroomHint.textContent = bedroomTarget === 0
            ? 'Click to open bedroom'
            : 'Click to close bedroom';

        const old = bedroomDoor.rotation.y;

        if (old === bedroomTarget) return;

        const nextAngle = THREE.MathUtils.lerp(
            old, bedroomTarget, Math.min(1, dt*8)
        );

        bedroomDoor.rotation.y =
            Math.abs(nextAngle-bedroomTarget) < .003
                ? bedroomTarget : nextAngle;

        bedroomDoor.updateWorldMatrix(true, true);

        const next = new THREE.Box3().setFromObject(bedroomDoor);
        const p = camera.position;

        const body = new THREE.Box3(
            new THREE.Vector3(p.x-.30,p.y-1.60,p.z-.30),
            new THREE.Vector3(p.x+.30,p.y+.15,p.z+.30)
        );

        if (next.intersectsBox(body)) {
            bedroomDoor.rotation.y = old;
            bedroomDoor.updateWorldMatrix(true, true);
            return;
        }

        bedroomCollider.copy(next);
    }

    function update(dt){
            animateFridge(dt);
        updateBedroomDoor(dt);
        if(getControls().isLocked){
            ray.setFromCamera(center,camera);ray.far=2.3;
            hint.style.display=ray.intersectObjects(door.children,true).length?'block':'none';
        }else hint.style.display='none';
        if(Math.abs(target-door.rotation.y)<.001)return;
        const old=door.rotation.y;
        door.rotation.y=THREE.MathUtils.lerp(old,target,Math.min(1,dt*8));
        door.updateWorldMatrix(true,true);
        const next=new THREE.Box3().setFromObject(door);
        const p=camera.position,body=new THREE.Box3(new THREE.Vector3(p.x-.30,p.y-1.60,p.z-.30),new THREE.Vector3(p.x+.30,p.y+.15,p.z+.30));
        if(next.intersectsBox(body)){
            door.rotation.y=old;door.updateWorldMatrix(true,true);return;
        }
        doorCollider.copy(next);
    }
    const vanity=group('Detailed wooden bathroom vanity',B.vanity);
    const porcelain=material(0xf1eee4,.23,.02),chrome=material(0xbfc7ca,.26,.52);
    const darkOak=material(0x765436,.78),stoneCounter=material(0x777c76,.66);
    // Furniture-grade cabinet, tapered feet, recessed paneled doors and countertop.
    for(const x of [-.34,.34])for(const z of [-.18,.18])box(vanity,.075,.12,.075,x,.06,z,trim,.012);
    box(vanity,.79,.69,.50,0,.455,0,wood,.022);
    box(vanity,.83,.055,.535,0,.826,0,stoneCounter,.018);
    for(const x of [-.197,.197]){
        box(vanity,.372,.59,.032,x,.45,.267,oak,.009);
        box(vanity,.292,.48,.016,x,.45,.286,wood,.007);
        box(vanity,.029,.10,.032,x+Math.sign(-x)*.12,.49,.306,brass,.008);
    }
    const ceramicBasin=lathe(vanity,[[0,0],[.125,0],[.165,.015],[.201,.064],[.214,.118],
        [.209,.147],[.195,.150],[.187,.135],[.163,.083],[.116,.042],[.038,.030],[0,.030]],porcelain,0,.854,.046);
    ceramicBasin.scale.z=.86;
    cyl(vanity,.026,.026,.007,0,.887,.046,chrome,24);
    for(let i=0;i<6;i++){const a=i*Math.PI/3;ball(vanity,.003,Math.cos(a)*.015,.892,.046+Math.sin(a)*.015,iron);}
    const tapBase=cyl(vanity,.042,.047,.025,0,.868,-.18,chrome,28);
    tube(vanity,[[0,.876,-.18],[0,1.071,-.18],[0,1.115,-.105],[0,1.105,.00],[0,1.073,.025]],.015,chrome);
    cyl(vanity,.014,.014,.014,0,1.063,.025,iron,24);
    box(vanity,.082,.022,.020,.045,.906,-.18,chrome,.006);
    // Small soap dispenser and towel on the vanity top.
    const soap=material(0x8c9f87,.38);
    box(vanity,.07,.115,.07,.295,.91,-.099,soap,.014);
    cyl(vanity,.023,.023,.028,.295,.982,-.099,chrome);
    box(vanity,.06,.017,.026,.315,1.003,-.099,chrome,.004);
    box(vanity,.13,.026,.18,-.282,.869,.071,material(0xdcc9af,1),.009);
    solid(vanity);
    const mirror=group('Reflective framed washroom mirror',B.mirror);
    box(mirror,.70,.77,.05,0,0,0,trim,.034);
    // A small actual render-to-texture reflection, only rendered when visible.
    const mirrorFace=new Reflector(new THREE.PlaneGeometry(.62,.69),{
        clipBias:.003,textureWidth:1024,textureHeight:1024,color:0xffffff
    });
    mirrorFace.position.z=.028;mirror.add(mirrorFace);
    // Apply cinematic tone mapping to the reflected image.
    mirrorFace.material.toneMapped = true;

    if (!mirrorFace.material.fragmentShader.includes(
        '#include <tonemapping_fragment>'
    )) {
        mirrorFace.material.fragmentShader =
            mirrorFace.material.fragmentShader.replace(
                '#include <colorspace_fragment>',
                '#include <tonemapping_fragment>\n#include <colorspace_fragment>'
            );
    }

    mirrorFace.material.needsUpdate = true;


    // Show Avani in the mirror in both perspectives.
    const originalMirrorRender = mirrorFace.onBeforeRender;

    mirrorFace.onBeforeRender = function(renderer, scene, camera, ...args) {
        const reflectionCamera = this.getReflectionCamera(camera);
        reflectionCamera.layers.enable(1);

        return originalMirrorRender.call(
            this, renderer, scene, camera, ...args
        );
    };

    for(const x of [-.42,.42]){
        box(mirror,.075,.29,.065,x,.015,.045,brass,.016);
        const diffuser=box(mirror,.057,.25,.035,x,.015,.084,bulb,.012);diffuser.castShadow=false;
    }
    light(mirror,0xffdfbf,0.45,2.7,0,.08,.44);
    solid(mirror);
    // Smooth porcelain toilet: hollow oval bowl, actual seat opening, water and cistern.
    const toilet=group('Detailed ceramic toilet',B.toilet);
    box(toilet,.36,.40,.195,0,.665,-.224,porcelain,.042);
    box(toilet,.37,.049,.208,0,.885,-.224,porcelain,.018);
    const flush=cyl(toilet,.032,.033,.012,0,.916,-.224,chrome,24);
    cyl(toilet,.017,.017,.014,0,.924,-.224,chrome,24);
    const skirt=lathe(toilet,[[0,.012],[.125,.012],[.146,.027],[.132,.095],[.112,.166],[.118,.245],[.173,.306],[.182,.345]],porcelain,0,0,.075);
    skirt.scale.z=1.37;
    const shell=lathe(toilet,[[.118,.244],[.158,.285],[.18,.341],[.197,.39],[.191,.429],
        [.166,.437],[.15,.412],[.13,.36],[.111,.312],[.07,.285],[0,.276]],porcelain,0,0,.075);
    shell.scale.z=1.37;
    const seatRing=lathe(toilet,[[.148,.435],[.179,.435],[.191,.444],[.188,.469],[.167,.478],[.145,.469],[.139,.449],[.148,.435]],
        material(0xe9e6dd,.28),0,0,.075);seatRing.scale.z=1.38;
    const water=mesh(toilet,new THREE.CircleGeometry(.079,40),material(0x879d9a,.19,.05),0,.303,.075,false);
    water.rotation.x=-Math.PI/2;water.scale.y=1.32;
    for(const x of [-.087,.087])box(toilet,.052,.031,.058,x,.452,-.155,chrome,.008);
    solid(toilet);
    // Recessed shower pan with an irregular light slate tile floor and real drain grate.
    const shower=group('Detailed walk-in shower tray',B.shower);
    box(shower,B.shower.width,.045,B.shower.depth,0,.046,0,slate,.012);
    const nx=6,nz=4,tw=B.shower.width/nx,td=B.shower.depth/nz,tilesMat=material(0x8b9692,.88);
    const showerTiles=new THREE.InstancedMesh(new THREE.BoxGeometry(tw-.008,.013,td-.008),tilesMat,nx*nz),tileObject=new THREE.Object3D();
    for(let x=0;x<nx;x++)for(let z=0;z<nz;z++){tileObject.position.set(-B.shower.width/2+(x+.5)*tw,.076,-B.shower.depth/2+(z+.5)*td);tileObject.updateMatrix();showerTiles.setMatrixAt(x*nz+z,tileObject.matrix);showerTiles.setColorAt(x*nz+z,new THREE.Color().setScalar(.86+((x*7+z*3)%7)*.025));}
    showerTiles.receiveShadow=true;shower.add(showerTiles);
    for(const sign of [-1,1])box(shower,.045,.057,B.shower.depth,sign*(B.shower.width/2-.022),.082,0,stone,.004);
    box(shower,B.shower.width,.057,.045,0,.082,-B.shower.depth/2+.022,stone,.004);
    box(shower,.105,.009,.105,0,.087,0,chrome,.005);
    for(let i=0;i<5;i++)box(shower,.076,.002,.008,0,.092,-.032+i*.016,iron,.001);
    const screen=group('Walk-in shower clear glass partition',B.showerScreen);
    const showerGlass=new THREE.MeshPhysicalMaterial({color:0xb9d6db,transparent:true,opacity:.14,
        roughness:.18,metalness:.04,depthWrite:false,clearcoat:1,side:THREE.DoubleSide});
    const pane=box(screen,B.showerScreen.width,1.91,.012,0,1.045,0,showerGlass,.002);
    pane.castShadow=false;pane.renderOrder=2;
    for(const x of [-B.showerScreen.width/2,B.showerScreen.width/2])box(screen,.026,1.94,.035,x,1.04,0,chrome,.006);
    box(screen,B.showerScreen.width+.025,.026,.036,0,2.0,0,chrome,.006);
    box(screen,B.showerScreen.width+.025,.021,.033,0,.092,0,chrome,.004);
    solid(screen);
    const showerHead=group('Realistic rain shower and mixer',B.showerHead);
    tube(showerHead,[[.26,-1.05,0],[.26,-.15,0],[.26,.10,0],[.10,.12,0],[0,.12,0]],.016,chrome);
    cyl(showerHead,.135,.135,.035,0,.075,0,chrome,48);
    cyl(showerHead,.121,.121,.009,0,.052,0,material(0x797d7a,.60),48);
    for(let ring=1;ring<=4;ring++)for(let i=0;i<ring*8;i++){
        const a=i*Math.PI*2/(ring*8),r=ring*.025;
        cyl(showerHead,.0038,.0038,.005,Math.cos(a)*r,.045,Math.sin(a)*r,iron,8);
    }
    box(showerHead,.014,.15,.22,.263,-1.04,0,chrome,.021);
    for(const z of [-.061,.061]){
        const control=cyl(showerHead,.036,.036,.052,.227,-1.04,z,chrome,24);control.rotation.z=Math.PI/2;
        box(showerHead,.019,.057,.018,.195,-1.025,z,chrome,.004);
    }
    // A folded, gently draped towel rather than a rigid white slab.
    const rail=group('Towel rail and draped cotton towels',B.towelRail);
    cyl(rail,.014,.014,.57,0,0,.065,chrome).rotation.z=Math.PI/2;
    for(const x of [-.26,.26])box(rail,.045,.045,.12,x,0,.036,chrome,.008);
    const fabricMat=new THREE.MeshStandardMaterial({color:0xe5dbca,roughness:1,side:THREE.DoubleSide});
    for(const x of [-.135,.135]){
        const geo=new THREE.PlaneGeometry(.23,.37,24,18),p=geo.attributes.position,uv=geo.attributes.uv;
        for(let i=0;i<p.count;i++){const u=uv.getX(i),v=uv.getY(i);p.setZ(i,.012*Math.sin(u*22)+.022*Math.sin((1-v)*Math.PI));}
        geo.computeVertexNormals();mesh(rail,geo,fabricMat,x,-.172,.085);
        box(rail,.228,.019,.027,x,-.347,.09,material(0xc8b597,.96),.006);
    }
    solid(rail);
    const plant=group('Washroom plant shelf',B.shelf);
    box(plant,.35,.045,.24,0,0,0,oak);cyl(plant,.075,.055,.105,0,.075,0,copper);
    for(let i=0;i<6;i++){
        const a=i*Math.PI/3,o=ball(plant,.038,Math.cos(a)*.047,.16,Math.sin(a)*.047,sage);
        o.scale.set(.65,2,.85);o.rotation.z=Math.sin(a)*.55;
    }
    solid(plant);
    const lamp=group('Washroom warm ceiling fixture',B.light);
    cyl(lamp,.16,.16,.07,0,.10,0,brass);ball(lamp,.12,0,.015,0,bulb);light(lamp,0xffe8d6,5.0,4.0,0,-.16,0);
    light(lamp,0xffeee5,0.85,3.5,.35,-.8,.9);
    return {colliders,groups,update,door,doorCollider,setDoorForCapture(value){
        open=value;target=value?d.openYaw:d.closedYaw;door.rotation.y=target;door.updateWorldMatrix(true,true);
        doorCollider.setFromObject(door);
    },isOpen:()=>open};
}
