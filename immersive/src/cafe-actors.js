import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const v=(...a)=>new T.Vector3(...a), pos=o=>o.getWorldPosition(v()), Q=()=>new T.Quaternion();
const clamp=x=>Math.min(1,Math.max(0,x));
const gold=new T.MeshStandardMaterial({color:0xe8b664,roughness:.27,metalness:.45,emissive:0x503402});
function aim(o,from,to){
    const parent=o.parent.getWorldQuaternion(Q()),turn=Q().setFromUnitVectors(from.normalize(),to.normalize());
    o.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));
    o.updateWorldMatrix(false,true);
}
function reach(arm,elbow,hand,target,pole){
    const a=pos(arm),b=pos(elbow),c=pos(hand),l=b.distanceTo(a),r=c.distanceTo(b);
    const d=target.clone().sub(a),n=Math.min(l+r-.0002,Math.max(Math.abs(l-r)+.0002,d.length()));
    d.normalize();
    const x=(l*l-r*r+n*n)/(2*n);
    const bend=pole.addScaledVector(d,-pole.dot(d)).normalize().multiplyScalar(Math.sqrt(Math.max(0,l*l-x*x))).addScaledVector(d,x);
    aim(arm,b.sub(a),bend);
    const p=pos(elbow);
    aim(elbow,pos(hand).sub(p),target.clone().sub(p));
}
function wardrobe(mesh,rose){
    const name=mesh.name.toLowerCase();
    if(/strand|necklace|pearl|choker|pendant|chain/.test(name)){mesh.visible=false;return}
    if(/trouser|jeans|pants/.test(name)){mesh.material=mesh.material.clone();mesh.material.color.set(0x49434a);return}
    if(!/knit|sweater|cardigan|shirt|blouse|pullover|jacket|jumper|outfit|hoodie|dress|top\d*/.test(name))return;
    const geo=mesh.geometry,p=geo.attributes.position;
    const uv=new T.BufferAttribute(new Float32Array(p.count*2),2);
    geo.computeBoundingBox();
    const bounds=geo.boundingBox,mid=bounds.getCenter(v()),scale=bounds.getSize(v()).y;
    for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)-mid.x)/scale,(bounds.max.y-p.getY(i))/scale);
    geo.setAttribute('tailor',uv);
    const m=new T.MeshStandardMaterial({roughness:.96,side:T.DoubleSide});
    m.onBeforeCompile=s=>{
        s.vertexShader='attribute vec2 tailor; varying vec2 cloth;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n cloth=tailor;');
        s.fragmentShader='varying vec2 cloth;\n'+s.fragmentShader.replace('#include <color_fragment>',`
          float h=cloth.y, x=abs(cloth.x), w=mix(.122,.04,smoothstep(.07,.52,h));
          float seam=abs(x-w);
          float stitch=.5+.5*cos(650.*cloth.x+1.7*cos(h*431.));
          vec3 c=${rose?'mix(vec3(.85,.745,.585),vec3(.52,.183,.204),smoothstep(w-.002,w+.002,x))':'vec3(.215,.24,.104)'};
          c*=.91+.09*stitch;
          ${rose?'c*=1.-.22*(1.-smoothstep(.001,.006,seam));if(length(vec2(cloth.x-w-.018,mod(h+.012,.127)-.0635))<.008 && h>.29)c=vec3(.28,.102,.077);':''}
          diffuseColor.rgb=c;`);
    };
    m.customProgramCacheKey=()=>rose?'rose-knit':'olive-knit';mesh.material=m;
}
// Derive facial regions in the original bind pose, before the seated animation.
// These rigs often have bones but no expression morph targets.
function faceRig(model,head,rose){
    const eyes=model.getObjectByName('high-poly')||model.children.find(o=>/eyeball/i.test(o.name));
    const center=eyes?new T.Box3().setFromObject(eyes).getCenter(v()):pos(head).add(v(0,.084,.09));
    const actions=[];
    model.traverse(mesh=>{
        if(!mesh.isMesh)return;
        mesh.frustumCulled=false;
        wardrobe(mesh,rose);
        const skin=/^body|^skin|^human/i.test(mesh.name);
        if(!(skin||mesh===eyes||/lash|eyebrow/i.test(mesh.name)))return;
        const g=mesh.geometry,p=g.attributes.position,base=p.array.slice(),moves=[];
        const col=new T.BufferAttribute(new Float32Array(p.count*3).fill(1),3);
        const up=v(0,1,0).transformDirection(mesh.matrixWorld.clone().invert()).divideScalar(mesh.getWorldScale(v()).y);
        for(let i=0;i<p.count;i++){
            const pt=v().fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld).sub(center);
            const {x,y,z}=pt;
            if(z<-.035||y<-.12||y>.06)continue;
            const dx=Math.abs(x)-.031,ey=Math.exp(-(dx*dx/.00046+y*y/.00024));
            const lip=Math.exp(-(x*x/.00055+(y+.063)**2/.000065));
            const trail=rose&&skin&&y<-.006&&y>-.062&&z>-.012?Math.exp(-(((dx-.007+Math.sin(90*y)*.002)/.0045)**2))*.36:0;
            if(skin&&rose)col.setXYZ(i,1+ey*.23+trail,1-ey*.28+trail*.69,1-ey*.2+trail*.86);
            const blink=mesh===eyes?-y*.98:/lash/i.test(mesh.name)?-y-.001:skin?(-y-.001)*ey*1.5:0;
            const brow=/eyebrow/i.test(mesh.name)?(.033-Math.abs(x))*.16:0;
            if(Math.abs(blink)+lip+Math.abs(brow)>.000015)moves.push([i*3,blink,lip,brow]);
        }
        if(skin&&rose){g.setAttribute('color',col);mesh.material=mesh.material.clone();mesh.material.vertexColors=true;}
        actions.push((blink,mouth)=>{
            for(const [k,b,l,r] of moves){
                const f=b*blink+mouth*l+r;
                p.array[k]=base[k]+up.x*f;p.array[k+1]=base[k+1]+up.y*f;p.array[k+2]=base[k+2]+up.z*f;
            }
            p.needsUpdate=true;
        });
    });
    const eye=head.worldToLocal(center.clone());
    if(rose)for(const side of [-1,1]){
        const stud=new T.Mesh(new T.SphereGeometry(.0038,12,8),gold);
        stud.position.copy(head.worldToLocal(center.clone().add(v(.077*side,-.039,-.091))));head.add(stud);
    }
    return {eye,update(b,m){for(const f of actions)f(b,m)}};
}
export function seat(world,gltf,rose,rest){
    const model=gltf.scene,b=n=>model.getObjectByName('mixamorig'+n),head=b('Head');
    if(!head)throw Error('Expected an adult Mixamo head on '+(rose?'Tara':'Avani'));
    const rig=new T.Group();world.add(rig);rig.add(model);rig.name=rose?'Tara':'Avani';
    model.scale.multiplyScalar((rose?1.65:1.67)/new T.Box3().setFromObject(model).getSize(v()).y);
    rig.updateMatrixWorld(true);
    const face=faceRig(model,head,rose);
    const mixer=new T.AnimationMixer(model);
    mixer.clipAction(gltf.animations.find(a=>/sitting idle/i.test(a.name))||rest).play();mixer.update(0);
    const sign=rose?1:-1;
    rig.rotation.y=sign*Math.PI/2;
    rig.updateMatrixWorld(true);
    const hips=pos(b('Hips'));
    rig.position.copy(v(-sign*.65,-.16,.02)).sub(hips);
    rig.updateMatrixWorld(true);
    const bones=[];
    model.traverse(o=>{if(o.isBone)bones.push([o,o.quaternion.clone()])});
    const ring=b('LeftHandRing1'),tip=b('LeftHandRing2');
    let band;
    if(rose&&ring&&tip){
        band=new T.Mesh(new T.TorusGeometry(.009,.00125,10,40),gold);
        band.position.copy(tip.position).multiplyScalar(.4);
        band.quaternion.setFromUnitVectors(v(0,0,1),tip.position.clone().normalize());ring.add(band);
    }
    const look=()=>head.localToWorld(face.eye.clone());
    let touch=0,nod=0,pull=0;
    function update(time,dt,talk,ending){
        const pace=1-Math.exp(-dt*4);
        const sad=rose&&[3,5,8,10,12].includes(talk.index);
        const speaking=talk.speaker===rig.name&&!talk.choosing&&!ending;
        touch+=((rose&&talk.index===7&&!ending?1:0)-touch)*pace;
        pull+=((rose&&[1,2].includes(talk.index)&&!ending?1:0)-pull)*pace;
        nod+=((ending||sad?.32:rose?.135:.035)-nod)*pace;
        for(const [o,q] of bones)o.quaternion.copy(q);
        const t=time+(rose?0:2.3);
        b('Spine1')?.rotateX((rose?.118:.09)+.009*Math.sin(t*2.1));
        b('Spine2')?.rotateX(.014*Math.sin(t*1.7));
        head.rotateX(nod-(rose?.30:.365)+.021*Math.sin(t*1.6)+.012*Math.sin(t*5));
        head.rotateY((rose?.11:.014)*Math.sin(.78*t)+.022*Math.cos(t*1.37));
        head.rotateZ(.035*Math.cos(.72*t));
        rig.updateMatrixWorld(true);
        const blink=clamp((Math.cos(1.86*t+.33*Math.sin(t))-.987)/.013);
        face.update(blink,(speaking&&talk.age<2.7?-.0018*(1+Math.sin(17*t)):0)+(sad?.00088*Math.sin(31*t):0));
        // Two-bone arm targets keep wrists just above the tabletop.
        for(const side of ['Left','Right']){
            const left=side==='Left',z=(left?-1:1)*sign;
            const hand=b(side+'Hand'),arm=b(side+'Arm'),elbow=b(side+'ForeArm');
            if(!hand||!elbow||!arm)continue;
            const target=v(-sign*.34,.082,.02+z*.149);
            const direction=v(sign,-.16,-z*.49);
            if(rose&&left){target.set(-.305,.062,-.077);direction.set(.89,-.1,.37)}
            if(rose&&!left){
                target.lerp(v(-.26,.088,.075),pull);
                direction.lerp(v(.99,.08,-.2),pull);
                target.lerp(v(-.284,.106+.004*Math.sin(t*5),.048),touch);
                direction.lerp(v(.60,-.27,-.79),touch);
            }
            reach(arm,elbow,hand,target,v(-sign*.19,-1,z*.36));
            if(b(side+'HandMiddle1'))aim(hand,pos(b(side+'HandMiddle1')).sub(pos(hand)),direction);
            if(rose&&!left&&touch>.01&&band&&b('RightHandIndex3')){
                const h=pos(hand),a=pos(b('RightHandIndex3')).sub(h);
                aim(hand,a.clone(),a.lerp(pos(band).sub(h).add(v(0,.004,.003*Math.sin(6*t))),touch));
            }
        }
    }
    return {look,update,ring:()=>band?pos(band):pos(b('LeftHand')),rig};
}
export async function castCafe(world){
    const urls=import.meta.glob('./characters/*-animated.glb',{query:'?url',import:'default',eager:true});
    if(!urls['./characters/tara-animated.glb']){
        console.info('Using table shots until adult Tara is added.');
        return [];
    }
    const loader=new GLTFLoader();
    const [tara,avani]=await Promise.all(['tara','avani'].map(id=>loader.loadAsync(urls['./characters/'+id+'-animated.glb'])));
    const rest=avani.animations.find(a=>/sitting idle/i.test(a.name));
    return [seat(world,tara,true,rest),seat(world,avani,false,rest)];
}
