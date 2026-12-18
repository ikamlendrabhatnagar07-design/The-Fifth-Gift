import * as T from 'three';
const v=(...a)=>new T.Vector3(...a);
export function terrace(w,texture,rand){
    w.background=new T.Color(0x9daebf);
    w.fog=new T.FogExp2(0x8795ac,.075);
    const key=(color,power,...xyz)=>{const l=new T.DirectionalLight(color,power);l.position.set(...xyz);w.add(l)};
    w.add(new T.HemisphereLight(0xffeadd,0xb2abaf,1.38));
    key(0xffd5ab,1.6,1,2,2);key(0xb5d5ff,.85,-2,1,1);
    key(0xffb869,1.8,-2,1,-2);key(0xffc88d,1.45,2,1,-2);
    const cube=new T.BoxGeometry(),round=new T.SphereGeometry(.5,16,10),pine=new T.ConeGeometry(.5,1,10);
    const batches=new Map(),opaque=new T.MeshStandardMaterial(),lit=new T.MeshBasicMaterial({toneMapped:false});
    function form(g,c,x,y,z,a,b,d,group=null,bright=false,rz=0){
        const m=bright?lit:opaque;
        const o=new T.Object3D();o.position.set(x,y,z);o.scale.set(a,b,d);o.rotation.z=rz;o.updateMatrix();
        if(group){
            const p=new T.Mesh(g,m.clone());p.material.color.set(c);p.applyMatrix4(o.matrix);group.add(p);return p;
        }
        const id=g.uuid+m.uuid;
        if(!batches.has(id))batches.set(id,{g,m,items:[]});
        batches.get(id).items.push([o.matrix,new T.Color(c)]);
    }
    const box=(...a)=>form(cube,...a),orb=(...a)=>form(round,...a);
    const iron=0x28363a,cedar=0x653c2d;
    box(0x907869,0,-.82,0,6,.09,5);
    box(0x42302a,0,-.397,.078,.105,.76,.105);
    for(const s of [-1,1]){
        box(cedar,s*.635,-.29,.02,.43,.06,.44);
        for(const k of [-1,1]){
            box(cedar,s*.826,-.33,.02+k*.18,.034,.89,.035);
            box(cedar,s*.461,-.54,.02+k*.18,.036,.47,.035);
        }
        for(let j=0;j<4;j++)box(cedar,s*.84,.12-j*.086,.02,.035,.068,.42);
    }
    // Road below the terrace, wrought iron balustrade and hillside shop fronts.
    box(0x494853,0,-1.26,-6,54,.15,12);
    for(let i=-25;i<=25;i++)box(iron,i*.11,-.32,-1.91,.014,.91,.014);
    box(cedar,0,.14,-1.91,6,.055,.055);
    const glowMap=texture(128,128,c=>{
        const g=c.createRadialGradient(64,64,0,64,64,64);
        for(const [r,a] of [[0,1],[.11,.98],[.17,.48],[.36,.16],[1,0]])g.addColorStop(r,'rgba(255,225,157,'+a+')');
        c.fillStyle=g;c.fillRect(0,0,128,128);
    });
    const glow=new T.SpriteMaterial({map:glowMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
    const dots=[];
    function bulb(x,y,z,size){
        const p=new T.Sprite(glow.clone());p.position.set(x,y,z);p.material.opacity=.52+.46*rand();
        p.scale.setScalar(size);dots.push([p,y,size,rand()*6]);w.add(p);
        orb(0xffe7ad,x,y,z,size*.108,size*.14,size*.108,null,true);
    }
    for(const x of [-2.15,2.35]){
        box(iron,x,.14,-3.1,.076,2.67,.076);
        box(iron,x,1.58,-3.1,.33,.06,.33);
        form(pine,iron,x,1.96,-3.1,.52,.29,.52);
        box(0xffdf9a,x,1.7,-3.1,.238,.31,.238,null,true);bulb(x,1.72,-2.96,1.38);
    }
    for(let j=0;j<3;j++){
        const path=[];
        for(let i=0;i<22;i++){
            const x=-5+i*.48,y=1.2+.48*j-.6*Math.sin(i*Math.PI/21),z=-2.5-j*1.65;
            path.push(v(x,y,z));bulb(x,y-.06,z,.22+.33*rand());
        }
        w.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path),48,.005,5),new T.MeshBasicMaterial({color:iron})));
    }
    for(let i=-9;i<=9;i++){
        const x=i*3.5,h=3+rand()*4,z=-10-rand()*2;
        box([0x99644d,0x8c7368,0x8c9076,0x968365][Math.abs(i)%4],x,h/2-1.2,z,3.43,h,3);
        for(const k of [-1,1])box(iron,x+k*.91,h-.88,z,2.28,.18,3.5,null,false,-k*.43);
        for(let j=0;j<h-1;j+=1.5)for(let k=-1;k<2;k++){
            box(iron,x+k,-.13+j,z+1.5,.74,1.14,.12);
            box(rand()<.5?0xffc983:0x324058,x+k,-.13+j,z+1.57,.62,.97,.02,null,true);
            box(iron,x+k,-.13+j,z+1.6,.026,1,.02);
        }
        box(0x833f2e,x,.59,z+1.95,3.4,.27,1);
        form(pine,0x465968,x,0,-23,13,9+rand()*9,12);
    }
    for(const s of [-1,1])for(let i=0;i<8;i++){
        const z=i*3-12;
        box(0x9a7662,s*9,1,z,3,5,2.99);
        for(let k=0;k<2;k++)box(rand()<.58?0xffbf70:0x293342,s*7.48,.38+k*1.6,z,.05,1,1.55,null,true);
        if(i%2)bulb(s*5,.8,z,.75);
    }
    for(let i=0;i<18;i++){
        const x=(i%2?1:-1)*(2.8+rand()*8),z=rand()*9-8;
        box(0x453c34,x,.54,z,.18,3.65,.18);
        for(let k=0;k<6;k++)form(pine,[0x314f46,0x293e34,0x455b42][k%3],x,1.1+.46*k,z,2.48-.27*k,2.36,2.48-.27*k);
    }
    for(const [x,title,sub] of [[-3.5,'देवदार','HILL BOOKS'],[0,'चाय घर','TEA  •  COFFEE'],[3.5,'डाक घर','POST OFFICE']]){
        const sign=texture(512,160,c=>{
            c.fillStyle='#273830';c.fillRect(0,0,512,160);
            c.strokeStyle='#bca478';c.lineWidth=5;c.strokeRect(6,6,500,148);
            c.fillStyle='#ffdaa0';c.textAlign='center';c.font='bold 62px sans-serif';c.fillText(title,256,79);
            c.font='30px serif';c.fillText(sub,256,132);
        });
        const plaque=new T.Mesh(new T.PlaneGeometry(2.7,.84),new T.MeshBasicMaterial({map:sign}));
        plaque.position.set(x,1.26,-7.44);w.add(plaque);
        box(0x4d3833,x,.64,-7.66,3.08,.19,.64);
    }
    const moves=[];
    for(let j=0;j<5;j++){
        const g=new T.Group();w.add(g);
        const color=[0xb76946,0x3a4e63,0x9e978c,0x654458,0x394341][j];
        orb(color,0,1,0,.42,.78,.34,g);
        orb(0x754c39,0,1.49,0,.245,.307,.246,g);orb(iron,0,1.57,0,.26,.2,.26,g);
        const legs=[-1,1].map(k=>box(iron,0,.43,k*.093,.118,.84,.141,g));
        moves.push(t=>{
            const x=(j*5+t*(1+j*.084))%24-12;
            g.position.set(j%2?x:-x,-1.18,-7.5+j*.13);
            legs.forEach((l,k)=>{l.rotation.z=(k?1:-1)*.39*Math.sin(t*5+j);l.position.x=.4*Math.sin(l.rotation.z)});
        });
    }
    for(const s of [-1,1]){
        const g=new T.Group();w.add(g);
        box(s>0?0xbcc1b9:0x763f38,0,.51,0,3.56,.59,1.51,g);
        box(0x35444e,-.14,.97,0,2.16,.53,1.42,g);
        box(0x718389,-.14,1.26,0,2.2,.08,1.52,g);
        for(const k of [-1,1]){
            orb(0x22252a,k*1.14,.285,.72,.59,.59,.18,g);
            box(0xffefa6,s*1.79,.55,k*.53,.06,.18,.29,g,true);
        }
        moves.push(t=>g.position.set(s*((t*3.55+(s>0?5:29))%51-25),-1.17,s>0?-4.5:-6.41));
    }
    for(const {g,m,items} of batches.values()){
        const o=new T.InstancedMesh(g,m,items.length);
        items.forEach(([matrix,color],i)=>{o.setMatrixAt(i,matrix);o.setColorAt(i,color)});w.add(o);
    }
    return time=>{
        for(const f of moves)f(time);
        for(const [p,y,size,phase] of dots){p.position.y=y+.009*Math.sin(.43*time+phase);p.scale.setScalar(size*(1+.035*Math.cos(time*.53+phase)))}
    };
}
