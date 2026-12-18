import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from 'three';
const v=(...x)=>new T.Vector3(...x);
export function afterDinner(scene,cake,cast,camera,preview){
    const root=new T.Group();scene.add(root);
    const center=v(-3.45,.78,1.65);
    if(cake)cake.getWorldPosition(center);
    root.position.copy(center);root.name='Christmas desserts after midnight';

    const mesh=(g,m,x,y,z,group=root)=>{
        const o=new T.Mesh(g,m);group.add(o);o.position.set(x,y,z);return o;
    };
    const mat=(color,metalness=.03)=>new T.MeshStandardMaterial({color,metalness,roughness:.39});
    const cream=mat(0xffe6be),chocolate=mat(0x4b2019),metal=mat(0xc2bcb0,.36),berry=mat(0x872033);
    // Only the return shot uses this separate, closed dessert mesh.
    const wasVisible=cake?.visible;
    if(cake)cake.visible=false;
    let state=718;
    const dice=()=>((state=16807*state%2147483647)/2147483647);
    const pieces=[];
    function add(geo,col,x,y,z,rx=0,ry=0,rz=0,rough=0){
        const g=geo.index?geo.toNonIndexed():geo;
        const p=g.attributes.position,c=new T.Color(col),rgb=[];
        for(let i=0;i<p.count;i+=3){
            const f=(1-rough*.62+rough*dice())*(.95+.05*dice());
            for(let j=0;j<3;j++)rgb.push(c.r*f,c.g*f,c.b*f);
        }
        g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
        g.deleteAttribute('uv');
        g.rotateX(rx);g.rotateZ(rz);g.rotateY(ry);g.translate(x,y,z);pieces.push(g);
    }
    const tau=Math.PI*2,r=.164,from=-1.82,to=1.57;
    const plate=[[0,.0001],[.147,.0001],[.222,.011],[.225,.014],[.223,.017],[.216,.017],[.193,.011],[.176,.008],[0,.008]];
    add(new T.LatheGeometry(plate.map(q=>new T.Vector2(...q)),96),0xf0e4cf,0,0,0);
    add(new T.TorusGeometry(.218,.00135,8,96),0xc99648,0,.0177,0,Math.PI/2);
    // Every layer follows the same two knife cuts. Sponge and filling meet exactly.
    const edge=(a,y)=>r+.00069*Math.sin(43*a+y*82)+.00047*Math.sin(79*a-y*45);
    const lift=(x,z,y)=>y+Math.min(1,(y-.008)*160)*(.00072*Math.sin(63*z+7*x+y*25)+.00057*Math.cos(99*x-37*z));
    const plane=(u,a,y)=>{const d=edge(a,y)*u,x=Math.cos(a)*d,z=Math.sin(a)*d;return [x,lift(x,z,y),z]};
    function patch(nx,ny,point,col,grain=0){
        const verts=[],ix=[];
        for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
            verts.push(...point(i/nx,j/ny));
            if(i&&j){const k=j*(nx+1)+i;ix.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1)}
        }
        const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
        geo.setIndex(ix);geo.computeVertexNormals();add(geo,col,0,0,0,0,0,0,grain);
    }
    let base=.008;
    for(const [thick,col,grain] of [[.026,0x673723,.95],[.008,0xffdeb5,.16],[.0035,0x8a1b2f,.31],[.026,0x64301e,.95],[.008,0xffe2be,.16],[.0035,0x862134,.31],[.024,0x693626,.93],[.007,0x3a160f,.09]]){
        const top=base+thick;
        for(const a of [from,to]){
            patch(86,Math.ceil(thick*490),(u,h)=>plane(a===from?1-u:u,a,base+h*thick),col,grain);
        }
        patch(104,4,(u,h)=>plane(1,from+(to-from)*u,top-thick*h),0x431a12,.13);
        base=top;
    }
    patch(104,34,(u,h)=>plane(h,from+(to-from)*u,base),0x4c2017,.10);
    patch(104,1,(u,h)=>plane(1-h,from+(to-from)*u,.008),0x431a12);
    // Fluted cream swirls alternating with glazed strawberries.
    for(let i=0;i<13;i++){
        const a=from+.175+(to-from-.35)*i/12;
        const x=.133*Math.cos(a),z=.133*Math.sin(a);
        if(i%2===0){
            patch(42,17,(u,h)=>{
                const t=tau*u,rad=.018*Math.pow(1-h,.63)*(1+.16*Math.sin(t*7+h*8))*(1+.16*Math.sin(h*6));
                return [x+rad*Math.cos(t)+.006*h**4,base-.003+.036*h,z-rad*Math.sin(t)];
            },0xffe9ce,.045);
        }else{
            const berryPoint=(t,h,offset=0)=>{
                const rad=.0205*Math.pow(Math.max(0,1-h),.58)*(1+.26*Math.sin(h*4.4))+offset;
                return [x+rad*Math.cos(t)-.009*h*Math.cos(a),base-.002+.05*h,z-rad*Math.sin(t)-.009*h*Math.sin(a)];
            };
            patch(32,18,(u,h)=>berryPoint(u*tau,h),i%4===1?0xc51025:0xad101d,.09);
            for(let j=0;j<6;j++)for(let n=0;n<13-j;n++){
                const t=(n+j*.45)*tau/(13-j);
                const pt=berryPoint(t,.09+.14*j,.00005);
                add(new T.OctahedronGeometry(.00072).scale(.8,1.42,.8),0xffaf60,...pt);
            }
        }
    }
    for(let i=0;i<76;i++){
        const a=from+.24+dice()*(to-from-.48),d=.042+dice()*.055;
        add(new T.BoxGeometry(.002+dice()*.005,.0019,.007+dice()*.009),dice()<.3?0x87513b:0x32130e,d*Math.cos(a),base+.001,d*Math.sin(a),dice()*.25,dice()*tau,dice()*.5);
    }
    for(let i=0;i<135;i++){
        const d=.023+.144*dice(),a=to+.015+dice()**3*(from+tau-to-.04);
        const q=.00055+.0022*dice()**2;
        add(new T.IcosahedronGeometry(q),dice()<.09?0x8b1923:0x54291b,d*Math.cos(a),.008+.55*q,d*Math.sin(a));
    }
    const surface=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.51});
    const served=mesh(mergeGeometries(pieces),surface,0,0,0);served.castShadow=true;served.receiveShadow=true;
    for(const p of pieces)p.dispose();
    let seed=19;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    for(const sx of [-1,1])for(const sz of [-1,1]){
        const group=new T.Group();root.add(group);group.position.set(sx*.247,.003,sz*.337);group.rotation.y=sx*1.45+rand()*.55;
        mesh(new T.CylinderGeometry(.106,.092,.008,40),cream,0,0,0,group);
        const rim=mesh(new T.TorusGeometry(.101,.004,8,40),cream,0,.005,0,group);rim.rotation.x=Math.PI/2;
        const fork=new T.Group();group.add(fork);fork.rotation.y=rand()*.75;fork.position.set(.028,.012,.029);
        mesh(new T.BoxGeometry(.011,.003,.122),metal,0,0,.007,fork);
        mesh(new T.BoxGeometry(.019,.003,.017),metal,0,0,-.054,fork);
        for(let i=0;i<4;i++)mesh(new T.BoxGeometry(.0024,.003,.024),metal,(i-1.5)*.005,0,-.072,fork);
        for(let i=0;i<12;i++)mesh(new T.DodecahedronGeometry(.001+rand()*.003),i%4?chocolate:berry,rand()*.09-.061,.006,rand()*.082-.045,group);
    }
    const dev=cast?.characters?.dev;
    const eye=preview?v(-4.08,1.28,2.04):camera.position.clone();
    const destination=()=>{
        const head=dev?.getObjectByName('mixamorigHead');
        if(head)return head.getWorldPosition(v()).add(v(0,.05,0));
        return dev?dev.getWorldPosition(v()).add(v(0,1.35,0)):center.clone();
    };
    return {center,eye,destination,restore(){
        scene.remove(root);
        root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
        if(cake)cake.visible=wasVisible;
    }};
}
