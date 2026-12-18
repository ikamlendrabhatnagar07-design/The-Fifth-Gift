import * as THREE from 'three';
import { ATTIC_HATCH as H } from './attic-layout.js';

export function createAtticHatch(scene,camera,player,attic){

    const root=new THREE.Group();
    root.name='Attic hatch and folding ladder';
    root.position.set(H.x,H.atticFloor,H.z);
    scene.add(root);

    const timberMap=new THREE.TextureLoader().load(
        new URL('./material-textures/timber-albedo.jpg',
            import.meta.url).href
    );

    timberMap.colorSpace=THREE.SRGBColorSpace;
    timberMap.wrapS=timberMap.wrapT=THREE.RepeatWrapping;
    timberMap.anisotropy=4;

    const wood=new THREE.MeshStandardMaterial({
        map:timberMap,
        color:0xd8c5ad,
        roughness:.88,
        metalness:0
    });

    const edge=wood.clone();
    edge.color.setHex(0xa58b72);

    const iron=new THREE.MeshStandardMaterial({
        color:0x625d50,metalness:.8,roughness:.55
    });

    function box(parent,w,h,d,x,y,z,material){
        const m=new THREE.Mesh(
            new THREE.BoxGeometry(w,h,d),material
        );
        m.position.set(x,y,z);

        if(material===wood || material===edge){

            const uv=m.geometry.attributes.uv;
            const n=m.geometry.attributes.normal;

            for(let i=0;i<uv.count;i++){

                let u=uv.getX(i);
                let v=uv.getY(i);

                // Orient grain along each timber piece.
                if(Math.abs(n.getX(i))>.9){
                    u*=d/.35;
                    v*=h/1.2;
                }else if(Math.abs(n.getY(i))>.9){
                    u*=w/.35;
                    v*=d/1.2;
                }else{
                    u*=w/.35;
                    v*=h/1.2;
                }

                uv.setXY(i,u,v);
            }

            uv.needsUpdate=true;
        }

        m.receiveShadow=true;
        parent.add(m);
        return m;
    }

    // Timber frame around the opening.
    for(const side of [-1,1]){
        box(root,.065,.23,1.12,
            side*.555,-.095,0,edge);
        box(root,1.05,.23,.065,
            0,-.095,side*.53,edge);
    }

    const door=new THREE.Group();
    door.position.set(-H.width/2,-.055,0);
    root.add(door);

    // Individual hatch boards.
    for(let i=0;i<5;i++){
        box(door,.205,.11,.97,
            .105+i*.208,0,0,wood);
    }

    for(const z of [-.35,.35]){
        box(door,1.02,.045,.10,
            .525,-.075,z,edge);
    }

    // Metal handles on both faces.
    for(const side of [-1,1]){
        const y=side*.095;

        box(door,.13,.018,.15,.87,y,0,iron);
        box(door,.035,.065,.035,.87,y+side*.03,-.055,iron);
        box(door,.035,.065,.035,.87,y+side*.03,.055,iron);
        box(door,.035,.025,.145,.87,y+side*.06,0,iron);
    }

    // Three articulated ladder sections.
    const ladder=new THREE.Group();
    ladder.position.set(-.40,-.12,0);
    root.add(ladder);

    const length=1.40;
    const sections=[];
    let parent=ladder;

    for(let i=0;i<3;i++){
        const section=new THREE.Group();

        if(i>0)section.position.y=-length;

        parent.add(section);
        sections.push(section);

        for(const z of [-.28,.28]){
            box(section,.085,length,.065,
                0,-length/2,z,wood);
        }

        for(let r=0;r<5;r++){
            box(section,.105,.065,.56,
                0,-.14-r*.27,0,wood);
        }

        for(const z of [-.28,.28]){
            box(section,.11,.15,.08,
                0,-length+.035,z,iron);
        }

        parent=section;
    }

    let opened=false;
    let progress=0;
    let climbing=null;

    ladder.visible=true;

    function smooth(t){
        t=THREE.MathUtils.clamp(t,0,1);
        return t*t*(3-2*t);
    }

    function pose(){

        // Open the wooden hatch first.
        const opening=smooth(progress/.30);

        door.rotation.z=-Math.PI/2*opening;

        // Lower the folded ladder from its mounting point.
        const lowering=smooth((progress-.30)/.25);

        ladder.rotation.z=
            Math.PI/2*(1-lowering)-.12*lowering;

        // Unfold the middle section.
        sections[1].rotation.z=
            Math.PI*(1-smooth((progress-.55)/.22));

        // Unfold the final section towards the floor.
        sections[2].rotation.z=
            -Math.PI*(1-smooth((progress-.77)/.23));
    }

    pose();

    function nearby(){
        const p=camera.position;

        return Math.abs(p.x-H.x)<1.9 &&
            Math.abs(p.z-H.z)<1.6 &&
            p.y>5 && p.y<10;
    }

    function interact(){
        if(climbing || !nearby())return false;

        if(!opened){
            opened=true;
            return true;
        }

        if(progress<.99)return true;

        player.resetMovement();

        climbing={
            down:player.inAttic,
            time:0,
            from:camera.position.clone()
        };

        return true;
    }

    function update(dt){
        progress=THREE.MathUtils.clamp(
            progress+(opened?1:-1)*dt*.30,0,1
        );

        pose();

        if(!climbing)return;

        const c=climbing;
        c.time+=Math.min(dt,.05);

        const top=new THREE.Vector3(
            .18,H.atticFloor+1.35,H.z
        );

        const bottom=new THREE.Vector3(
            -.90,H.upperFloor+1.7,H.z
        );

        const entry=c.down?top:bottom;
        const exit=c.down?bottom:top;

        if(c.time<.8){
            camera.position.copy(c.from).lerp(
                entry,smooth(c.time/.8)
            );
        }else{
            const t=smooth((c.time-.8)/4.5);
            camera.position.copy(entry).lerp(exit,t);
        }

        if(c.time>=5.3){
            if(c.down){
                player.placeUpstairs(-1.15,H.z);
            }else{
                attic.show();
                player.placeAttic(0,H.z+1.15);
            }

            climbing=null;
        }
    }

    function close(){
        if(climbing || !nearby() || !opened ||
            progress<.99) return false;

        opened=false;
        return true;
    }

    function prompt(){
        if(climbing || !nearby())return '';

        if(!opened && progress>.01)
            return 'Folding ladder...';

        if(!opened)return 'Press E to open attic hatch';
        if(progress<.99)return 'Unfolding ladder...';

        return player.inAttic
            ? 'E - Descend | F - Close hatch'
            : 'E - Climb | F - Close hatch';
    }

    return {
        update,interact,prompt,close,

        openForCharacter(){
            if(!climbing)opened=true;
        },

        get ready(){
            return opened && progress>=.99;
        },

        get climbing(){return !!climbing;}
    };
}
