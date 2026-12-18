import * as T from 'three';
import { END, smooth, hill, fork, center, base, heading, clamp, mix } from './route.js';

const pi=Math.PI, sin=Math.sin, cos=Math.cos;
const V=(x,y,z)=>new T.Vector3(x,y,z);
function noise(seed) {
    return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}
function texture(size,draw) {
    const c=document.createElement('canvas'); c.width=c.height=size;
    draw(c.getContext('2d'),size);
    const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace;
    return t;
}
function fadeTexture() {
    return texture(96,(ctx,s)=>{
        const g=ctx.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);
        for(const [i,a] of [[0,1],[.1,.63],[.35,.24],[.65,.08],[1,0]])g.addColorStop(i,'rgba(255,255,255,'+a+')');
        ctx.fillStyle=g;ctx.fillRect(0,0,s,s);
    });
}
function shape(p,f,col) {
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(p,3));geom.setIndex(f);
    if(col)geom.setAttribute('color',new T.Float32BufferAttribute(col,3));
    geom.computeVertexNormals();return geom;
}
function sky(scene,rand) {
    const skyDome=new T.Mesh(new T.SphereGeometry(120,36,20),new T.ShaderMaterial({
        vertexShader:'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader:[
        'varying vec3 v; void main(){ vec3 ray=normalize(v);',
        'float y=max(ray.y,0.); vec3 sun=normalize(vec3(-.44,.175,-1.));',
        'float d=length(ray-sun); float haze=exp(-3.6*d);',
        'vec3 color=mix(vec3(1.,.59,.39),vec3(.44,.51,.76),smoothstep(.018,.33,y));',
        'color=mix(color,vec3(.065,.133,.305),smoothstep(.18,.86,y));',
        'color+=haze*vec3(1.45,.57,.15)+vec3(3.,2.6,1.25)*(1.-smoothstep(.022,.024,d));',
        'color+=vec3(.19,.08,.035)*exp(-abs(y-.12-.022*sin(ray.x*14.))*80.);',
        'gl_FragColor=vec4(color,1.);',
        '#include <colorspace_fragment>',
        '}'].join('\n'),side:T.BackSide,depthWrite:false,fog:false
    }));skyDome.renderOrder=-10;scene.add(skyDome);
    const peaks=new T.Group();scene.add(peaks);
    for(let j=0;j<3;j++){
        const p=[],f=[],col=[]; const n=180;
        for(let i=0;i<=n;i++){
            const a=2*pi*i/n, r=88-j*15, summit=.085+.054*sin(5*a+j)+.031*sin(14*a+3*j)+.021*cos(26*a)+rand()*.024-.032*j;
            const c=new T.Color(['#d19e9d','#9b91a5','#7b829b'][j]);
            const top=new T.Color(j===0?'#ffddc4':j===1?'#d1bac0':'#aaa7b9');
            for(let t=0;t<4;t++){
                const h=[-.27,summit-.04-rand()*.02,summit-.008-rand()*.022,summit][t];
                p.push(sin(a)*r,r*h,-cos(a)*r);
                col.push(...(t>=2?top:c).clone().multiplyScalar(.91+rand()*.16).toArray());
            }
            if(i>0)for(let k=0;k<3;k++){const q=i*4+k;f.push(q-4,q,q+1,q-4,q+1,q-3)}
        }
        peaks.add(new T.Mesh(shape(p,f,col),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false})));
    }
    return camera=>{skyDome.position.copy(camera.position);peaks.position.copy(camera.position)};
}
function snowLane(scene,rand) {
    const tex=texture(512,(c,n)=>{
        c.fillStyle='#ededf0';c.fillRect(0,0,n,n);
        for(let k=0;k<52000;k++){
            const x=rand()*n,y=rand()*n; c.fillStyle=rand()<.64?'rgba(91,108,142,.13)':'rgba(255,255,252,.65)';c.fillRect(x,y,rand()*2.4,rand()*3);
        }
    });
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    const m=new T.MeshLambertMaterial({map:tex,vertexColors:true,side:T.DoubleSide});
    const p=[],idx=[],colors=[],uv=[],nx=105;
    const rnd=()=>rand()-.5;
    for(let i=0;i<200;i++){
        const s=i*.34-10;
        for(let k=0;k<nx;k++){
            const offset=(k-52)*.19;
            const x=base(s)+offset;
            const width=mix(1.86,1.25,fork(s));
            const edge=Math.abs(Math.abs(offset)-fork(s)*2.48)-width;
            const bank=smooth((edge+.23)/.72);
            const drift=(.275+.08*cos(s*1.7+offset)+.055*sin(x*2.8+s*.5)+rnd()*.04);
            const terrain=hill(s)+bank*drift -smooth((Math.abs(offset)-4)/6)*.9+(bank-.5)*.006;
            p.push(x,terrain,-s);
            const color=new T.Color('#d9e2fd').lerp(new T.Color('#a7bad9'),bank*.75);
            const d=Math.abs(Math.abs(offset)-fork(s)*2.48);
            color.multiplyScalar(.92+.055*cos(s*1.13+offset*.8)+rnd()*.032-.064*Math.exp(-((d-.49)**2)/.065));
            if(d>.69)color.lerp(new T.Color('#ffc382'),.33*Math.exp(-((s-4-Math.round((s-4)/6)*6)**2)/1.35)*Math.min(1,d-0.69));
            colors.push(...color.toArray());uv.push(x*.32,s*.32);
            if(i>0&&k>0){const a=i*nx+k;idx.push(a-nx-1,a-nx,a,a-nx-1,a,a-1)}
        }
    }
    const g=shape(p,idx,colors);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const ground=new T.Mesh(g,m);ground.receiveShadow=true;scene.add(ground);
}
// A trunk and irregular, snow-loaded branch plates, batched for the whole forest.
function cedar(rand){
    const p=[],indices=[],col=[];
    function ring(y,rad,h,c,count,phase){
        let b=p.length/3;
        for(let k=0;k<count;k++){
            const a=k*2*pi/count+phase;
            const len=rad*(k%2?.72:1.05)*(.89+.19*rand());
            p.push(len*cos(a),y+(k%2?.1:0)*h+rand()*h*.13,len*sin(a));
            col.push(...new T.Color(c).multiplyScalar(.78+rand()*.36).toArray());
        }
        return b;
    }
    function link(i,j,n){
        for(let k=0;k<n;k++){
            const l=(k+1)%n;
            indices.push(i+k,j+k,j+l,i+k,j+l,i+l);
        }
    }
    link(ring(0,.037,0,0x503d38,8,0),ring(.91,.009,0,0x453b3e,8,0),8);
    for(let j=0;j<8;j++){
        const size=1-j/9.7,h=.205*size+.045,r=.234*size+.009;
        const y=.115+j*.111,phase=rand()+.4*j,n=16;
        let a=ring(y+.059,r*.19,h,0x233842,n,phase),b=ring(y,r,h,0x213f45,n,phase);
        let c=ring(y+h*.39,r*.87,h,0x35595d,n,phase),d=ring(y+h*.28,r*.88,h,0xafc9de,n,phase);
        let e=ring(y+h*.64,r*.58,h,0xe3edf5,n,phase),f=ring(y+h+(j===7?.056:0),.002,h,0xfbf6ee,n,phase);
        link(a,b,n);link(b,c,n);link(c,d,n);link(d,e,n);link(e,f,n);
    }
    return shape(p,indices,col);
}
function scenery(scene,rand,glow){
    const cube=new T.BoxGeometry(),rod=new T.CylinderGeometry(1,1,1,8),ball=new T.IcosahedronGeometry(1,1);
    const geom={cube,rod,ball,cedar:cedar(rand),small:new T.IcosahedronGeometry(1,0)};
    const groups=new Map(),obj=new T.Object3D(),Y=V(0,1,0);
    const warm=0xffce82,wood=0x6d4130,dark=0x3b2930,ice=0xe6f0ff,pine=0x183f3b,red=0x9c1f39;
    function add(key,x,y,z,w,h,d,color,rot,lit=false){
        const k=key+(lit?'!':'');
        if(!groups.has(k))groups.set(k,{matrices:[],colors:[],key,lit});
        obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,0,0);
        if(rot?.isQuaternion)obj.quaternion.copy(rot);else if(rot)obj.rotation.set(...rot);
        obj.updateMatrix();const group=groups.get(k);
        group.matrices.push(obj.matrix.clone());group.colors.push(new T.Color(color));
    }
    const box=(...a)=>add('cube',...a);
    const bauble=(x,y,z,r,c,lit)=>add('ball',x,y,z,r,r,r,c,null,lit);
    function beam(p,q,r,c){
        const v=q.clone().sub(p),m=p.clone().lerp(q,.5),len=v.length();
        add('rod',m.x,m.y,m.z,r,len,r,c,new T.Quaternion().setFromUnitVectors(Y,v.normalize()));
    }
    function lights(a,b,dip,n,r){
        let last;
        for(let j=0;j<=n;j++){
            const t=j/n,p=a.clone().lerp(b,t);p.y-=4*t*(1-t)*dip;
            if(last)beam(last,p,.007,0x30222b);
            bauble(p.x,p.y-.021,p.z,r,j%3===1?0xffde9f:0xffb955,true);
            if(r>.021)glow(p.x,p.y-.022,p.z,r*8,.37);
            last=p;
        }
    }
    function railing(s,e,side,way,width){
        let prev;
        for(let k=s;k<=e+.01;k+=1.5){
            const x=center(k,way)+side*width,y=hill(k),z=-k;
            box(x,y+.39,z,.092,.84,.092,wood);box(x,y+.831,z,.139,.045,.139,ice);
            const v=V(x,y+.74,z);
            if(prev){
                beam(v,prev,.048,wood);beam(v.clone().addScaledVector(Y,.039),prev.clone().addScaledVector(Y,.039),.036,ice);
                beam(v.clone().addScaledVector(Y,-.34),prev.clone().addScaledVector(Y,-.34),.026,dark);
            }
            prev=v;
        }
    }
    for(const side of [-1,1]){
        railing(-3,10.5,side,1,2.17);
        railing(34,41.5,side,1,2.13);
        railing(17.5,26.5,side,-1,1.38);
    }
    for(let i=0;i<35;i++){
        const s=17.65+i*.256;
        box(center(s,-1),hill(s)-.012,-s,2.72,.034,.242,i%2?0x9b7263:0xa88069,[.043,0,0]);
    }
    function lamppost(s,side,way=1){
        const x=center(s,way)+side*(1.88-.48*fork(s)),y=hill(s),z=-s,c=0x372b2e;
        add('rod',x,y+1.14,z,.04,2.27,.04,c);
        add('rod',x,y+.27,z,.105,.52,.105,c);
        for(const h of [.54,2.1,2.48])add('rod',x,y+h,z,h<1?.13:.18,.052,h<1?.13:.18,c);
        box(x,y+2.289,z,.195,.34,.195,0xffd78b,null,true);
        for(const i of [-1,1])for(const j of [-1,1])box(x+i*.102,y+2.289,z+j*.102,.018,.35,.018,c);
        add('ball',x,y+2.528,z,.198,.081,.198,ice);
        bauble(x,y+2.635,z,.047,c);
        glow(x,y+2.28,z,1.97,.95);
        for(let j=0;j<5;j++)add('rod',x,y+1.63+j*.053,z,.084,.047,.084,j%2?pine:red);
    }
    for(const side of [-1,1])for(const s of [4,10,17,25.4,34,40])lamppost(s,side,side);
    for(const s of [4,10,34,40])lights(V(base(s)-1.88,hill(s)+2.44,-s),V(base(s)+1.88,hill(s)+2.44,-s),.35,15,.024);
    lights(V(center(17,-1)-1.4,hill(17)+2.3,-17),V(center(25.4,-1)-1.4,hill(25.4)+2.3,-25.4),.38,23,.026);
    const door=new T.Group();scene.add(door);
    function cottage(x,y,z,w,c,home=false){
        const d=w*.72,h=w*.58,sl=w*.244;
        const board=home?0x68483a:dark;
        box(x,y+h/2,z-d*.5,w,h,d,c);
        box(x,y+h*.095,z-d*.5,w+.06,h*.19,d+.06,0x5c5261);
        for(let k=1;k<11;k++)box(x,y+k*h*.09,z+.006,w,.019,.017,board);
        for(const side of [-1,1]){
            box(x+side*w*.484,y+h*.5,z+.018,.12,h,.086,board);
            for(let k=0;k<14;k++)box(x+side*w*(.25-k/56),y+h+sl*(k+.5)/14,z-d*.5,w*(.50-k/28),sl/14+.002,d,c);
            const tilt=-side*Math.atan(.488);
            box(x+side*w*.267,y+h+sl*.47,z-d*.5,w*.61,.15,d+.61,board,[0,0,tilt]);
            box(x+side*w*.267,y+h+sl*.47+.116,z-d*.5,w*.62,.118,d+.65,ice,[0,0,tilt]);
            const wx=x+side*w*.312,wy=y+h*.477;
            box(wx,wy,z+.05,w*.234,h*.40,.09,board);
            box(wx,wy,z+.103,w*.204,h*.34,.04,warm,null,true);
            for(const q of [-1,1])box(wx+q*w*.035,wy,z+.132,.043,h*.35,.042,wood);
            box(wx,wy,z+.142,w*.202,.046,.043,wood);
            box(wx,wy-h*.19,z+.145,w*.26,.081,.21,ice);
            if(home)glow(wx,wy,z+.2,2.14,.44);
        }
        add('rod',x,y+h*1.109,z+.021,.23,.05,.23,warm,[pi/2,0,0],true);
        box(x-w*.305,y+h+sl*.74,z-d*.72,.48,sl+.31,.46,board);
        box(x-w*.305,y+h+sl*1.24+.14,z-d*.72,.59,.109,.55,ice);
        const dw=Math.min(1.43,w*.26),dh=h*.72;
        box(x,y+dh*.5,z+.028,dw+.24,dh+.20,.07,board);
        box(x,y+dh*.5,z+.086,dw,dh,.06,home?0xffdc93:0x773023,null,home);
        if(!home)return;
        door.position.set(x-dw/2,y,z+.126);
        function panel(w,h,d,ox,oy,oz,tone){
            const mesh=new T.Mesh(cube,new T.MeshLambertMaterial({color:tone}));
            mesh.scale.set(w,h,d);mesh.position.set(ox,oy,oz);door.add(mesh);
        }
        panel(dw,dh,.09,dw/2,dh/2,.01,0x85293b);
        for(let i=0;i<2;i++)for(let j=0;j<2;j++)panel(dw*.4,dh*.41,.058,(.26+i*.48)*dw,dh*(.26+.48*j),.055,0x992a3c);
        panel(.11,.095,.15,dw-.124,dh*.45,.096,0xe8b568);
        const wreath=new T.Mesh(new T.TorusGeometry(.236,.069,8,24),new T.MeshLambertMaterial({color:pine}));
        wreath.position.set(dw/2,dh*.677,.134);door.add(wreath);
        for(let k=0;k<12;k++){
            const j=k*pi/6;
            panel(.046,.046,.035,dw/2+cos(j)*.232,dh*.677+sin(j)*.232,.201,k%2?0xc83b39:0xffcf81);
        }
        lights(V(x-w*.51,y+h-.05,z+.36),V(x+w*.51,y+h-.05,z+.36),.22,29,.036);
        for(let s of [-1,1])lights(V(x+s*w*.54,y+h+.015,z+.39),V(x,y+h+sl+.11,z+.39),.018,15,.037);
        box(x,y+.017,z+.74,w+.13,.059,1.6,0x845c4a);
        for(let s of [-1,1])for(let j=0;j<3;j++){
            let size=.38+rand()*.22;
            box(x+s*(1.34+.48*j),y+size*.5,z+.55+rand()*.45,size,size,size,j%2?pine:red);
        }
    }
    for(let i=0;i<13;i++){
        let s=2+i*3.7,side=i%2?1:-1;
        cottage(base(s)+side*(7.35+rand()*2.8+fork(s)*1.9),hill(s)-.3,-s,3.6+rand()*2.4,[0x89614c,0x4a5557,0x904936][i%3]);
    }
    cottage(base(END),hill(END),-END-1.05,5.32,0x9a6248,true);
    for(let s=-4;s<52;s+=1.48){
        for(let side of [-1,1]){
            const x=base(s)+side*(3.04+rand()*2.5+fork(s)*2.06),h=2.7+rand()*5.75;
            if(Math.abs(s-42)>1.5)add('cedar',x,hill(s)-.12,-s,h*.83,h,h*.9,0xffffff,[0,rand()*pi,0]);
            const w=.41+rand()*.47;
            add('ball',base(s)+side*(2.49+fork(s)*2.15+rand()),hill(s)-.04,-s,w,.24+rand()*.27,w*1.2,0xddeafa);
        }
    }
    for(let k=0;k<68;k++){
        const s=-5+rand()*68,x=(rand()>.5?1:-1)*(10+rand()*13),h=4+rand()*9;
        add('cedar',x,-2+hill(s),-s,h*.86,h,h*.88,0xdeeaff);
    }
    for(let k=0;k<20;k++){
        const h=4+rand()*7;add('cedar',rand()*23-11.5,0,-50-rand()*9,h*.93,h,h,0xfff7ee);
    }
    const tx=base(22),ty=hill(22);
    add('cedar',tx,ty,-22,4.6,5.71,4.6,0xffffff);
    for(let j=0;j<54;j++){
        const a=j*.491,h=.84+j*.075,r=1.18-.193*h,x=tx+cos(a)*r,z=-22+sin(a)*r;
        bauble(x,ty+h,z,.054,j%3===2?red:0xffc652,true);
        if(j%3!==2)glow(x,ty+h,z,.4,.62);
    }
    const sx=center(21,1)+1.61,sy=hill(21),sz=-21;
    for(const [h,r] of [[.48,.416],[.955,.288],[1.367,.225]])bauble(sx,sy+h,sz,r,0xf5fcff);
    for(let i of [-1,1]){
        bauble(sx+i*.093,sy+1.417,sz+.193,.024,0x302d38);
        beam(V(sx+i*.21,sy+1.05,sz),V(sx+i*.55,sy+1.315,sz-.11),.016,dark);
    }
    add('rod',sx,sy+1.53,sz,.304,.036,.304,dark);
    add('rod',sx,sy+1.65,sz,.185,.241,.185,dark);
    add('rod',sx,sy+1.595,sz,.188,.062,.188,red);
    add('rod',sx,sy+1.18,sz,.227,.099,.227,red);
    box(sx-.14,sy+1.05,sz+.235,.084,.282,.055,red,[.1,0,-.21]);
    beam(V(sx,sy+1.356,sz+.20),V(sx-.065,sy+1.32,sz+.4),.036,0xdd6c1c);
    for(const {matrices,colors,key,lit} of groups.values()){
        const mat=lit?new T.MeshBasicMaterial({toneMapped:false}):new T.MeshLambertMaterial({vertexColors:key==='cedar',side:key==='cedar'?T.DoubleSide:T.FrontSide});
        const batch=new T.InstancedMesh(geom[key],mat,matrices.length);
        for(let i=0;i<matrices.length;i++){batch.setMatrixAt(i,matrices[i]);batch.setColorAt(i,colors[i])}
        batch.receiveShadow=key==='cube';batch.castShadow=key==='cube'&&!lit;
        batch.name='Shimla '+key;scene.add(batch);
    }
    return door;
}
export function village(scene){
    const rand=noise(41),disk=fadeTexture(),lamps=[];
    scene.fog=new T.FogExp2(0xc7bfc9,.032);
    const horizon=sky(scene,rand);
    const skyLight=new T.HemisphereLight(0xfff4f1,0xd5dcff,1.83);scene.add(skyLight);
    const sun=new T.DirectionalLight(0xffd5a1,2.18);
    sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
    Object.assign(sun.shadow.camera,{left:-5.4,right:5.4,top:5.4,bottom:-5.4,near:.5,far:27});
    sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.018;sun.shadow.bias=-.0003;
    scene.add(sun,sun.target);
    const front=new T.DirectionalLight(0xb0c7ff,.66);front.position.set(2,4,3);scene.add(front);
    const amber=new T.PointLight(0xff9e44,0,5.4,1.75);scene.add(amber);
    const porch=new T.PointLight(0xffb161,8,5.6,1.85);porch.position.set(base(END),hill(END)+2.06,-END+.44);scene.add(porch);
    function glow(x,y,z,size,a){
        lamps.push({x,y,z,size,a});
    }
    snowLane(scene,rand);
    const door=scenery(scene,rand,glow);
    const halos=[];
    for(let k=0;k<40;k++){
        const m=new T.SpriteMaterial({map:disk,color:0xffad4e,blending:T.AdditiveBlending,depthWrite:false,transparent:true,toneMapped:false});
        const halo=new T.Sprite(m);halo.renderOrder=4;scene.add(halo);halos.push(halo);
    }
    const flakes=new Float32Array(1550*3);for(let i=0;i<flakes.length;i+=3){
        flakes[i]=rand()*17-8.5;flakes[i+1]=rand()*9;flakes[i+2]=rand()*21-14;
    }
    const cloud=new T.BufferGeometry();cloud.setAttribute('position',new T.BufferAttribute(flakes,3));
    const dot=texture(32,(c,s)=>{c.fillStyle='#fff';c.beginPath();c.arc(16,16,12,0,2*pi);c.fill()});
    const snow=new T.Points(cloud,new T.PointsMaterial({map:dot,size:.029,sizeAttenuation:true,transparent:true,opacity:.78,depthWrite:false,color:0xfffaf8}));
    snow.frustumCulled=false;scene.add(snow);
    const tracking=V(0,0,0);
    return {disk,update(dt,p,camera,time,finish){
        horizon(camera);
        const x=base(p.s),h=hill(p.s);
        tracking.set(x,h,-p.s);
        sun.target.position.copy(tracking);sun.position.set(x-6,h+8,-p.s-6);
        const near=lamps.filter(l=>Math.abs(l.z+p.s)<16).sort((a,b)=>(a.z+p.s)**2-(b.z+p.s)**2);
        halos.forEach((obj,i)=>{
            const l=near[i];obj.visible=!!l;
            if(l){obj.position.set(l.x,l.y,l.z);obj.position.lerp(camera.position,.016);
                obj.scale.setScalar(l.size);obj.material.opacity=l.a*(.92+.08*sin(i+time*2));}
        });
        const post=near.filter(l=>l.size>1.8).sort((a,b)=>(a.x-camera.position.x)**2+(a.z+p.s)**2-((b.x-camera.position.x)**2+(b.z+p.s)**2))[0];
        if(post){amber.position.set(post.x,post.y-.15,post.z);amber.intensity=4;}
        snow.position.y=h;
        for(let i=0;i<flakes.length;i+=3){
            flakes[i]+=(.098+.15*sin(time*1.4+i))*dt;flakes[i+1]-=(.38+.1*(i%7))*dt;
            if(flakes[i+1]<0){flakes[i+1]=8.95;flakes[i]=x+rand()*17-8.5}
            if(flakes[i+2]+p.s>6)flakes[i+2]-=21;
            if(flakes[i+2]+p.s< -15)flakes[i+2]+=21;
        }
        cloud.attributes.position.needsUpdate=true;
        door.rotation.y=-1.46*smooth((p.s-40.6)/2.4+finish*.57);porch.intensity=8+finish*7;
    }};
}
