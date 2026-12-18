import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import taraUrl from './scene/tara.glb?url';
import avaniUrl from './scene/avani.glb?url';
import {hill,positions,bound,mix,clamp,smooth} from './route.js';

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const lerpAngle=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
export async function loadFriends(){
    const gltf=new GLTFLoader();
    return Promise.all([taraUrl,avaniUrl].map(u=>gltf.loadAsync(u)));
}

function makeKnitting(){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
    const c=canvas.getContext('2d');c.fillStyle='#c8bfc0';c.fillRect(0,0,128,128);
    for(let y=-8;y<130;y+=8)for(let x=0;x<128;x+=8){
        c.lineWidth=2.2;c.strokeStyle='#eee1df';c.beginPath();
        c.moveTo(x+.3,y);c.lineTo(x+4,y+7);c.lineTo(x+7.7,y);c.stroke();
    }
    const t=new T.CanvasTexture(canvas);t.wrapS=t.wrapT=T.RepeatWrapping;
    return new T.MeshStandardMaterial({color:0xa31538,map:t,roughness:.93,side:T.DoubleSide,emissive:0x26000a});
}
// A single woven strip whose ends follow the actual neck bones. More slack at
// short distances. The central fold trails their movement, even when they stop.
function makeLink(scene,wool){
    const n=32,m=9,N=(n+1)*(m+1),v=new Float32Array(3*N);
    const uv=[],indices=[],col=[];
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
        uv.push(i/n*5.2,j/m*.75);
        const edge=j===1||j===m-1;
        col.push(...(edge?[1.34,2.1,1.75]:[1,1,1]));
        if(i>0&&j>0){
            const k=i*(m+1)+j;
            indices.push(k-m-2,k-1,k,k-m-2,k,k-m-1);
        }
    }
    const geo=new T.BufferGeometry();
    geo.setIndex(indices);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
    const attr=new T.BufferAttribute(v,3);attr.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',attr);
    const material=wool.clone();material.vertexColors=true;
    const link=new T.Mesh(geo,material);link.name='One scarf';link.frustumCulled=false;
    link.castShadow=true;link.receiveShadow=true;scene.add(link);
    const side=V(),normal=V(),a=V(),b=V(),point=V(),tangent=V(),across=V(),up=V(0,1,0);
    let sway=0,vel=0,slack=.16;
    return (actors,p,dt,time)=>{
        const [tara,avani]=actors;
        tara.neck.getWorldPosition(a);avani.neck.getWorldPosition(b);
        side.subVectors(b,a);side.y=0;const span=side.length();side.normalize();
        normal.crossVectors(side,up);
        // Both ends touch a collar underneath the back of the hair.
        a.addScaledVector(normal,.048).addScaledVector(side,.013);a.y-=.018;
        b.addScaledVector(normal,.048).addScaledVector(side,-.013);b.y-=.018;
        slack=mix(slack,Math.sqrt(Math.max(.009,.81*.81-span*span))*.39,1-Math.exp(-10*dt));
        vel+=((.051*p.pace+.014*Math.cos(time*3)-sway)*94-12*vel)*dt;sway+=vel*dt;
        for(let i=0;i<=n;i++){
            const t=i/n,k=4*t*(1-t),dip=k*slack;
            tangent.subVectors(b,a);tangent.y-=4*(1-2*t)*slack;tangent.normalize();
            across.crossVectors(normal,tangent).normalize();
            for(let j=0;j<=m;j++){
                const w=j/m-.5;
                point.lerpVectors(a,b,t);
                point.addScaledVector(across,w*.105);
                point.addScaledVector(normal,k*(.075+sway+.019*w*Math.sin(6*t+time))+.0047*Math.sin(15*w+4*t)+.04*Math.sin(Math.PI*t)**.45);
                point.y-=dip+.009*k*Math.sin(5*time+8*t);
                point.toArray(v,3*(i*(m+1)+j));
            }
        }
        attr.needsUpdate=true;geo.computeVertexNormals();
    };
}
export function friends(scene,models,shade,footstep){
    const wool=makeKnitting(),link=makeLink(scene,wool);
    const stampMap=(()=>{
        const c=document.createElement('canvas');c.width=48;c.height=96;const b=c.getContext('2d');
        b.fillStyle='#fff';b.beginPath();b.roundRect(6,4,36,58,16);b.roundRect(8,64,32,28,8);b.fill();
        for(let i=10;i<90;i+=11)b.clearRect(8,i,32,2);
        return new T.CanvasTexture(c);
    })();
    const footprint=new T.PlaneGeometry(.097,.193);footprint.rotateX(-Math.PI/2);
    const prints=Array.from({length:48},()=>{
        const o=new T.Mesh(footprint,new T.MeshBasicMaterial({map:stampMap,color:0x536990,depthWrite:false,transparent:true}));
        o.visible=false;scene.add(o);return o;
    });
    let next=0;
    const actors=models.map(({scene:child,animations},i)=>{
        const rig=new T.Group();rig.add(child);scene.add(rig);rig.name=i?'Avani':'Tara';
        const mixer=new T.AnimationMixer(child);
        const walk=mixer.clipAction(T.AnimationClip.findByName(animations,'Walk')).play();
        const rest=mixer.clipAction(T.AnimationClip.findByName(animations,'Wait')).play();
        walk.paused=true;walk.weight=0;rest.weight=1;
        const find=n=>child.getObjectByName('mixamorig'+n);
        const neck=find('Neck'),head=find('Head'),feet=[find('LeftFoot'),find('RightFoot')];
        const expressions=[];
        child.traverse(o=>{
            if(!o.isMesh)return;
            o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true;
            if(o.name==='Wool')o.material=wool;
            if(o.morphTargetDictionary)expressions.push(o);
        });
        const shadow=new T.Mesh(new T.PlaneGeometry(1.12,.74),new T.MeshBasicMaterial({
            map:shade,transparent:true,opacity:.78,color:0x222c4c,depthWrite:false}));
        shadow.rotation.x=-Math.PI/2;scene.add(shadow);
        return {mixer,walk,rest,neck,head,expressions,feet,shadow,rig,phase:i?.43:.08,blend:0,prev:null,yaw:0};
    });
    const sole=V();
    return {actors,reset(){
        for(const print of prints)print.visible=false;
        actors.forEach((a,i)=>{a.prev=null;a.yaw=0;a.phase=i?.43:.08;a.blend=0;});
    },update(p,dt,time,smile,finishing){
        for(const obj of prints)if(obj.visible){
            obj.material.opacity=.34*clamp(1-(time-obj.userData.when-3)/3);
            if(!obj.material.opacity)obj.visible=false;
        }
        const pts=positions(p);
        actors.forEach((a,i)=>{
            const pt=pts[i];const prev=a.prev||pt;
            const dx=pt.x-prev.x,ds=pt.s-prev.s,len=Math.hypot(dx,ds);
            const speed=dt>0?len/dt:0;
            const sgn=p.pace<-.05?-1:1;
            const side=bound(Math.atan2(dx*sgn,Math.max(.008,ds*sgn))-pt.a,.63);
            const turning=pt.a+side*clamp(speed*1.5);
            a.yaw=lerpAngle(a.yaw,turning,1-Math.exp(-8*dt));
            a.rig.rotation.y=Math.PI-a.yaw;
            a.rig.position.set(pt.x,pt.y+.005,-pt.s);
            a.shadow.position.set(pt.x,pt.y+.015,-pt.s);
            a.shadow.rotation.x=-Math.PI/2+.038;
            const old=a.phase;
            a.phase+=len*sgn/(i?1.135:1.089);
            a.blend=mix(a.blend,smooth(speed/.65),1-Math.exp(-13*dt));
            a.walk.time=(a.phase-Math.floor(a.phase))*a.walk.getClip().duration;
            if(a.prevHead){a.head.quaternion.copy(a.prevHead);a.neck.quaternion.copy(a.prevNeck)}
            a.walk.weight=a.blend;a.rest.weight=1-a.blend;a.mixer.update(dt);
            if(!a.prevHead){a.prevHead=new T.Quaternion();a.prevNeck=new T.Quaternion()}
            a.prevHead.copy(a.head.quaternion);a.prevNeck.copy(a.neck.quaternion);
            const glance=smile+.4*Math.max(0,Math.cos(.7*time-i*.8))**10;
            a.head.rotateY((i?1:-1)*(.055+.53*glance+.40*finishing));
            a.head.rotateX(.025*Math.sin(2.4*time+i)-.08*smile);
            a.neck.rotateZ(.021*Math.sin(time*2+i));
            const blink=Math.max(0,Math.cos(time*1.69+i*2.7))**368;
            for(const mesh of a.expressions){
                const set=(k,w)=>{const ix=mesh.morphTargetDictionary[k];if(ix!=null)mesh.morphTargetInfluences[ix]=w};
                set('eyeBlinkLeft',blink);set('eyeBlinkRight',blink);
                set('mouthSmile',.36+.31*smile);set('jawOpen',i?.01:.11*smile*(.7+.3*Math.sin(time*21)));
                set('browInnerUpLeft',.11);set('browInnerUpRight',.11);
            }
            a.rig.updateMatrixWorld(true);
            if(Math.floor(old*2)!==Math.floor(a.phase*2)&&speed>.12){
                const foot=(Math.floor(a.phase*2)&1);
                a.feet[foot].getWorldPosition(sole);
                const o=prints[next++%prints.length];o.visible=!(pt.s>17.5&&pt.s<26.6&&p.way<0);
                o.position.set(sole.x,hill(-sole.z)+.003,sole.z);
                o.rotation.set(.038,-a.yaw,0);o.userData.when=time;
                footstep(i,!o.visible);
            }
            a.prev=pt;
        });
        link(actors,p,dt,time);
    }};
}
