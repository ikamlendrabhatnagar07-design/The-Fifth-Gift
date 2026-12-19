import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const urls=import.meta.glob('./characters/*-animated.glb',{
    query:'?url',import:'default',eager:true
});

const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
const HOLD=2; // seconds of black after the last shot

export function createAffairMemory(renderer){
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    const world=new T.Scene();
    world.background=new T.Color(0x19171c);
    world.fog=new T.FogExp2(0x19171c,.035);

    const camera=new T.PerspectiveCamera(42,1,.01,80);
    const loader=new GLTFLoader();
    const target=new T.Vector3();

    world.add(new T.HemisphereLight(0xbcc9e2,0x554337,1.5));

    const key=new T.DirectionalLight(0xffd6af,1.6);
    key.position.set(3,5,4);
    key.castShadow=true;
    key.shadow.mapSize.set(2048,2048);
    key.shadow.camera.left=-5;key.shadow.camera.right=5;
    key.shadow.camera.top=5;key.shadow.camera.bottom=-5;
    key.shadow.bias=-.0004;
    world.add(key,key.target);

    const actors={};
    const lamps=[];
    let active=false,ready=false,finished=false;
    let time=0,shot=-1,loading=null,lastAspect=0;

    /* ---------- DOM layers ---------- */
    const layer=(css,z)=>{
        const d=document.createElement('div');
        d.style.cssText=`position:fixed;pointer-events:none;display:none;z-index:${z};${css}`;
        document.body.appendChild(d);
        return d;
    };

    const overlay=layer('inset:0;background:#000;','250');
    const vignette=layer(
        'inset:0;background:radial-gradient(ellipse at center,transparent 55%,rgba(0,0,0,.55) 100%);','251'
    );
    const barTop=layer('top:0;left:0;right:0;height:9%;background:#000;','252');
    const barBottom=layer('bottom:0;left:0;right:0;height:9%;background:#000;','252');
    const caption=layer(
        `bottom:12%;left:10%;width:80%;text-align:center;color:#eee4da;
         font:21px/1.4 Georgia,serif;letter-spacing:.02em;
         text-shadow:0 2px 8px black;opacity:0;`,'255'
    );
    const hint=layer(
        `bottom:3%;right:3%;color:#eee4da;opacity:.35;
         font:12px system-ui,sans-serif;letter-spacing:.08em;`,'255'
    );
    hint.textContent='ESC TO SKIP';
    const layers=[overlay,vignette,barTop,barBottom,caption,hint];

    /* ---------- audio ---------- */
    const music=new Audio(new URL(
        '../../web/assets/audio/bgm/sad.mp3',
        import.meta.url
    ).href);
    music.volume=0;
    music.loop=true;
    const MUSIC_VOL=.06;

    /* ---------- set dressing ---------- */
    const texCache={};
    const painters={
        wood(g,n){
            g.fillStyle='#c9b8a6';g.fillRect(0,0,n,n);
            const planks=4,ph=n/planks;
            for(let p=0;p<planks;p++){
                const y0=p*ph,v=175+Math.random()*50|0;
                g.fillStyle=`rgb(${v},${v-12},${v-26})`;g.fillRect(0,y0,n,ph);
                for(let i=0;i<50;i++){
                    const y=y0+Math.random()*ph;
                    g.strokeStyle=`rgba(60,35,20,${.05+Math.random()*.13})`;
                    g.lineWidth=.5+Math.random()*1.3;
                    g.beginPath();g.moveTo(0,y);
                    g.bezierCurveTo(n*.3,y+Math.random()*5-2.5,n*.6,y+Math.random()*5-2.5,n,y);
                    g.stroke();
                }
                g.fillStyle='rgba(20,10,5,.75)';
                g.fillRect(0,y0,n,2);
                g.fillRect(Math.random()*n,y0,2,ph);
            }
        },
        plaster(g,n){
            g.fillStyle='#d9d1c9';g.fillRect(0,0,n,n);
            for(let i=0;i<9;i++){
                const x=Math.random()*n,y=Math.random()*n,r=60+Math.random()*120;
                const gr=g.createRadialGradient(x,y,0,x,y,r);
                gr.addColorStop(0,'rgba(90,70,55,.10)');gr.addColorStop(1,'rgba(90,70,55,0)');
                g.fillStyle=gr;g.fillRect(0,0,n,n);
            }
            for(let x=0;x<n;x+=n/8){g.fillStyle='rgba(0,0,0,.05)';g.fillRect(x,0,n/16,n);}
            for(let i=0;i<4000;i++){
                const v=Math.random()*255|0;
                g.fillStyle=`rgba(${v},${v},${v},.05)`;
                g.fillRect(Math.random()*n,Math.random()*n,2,2);
            }
        },
        fabric(g,n){
            g.fillStyle='#d4d4d4';g.fillRect(0,0,n,n);
            for(let i=0;i<n;i+=3){
                g.fillStyle='rgba(0,0,0,.09)';g.fillRect(i,0,1,n);
                g.fillStyle='rgba(255,255,255,.07)';g.fillRect(0,i,n,1);
            }
            for(let i=0;i<1500;i++){
                const v=Math.random()*255|0;
                g.fillStyle=`rgba(${v},${v},${v},.05)`;
                g.fillRect(Math.random()*n,Math.random()*n,2,2);
            }
        },
        rug(g,n){
            g.fillStyle='#d8d8d8';g.fillRect(0,0,n,n);
            g.strokeStyle='rgba(60,30,25,.55)';
            for(const [i,w] of [[14,10],[36,3],[48,2]]){
                g.lineWidth=w;g.strokeRect(i,i,n-2*i,n-2*i);
            }
            g.lineWidth=3;
            for(let k=0;k<4;k++){
                const o=70+k*26,c=n/2;
                g.beginPath();g.moveTo(c,o);g.lineTo(n-o,c);g.lineTo(c,n-o);g.lineTo(o,c);g.closePath();g.stroke();
            }
            for(let i=0;i<4000;i++){
                const v=Math.random()*255|0;
                g.fillStyle=`rgba(${v},${v},${v},.08)`;
                g.fillRect(Math.random()*n,Math.random()*n,2,2);
            }
        }
    };
    function tex(kind,rx=1,ry=1){
        const key=kind+rx+'x'+ry;
        if(texCache[key])return texCache[key];
        const c=document.createElement('canvas');
        c.width=c.height=512;
        painters[kind](c.getContext('2d'),512);
        const t=new T.CanvasTexture(c);
        t.wrapS=t.wrapT=T.RepeatWrapping;
        t.repeat.set(rx,ry);
        t.colorSpace=T.SRGBColorSpace;
        t.anisotropy=8;
        return texCache[key]=t;
    }

    function box(w,h,d,x,y,z,color,parent=world,o={}){
        const m=new T.Mesh(
            new T.BoxGeometry(w,h,d),
            new T.MeshStandardMaterial({
                color,roughness:o.rough??.86,
                emissive:o.emissive??0x000000,
                emissiveIntensity:o.ei??1,
                map:o.map?tex(o.map,...(o.rep||[1,1])):null
            })
        );
        m.position.set(x,y,z);
        m.castShadow=true;m.receiveShadow=true;
        parent.add(m);
        return m;
    }

    function room(x,color){
        const g=new T.Group();
        g.position.x=x;
        world.add(g);

        // floor, planks, rug
        box(8,.12,7,0,-.06,0,0x6a5848,g,{map:'wood',rep:[3,3.5]});
        box(3.2,.02,2.4,-.6,.012,-.2,0x8a4a44,g,{rough:1,map:'rug'});

        // walls + baseboards
        box(8,3.5,.15,0,1.75,-2.7,color,g,{map:'plaster',rep:[2,1]});
        box(.15,3.5,7,-3.9,1.75,0,color,g,{map:'plaster',rep:[2,1]});
        box(8,.14,.05,0,.07,-2.6,0x2a211b,g);
        box(.05,.14,7,-3.8,.07,0,0x2a211b,g);

        // window: frame, glowing pane, mullions, curtains
        box(1.8,1.55,.06,1.5,1.95,-2.62,0x2b211b,g);
        box(1.6,1.35,.04,1.5,1.95,-2.58,0x101820,g,{emissive:0x2c4670,ei:1.6});
        box(.04,1.35,.05,1.5,1.95,-2.54,0x2b211b,g);
        box(1.6,.04,.05,1.5,1.95,-2.54,0x2b211b,g);
        box(.42,1.75,.12,.55,1.95,-2.5,0x7a4b46,g,{rough:1});
        box(.42,1.75,.12,2.45,1.95,-2.5,0x7a4b46,g,{rough:1});
        const moon=new T.SpotLight(0x7f9fe0,30,9,.8,.7);
        moon.position.set(1.5,2.1,-2.4);
        moon.target.position.set(.8,0,0);
        g.add(moon,moon.target);

        // picture frame
        box(.7,.5,.04,-1.5,2.1,-2.6,0x2a1f18,g);
        box(.6,.4,.03,-1.5,2.1,-2.57,0x8a7a68,g);

        // floor lamp
        box(.04,1.5,.04,-3.2,.75,-2.3,0x1c1613,g);
        const shade=new T.Mesh(
            new T.CylinderGeometry(.18,.26,.3,24,1,true),
            new T.MeshStandardMaterial({
                color:0xffd9a0,emissive:0xffc27a,emissiveIntensity:1.4,
                side:T.DoubleSide
            })
        );
        shade.position.set(-3.2,1.6,-2.3);
        g.add(shade);

        const lamp=new T.PointLight(0xffbf80,8,8);
        lamp.position.set(-3,1.6,-1.9);
        g.add(lamp);
        lamps.push({lamp,base:8,seed:Math.random()*10});

        return g;
    }

    const bedroom=room(0,0x615654);
    box(1.9,.45,2.2,-1,.25,-1.25,0x6a5040,bedroom,{map:'wood'});
    box(1.9,.18,2.2,-1,.56,-1.25,0xc4b8ae,bedroom,{map:'fabric',rep:[6,6],rough:1});
    box(1.9,.04,.8,-1,.66,-.65,0x7a4f56,bedroom,{map:'fabric',rep:[5,2],rough:1});
    box(1.9,.95,.08,-1,.95,-2.42,0x5a4232,bedroom,{map:'wood'});
    function puff(w,h,d,x,y,z,color,rep,rx=0,ry=0){
        const m=new T.Mesh(
            new RoundedBoxGeometry(w,h,d,5,Math.min(w,h,d)*.45),
            new T.MeshStandardMaterial({color,roughness:1,map:tex('fabric',...rep)})
        );
        m.position.set(x,y,z);
        m.rotation.set(rx,ry,0);
        m.castShadow=true;m.receiveShadow=true;
        bedroom.add(m);
    }
    puff(1.96,.14,1.3,-1,.72,-.8,0x8c93a6,[6,4]);
    puff(.62,.16,.4,-1.5,.82,-2.18,0xeee4d6,[2,1],.5,.05);
    puff(.62,.16,.4,-.5,.82,-2.18,0xeee4d6,[2,1],.5,-.05);

    const devRoom=room(12,0x454c55);
    box(1.6,.08,.65,-1,.85,-1.5,0x654e3d,devRoom);

    const cafe=room(24,0x776050);
    box(.85,.08,.85,0,.76,0,0x7a5238,cafe,{map:'wood'});
    box(.12,.72,.12,0,.36,0,0x382b23,cafe);

    // pendant lamp
    box(.01,1.3,.01,0,2.85,0,0x111111,cafe);
    const bulb=new T.Mesh(
        new T.SphereGeometry(.08,16,16),
        new T.MeshStandardMaterial({color:0xffe2b0,emissive:0xffc27a,emissiveIntensity:2})
    );
    bulb.position.set(0,2.2,0);
    cafe.add(bulb);

    function mug(x,z){
        const mat=new T.MeshStandardMaterial({color:0xe9ddcb,roughness:.5});
        const body=new T.Mesh(new T.CylinderGeometry(.05,.042,.09,24),mat);
        body.position.set(x,.845,z);
        const handle=new T.Mesh(new T.TorusGeometry(.03,.008,8,16),mat);
        handle.position.set(x+.055,.845,z);
        const coffee=new T.Mesh(
            new T.CircleGeometry(.044,24),
            new T.MeshStandardMaterial({color:0x2a1a12,roughness:.25})
        );
        coffee.rotation.x=-Math.PI/2;
        coffee.position.set(x,.888,z);
        for(const m of [body,handle]){m.castShadow=true;m.receiveShadow=true;}
        cafe.add(body,handle,coffee);
    }

    const chairs={};
    function makeChair(dir,x){
        const g=new T.Group();
        g.position.x=x;
        cafe.add(g);
        const wood={map:'wood'};
        box(.5,.07,.5,0,.45,0,0x7e563e,g,wood);
        box(.06,.62,.5,-dir*.24,.8,0,0x7e563e,g,wood);
        box(.44,.03,.44,0,.5,0,0x8a3a34,g,{map:'fabric',rep:[2,2],rough:1});
        for(const lx of [-.2,.2])for(const lz of [-.2,.2]){
            box(.05,.42,.05,lx,.21,lz,0x4a3224,g,wood);
        }
        return g;
    }
    chairs.avani=makeChair(1,-1.1);
    chairs.dev=makeChair(-1,1.1);
    for(const x of [-.8,.8])mug(x*.32,.1);

    /* ---------- dust motes ---------- */
    const DUST=160;
    const dustPos=new Float32Array(DUST*3);
    const dustSeed=new Float32Array(DUST);
    for(let i=0;i<DUST;i++){
        dustPos[i*3]=-4+Math.random()*32;
        dustPos[i*3+1]=Math.random()*3;
        dustPos[i*3+2]=-2+Math.random()*5;
        dustSeed[i]=Math.random()*Math.PI*2;
    }
    const dustGeo=new T.BufferGeometry();
    dustGeo.setAttribute('position',new T.BufferAttribute(dustPos,3));
    const dust=new T.Points(dustGeo,new T.PointsMaterial({
        color:0xffd9a8,size:.015,transparent:true,opacity:.5,
        depthWrite:false,fog:false
    }));
    world.add(dust);

    function updateDust(t){
        for(let i=0;i<DUST;i++){
            dustPos[i*3]+=Math.sin(t*.3+dustSeed[i])*.0006;
            dustPos[i*3+1]+=.0004+Math.cos(t*.2+dustSeed[i])*.0003;
            if(dustPos[i*3+1]>3)dustPos[i*3+1]=0;
        }
        dustGeo.attributes.position.needsUpdate=true;
    }

    /* ---------- characters ---------- */
    async function load(name){
        const gltf=await loader.loadAsync(
            urls['./characters/'+name+'-animated.glb']
        );

        const model=gltf.scene;
        model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
        const root=new T.Group();
        root.add(model);
        root.visible=false;
        world.add(root);

        const bounds=new T.Box3().setFromObject(model);
        model.scale.multiplyScalar(
            (name==='dev'?1.82:1.68)/
            bounds.getSize(new T.Vector3()).y
        );
        model.updateMatrixWorld(true);
        bounds.setFromObject(model);
        model.position.y-=bounds.min.y;

        const mixer=new T.AnimationMixer(model);
        const actions={};
        for(const clip of gltf.animations){
            actions[clip.name]=mixer.clipAction(clip);
        }

        const phone=new T.Mesh(
            new T.BoxGeometry(.065,.135,.009),
            new T.MeshStandardMaterial({
                color:0x17171b,roughness:.3,
                emissive:0x2a3a5a,emissiveIntensity:.6
            })
        );
        phone.add(new T.PointLight(0x8fb4ff,.5,1.4));
        phone.visible=false;

        const hand=model.getObjectByName('mixamorigRightHand');
        if(hand){
            hand.add(phone);
            phone.position.set(0,.065,0);
        }

        const bone=n=>model.getObjectByName('mixamorig'+n);
        actors[name]={root,model,mixer,actions,phone,current:null,
            head:bone('Head'),neck:bone('Neck'),spine:bone('Spine1')};
    }

    function pose(name,clip,x,y,z,yaw,phone=false){
        const a=actors[name];
        if(!a)return;

        a.root.visible=true;
        a.root.position.set(x,y,z);
        a.root.rotation.y=yaw;
        a.phone.visible=phone;

        const action=a.actions[clip];
        if(!action){
            console.warn(`Affair memory: missing clip "${clip}" on ${name}`);
            return;
        }
        if(action!==a.current){
            a.mixer.stopAllAction();
            action.reset().play();
            a.current=action;
        }
    }

    /* ---------- shots ---------- */
    // dolly: fraction of the way the camera pushes toward `look`
    // flip a sign here if someone leans the wrong way
    const KISS={avani:{pitch:-.30,roll:.14,spine:-.05},dev:{pitch:.34,roll:-.14,spine:.14}};
    const leanBases=new Map();

    function restoreLean(){
        for(const [bone,q] of leanBases){
            bone.quaternion.copy(q);
        }
        leanBases.clear();
    }

    function lean(a,c,k){
        for(const bone of [a?.spine,a?.neck,a?.head]){
            if(bone)leanBases.set(bone,bone.quaternion.clone());
        }

        if(!a)return;
        if(a.spine)a.spine.rotateX(c.spine*k);
        if(a.neck)a.neck.rotateX(c.pitch*.4*k);
        if(a.head){a.head.rotateX(c.pitch*.6*k);a.head.rotateZ(c.roll*k);}
    }
    const SEAT_TOP=.515,CAFE_X=24;
    const _v=new T.Vector3();
    function seat(name,dir){
        const a=actors[name];
        if(!a)return;
        const hips=a.model.getObjectByName('mixamorigHips');
        a.mixer.update(0);
        a.root.updateMatrixWorld(true);
        hips.getWorldPosition(_v);
        a.root.position.y+=(SEAT_TOP+.09)-_v.y; // .09 = pelvis centre above seat
        a.root.updateMatrixWorld(true);
        hips.getWorldPosition(_v);
        chairs[name].position.set(_v.x-CAFE_X,0,_v.z);
    }

    // kiss: tune these two if lips are off
    const KISS_GAP=.19;  // head-to-head distance (bigger = further apart)
    const KISS_DY=.03;   // dev's head height above hers
    const kiss={La:0,Ld:0};
    const _pa=new T.Vector3(),_pd=new T.Vector3();
    const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
    function bend(a,spine,pitch,roll){
        lean(a,{spine,pitch,roll},1);
    }
    function kissUpdate(age){
        const A=actors.avani,D=actors.dev;
        const k=smooth(age/5);

        A.root.position.set(23.7+.12*k,.095*k,1.3);
        D.root.position.set(24.3-.12*k,-.015*k,1.3);

        lean(A,{spine:0,pitch:-.22,roll:.23},k);
        lean(D,{spine:.025,pitch:.12,roll:-.18},k);

        // Over Dev's shoulder, focused on Avani.
        camera.position.set(
            25.1-.12*k,
            1.67,
            1.95-.15*k
        );
        camera.lookAt(23.85,1.53,1.3);

        // Fade before visible mesh intersection.
        overlay.style.opacity=Math.max(
            Number(overlay.style.opacity)||0,
            smooth((age-6.5)/1.8)
        );
    }

    function sitPose(age){
        const k=smooth(age/2.5);
        lean(actors.avani,{spine:.02,pitch:-.12,roll:0},k);
        lean(actors.dev,{spine:.10,pitch:-.35,roll:0},k);
    }
    const SIT_Y=.31; // raise/lower if they float or sink in the chair
    const shots=[
        {
            start:0,end:6,dolly:.10,
            text:'Avani: Hey, Dev. Are you busy?',
            eye:[2.1,1.65,2.6],look:[0,1.35,0],
            setup(){pose('avani','Idle Talking Phone',0,0,0,0,true);}
        },
        {
            start:6,end:12,dolly:.10,
            text:"Dev: No, not really. What's up?",
            eye:[14.1,1.7,2.8],look:[12,1.4,0],
            setup(){pose('dev','Idle Talking Phone',12,0,0,0,true);}
        },
        {
            start:12,end:19,dolly:.14,
            text:'The calls became longer. More frequent.',
            eye:[1.7,1.55,2.2],look:[0,1.35,0],
            setup(){pose('avani','Idle Talking Phone',0,0,0,.2,true);}
        },
        {
            start:19,end:27,dolly:.06,
            text:'Dev: We should do this more often.',
            eye:[24,1.65,2.8],look:[24,1.1,0],
            setup(){
                pose('avani','Sitting Talking',23.1,SIT_Y,0,Math.PI/2);
                pose('dev','Sitting Nodding',24.9,SIT_Y,0,-Math.PI/2);
                seat('avani',1);seat('dev',-1);
            },
            update(age){sitPose(age);}
        },
        {
            start:27,end:34,dolly:.10,
            text:'Avani: I would like that.',
            eye:[25.6,1.45,1.9],look:[24,1.2,0],
            setup(){
                pose('avani','Sitting Talking',23.1,SIT_Y,0,Math.PI/2);
                pose('dev','Sitting Idle',24.9,SIT_Y,0,-Math.PI/2);
                seat('avani',1);seat('dev',-1);
            },
            update(age){sitPose(age);}
        },
        {
            start:34,end:44,dolly:.30,
            text:'',
            eye:[24.15,1.58,2.65],look:[24,1.55,1.3],
            setup(){
                kiss.La=0;kiss.Ld=0;
                pose('avani','Standing 04',23.7,0,1.3,Math.PI/2);
                pose('dev','Standing 02',24.3,0,1.3,-Math.PI/2);
            },
            update(age){kissUpdate(age);}
        }
    ];

    const TOTAL=shots[shots.length-1].end+HOLD;

    /* ---------- lifecycle ---------- */
    function finish(){
        if(finished)return;
        finished=true;
        overlay.style.opacity=1;
        caption.style.opacity=0;
        hint.style.display='none';
        music.pause();
        music.currentTime=0;
        window.removeEventListener('keydown',onKey);
        window.dispatchEvent(new Event('affair-memory-complete'));
    }

    function onKey(e){
        if(e.key==='Escape'||e.key===' '||e.key==='Enter'){
            e.preventDefault();
            finish();
        }
    }

    async function begin(){
        if(active)return;
        active=true;
        finished=false;
        ready=false;
        shot=-1;
        time=0;

        layers.forEach(l=>l.style.display='block');
        overlay.style.opacity=1;
        caption.style.opacity=1;
        caption.textContent='Loading…';
        window.addEventListener('keydown',onKey);

        try{
            loading=loading||Promise.all([load('avani'),load('dev')]);
            await loading;
            ready=true;
            if(import.meta.env.DEV &&
                new URLSearchParams(location.search).has('kiss')){
                time=34;
            }
            caption.textContent='';
            music.currentTime=0;
            music.play().catch(()=>{});
        }catch(e){
            console.error('Affair memory:',e);
            loading=null;
            caption.textContent='Memory failed to load.';
            setTimeout(finish,1800);
        }
    }

    function render(dt){
        if(!active||!ready||finished)return;

        dt=Math.min(dt,.1); // tab-switch spikes shouldn't skip shots
        time+=dt;

        // music fade
        const fadeIn=Math.min(1,time/2);
        const fadeOut=Math.min(1,Math.max(0,(TOTAL-time)/2));
        music.volume=MUSIC_VOL*Math.min(fadeIn,fadeOut);

        const index=shots.findIndex(s=>time>=s.start&&time<s.end);

        if(index<0){
            overlay.style.opacity=1;
            caption.style.opacity=0;
            if(time>=TOTAL)finish();
            return;
        }

        const s=shots[index];

        if(index!==shot){
            shot=index;
            for(const a of Object.values(actors))a.root.visible=false;
            s.setup();
            key.position.set(s.look[0]+3,5,4);
            key.target.position.set(s.look[0],0,0);
            caption.textContent=s.text;
        }

        restoreLean();
        for(const a of Object.values(actors))a.mixer.update(dt);

        const age=time-s.start;
        const remaining=s.end-time;
        const dur=s.end-s.start;

        // eased push-in with a faint handheld sway
        const p=smooth(age/dur)*s.dolly;
        camera.position.set(
            s.eye[0]+(s.look[0]-s.eye[0])*p+Math.sin(time*.45)*.025,
            s.eye[1]+(s.look[1]-s.eye[1])*p+Math.sin(time*.31)*.012,
            s.eye[2]+(s.look[2]-s.eye[2])*p
        );
        target.set(...s.look);
        camera.lookAt(target);

        const aspect=renderer.domElement.clientWidth/
            Math.max(1,renderer.domElement.clientHeight);
        if(aspect!==lastAspect){
            lastAspect=aspect;
            camera.aspect=aspect;
            camera.updateProjectionMatrix();
        }

        // fades
        overlay.style.opacity=Math.max(0,1-age/.9,1-remaining/.9);
        caption.style.opacity=s.text
            ? Math.min(1,age/.7,remaining/.7)
            : 0;

        // lamp flicker + dust
        for(const l of lamps){
            l.lamp.intensity=l.base*(
                1+Math.sin(time*3+l.seed)*.025+Math.sin(time*7.3+l.seed)*.015
            );
        }
        updateDust(time);

        if(s.update)s.update(age);

        renderer.render(world,camera);
    }

    return {begin,render,skip:finish,get active(){return active;}};
}
