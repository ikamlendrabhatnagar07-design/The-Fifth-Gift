import { avaniLine, watchAvani, watchAvaniOnce, avaniStep, avaniBusy } from './avani-voice.js';
import { taraLine, taraBusy, stopTara, pauseTara } from './tara-voice.js';
import {castCafe} from './cafe-actors.js';
import {terrace} from './cafe-terrace.js';
import {createLens,compose} from './cafe-lens.js';
import {afterDinner} from './cafe-return.js';
import * as T from 'three';

const V=(...p)=>new T.Vector3(...p);
const ease=x=>{x=T.MathUtils.clamp(x,0,1);return x*x*(3-2*x)};
const mix=T.MathUtils.lerp;
function cafe(){
    let seed=476;
    const rand=()=>((seed=16807*seed%2147483647)/2147483647);
    const world=new T.Scene();
    const mat=(color,opts={})=>new T.MeshStandardMaterial({color,...opts});
    function mesh(geo,m,x,y,z,parent=world){
        const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);return o;
    }
    function texture(w,h,paint){
        const c=document.createElement('canvas');c.width=w;c.height=h;
        paint(c.getContext('2d'),w,h);
        const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
    }
    world.userData.street=terrace(world,texture,rand);
    const tableMap=texture(1024,1024,(c,w,h)=>{
        c.fillStyle='#795040';c.fillRect(0,0,w,h);
        for(let j=0;j<5000;j++){
            c.lineWidth=rand()*3;c.strokeStyle=rand()<.5?'#2918111c':'#edac7217';
            const y=rand()*h;
            c.beginPath();c.moveTo(0,y);c.bezierCurveTo(330,y-14,710,y+18,w,y+rand()*6);c.stroke();
        }
        for(let i=1;i<7;i++){c.fillStyle='#281916';c.fillRect(0,i*h/7,1024,2)}
    });
    mesh(new T.CylinderGeometry(.445,.445,.035,96),mat('white',{map:tableMap}),0,-.018,.078);
    const china=mat(0xe9eadc,{roughness:.28}),gold=mat(0xcb9543,{metalness:.32,roughness:.25});
    function lathe(points,m,x,y,z){
        return mesh(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),96),m,x,y,z);
    }
    const shade=texture(128,128,c=>{
        const g=c.createRadialGradient(64,64,0,64,64,64);
        g.addColorStop(0,'#170c07ee');g.addColorStop(.62,'#1d100ab0');g.addColorStop(1,'#24120b00');
        c.fillStyle=g;c.fillRect(0,0,128,128);
    });
    function shadow(x,y,z,w,h){
        const o=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),x,y,z);
        o.rotation.x=-Math.PI/2;return o;
    }
    function ring(r,t,m,x,y,z){
        const o=mesh(new T.TorusGeometry(r,t,8,96),m,x,y,z);o.rotation.x=Math.PI/2;return o;
    }
    function plate(x,z,r){
        shadow(x+.009,.0002,z+.009,r*2.45,r*2.35);
        lathe([[0,.001],[r*.61,.001],[r,.013],[r,.016],[r*.97,.017],[r*.71,.008],[r*.6,.006],[0,.006]],china,x,0,z);
        ring(r*.98,.001,gold,x,.017,z);ring(r*.85,.00048,gold,x,.013,z);
    }
    plate(0,0,.128);
    const cup=mat(0x30575b,{roughness:.3});
    for(const [x,z] of [[-.105,-.187],[.127,.186]]){
        plate(x,z,.079);
        lathe([[0,0],[.027,0],[.039,.03],[.043,.066],[.04,.066],[.037,.045],[0,.045]],cup,x,.007,z);
        ring(.042,.0013,gold,x,.073,z);
        mesh(new T.CylinderGeometry(.041,.041,.001,64),mat(0x452011),x,.067,z);
        ring(.039,.0014,mat(0xc39360),x,.068,z);
        mesh(new T.TorusGeometry(.021,.004,10,40),cup,x+Math.sign(x)*.044,.042,z);
    }
    const silver=mat(0xd4cdc3,{roughness:.26,metalness:.25});
    const fork=new T.Group();world.add(fork);fork.position.set(.147,.005,.047);fork.rotation.y=-.19;
    function prong(w,l,z){mesh(new T.BoxGeometry(w,.002,l),silver,0,0,z,fork)}
    prong(.011,.119,.022);prong(.021,.019,-.044);
    for(let i=0;i<4;i++)mesh(new T.BoxGeometry(.0027,.002,.029),silver,(i-1.5)*.006,0,-.068,fork);
    const crumbs=texture(512,512,(c,w,h)=>{
        c.fillStyle='#eab571';c.fillRect(0,0,w,h);
        for(let j=0;j<38000;j++){
            c.fillStyle=rand()<.55?'#87492366':'#fff7bf77';c.beginPath();
            c.arc(rand()*w,rand()*h,rand()*2.7,0,7);c.fill();
        }
    });
    const sponge=mat(0xffffff,{map:crumbs,bumpMap:crumbs,bumpScale:.0016});
    const cream=mat(0xffedce),jam=mat(0x962038,{roughness:.27});
    const slice=new T.Group();world.add(slice);slice.position.set(-.065,.006,.019);slice.rotation.y=.22;
    const sh=shadow(0,.0065,.01,.2,.123);sh.rotation.z=.2;
    let y=0;
    function layer(h,m){
        const outline=new T.Shape();
        outline.moveTo(0,0);outline.lineTo(.12,-.046);outline.quadraticCurveTo(.148,0,.12,.046);outline.closePath();
        const g=new T.ExtrudeGeometry(outline,{depth:h,bevelEnabled:false,curveSegments:24});
        const pos=g.attributes.position,uv=g.attributes.uv;
        for(let i=0;i<pos.count;i++){
            const x=pos.getX(i),v=pos.getY(i),z=pos.getZ(i);
            uv.setXY(i,(x+.31*v)*7,(z+y+v*.04)*10);
        }
        const o=mesh(g,m,0,y,0,slice);o.rotation.x=-Math.PI/2;y+=h;
    }
    for(let i=0;i<3;i++){
        layer(.016,sponge);if(i<2)layer(.003,jam);layer(.006,cream);
    }
    const ball=new T.SphereGeometry(1,18,12);
    function dot(x,y,z,r,m,parent=slice){
        const o=mesh(ball,m,x,y,z,parent);o.scale.setScalar(r);return o;
    }
    for(let i=0;i<18;i++){
        const a=i*.115-1;
        dot(.103+.021*Math.cos(a),y,.042*Math.sin(a),.007,cream);
    }
    const berry=mat(0x9a1023,{roughness:.42}),blue=mat(0x25213d);
    for(const [x,z] of [[.077,.009],[.104,-.016],[.108,.022]]){
        for(let row=0;row<5;row++)for(let i=0;i<10;i++){
            const a=(i+row*.45)*.628,r=.0095-row*.0014;
            dot(x+r*Math.cos(a),y+.003+row*.004,z+r*Math.sin(a),.0038,berry);
        }
    }
    for(const [x,z] of [[.056,-.006],[.085,-.013],[.111,.001],[.09,.024]]){
        dot(x,y+.008,z,.009,blue);dot(x,y+.016,z,.0025,mat(0x121126));
    }
    const leaf=mat(0x44762b);
    for(let i=0;i<3;i++){
        const o=dot(.094,y+.021,.004,.01,leaf);o.scale.set(.005,.0014,.015);o.rotation.set(.51,i*1.8,.24,'YXZ');
    }
    for(let i=0;i<44;i++)dot(rand()*.116-.077,.008,.03+rand()*.045,.0004+rand()*.0014,sponge,world);
    world.userData.fork=fork;
    return world;
}

const chatter=import.meta.glob('../../web/assets/audio/sfx/group-chatter.mp3',{eager:true,query:'?url',import:'default'});
export function createCakeMemory({scene,camera,renderer,opening,sound,player,preview,cast}){
    const talk=conversation();
    let actors,loading,loadError,glass,dinner,titleSet=false,leaving=0,answers=null,clock=0;
    const view=new T.PerspectiveCamera(37,1,.005,150),focus=V(),dir=V();
    const lens=renderer.domElement, wash=document.createElement('div');
    wash.style.cssText='position:fixed;inset:0;background:#fff1da;pointer-events:none;z-index:500;opacity:0';
    document.body.append(wash);
    const date=document.createElement('div');
    date.style.cssText='position:fixed;bottom:9%;left:7%;color:#fff9ed;text-shadow:0 2px 9px #160c05;font:italic clamp(20px,2.2vw,38px) Georgia,serif;z-index:501;pointer-events:none;opacity:0';
    date.innerHTML='<span style="font:11px system-ui;letter-spacing:4px;display:block;margin-bottom:8px">THREE MONTHS BEFORE TARA’S DISAPPEARANCE</span>18 September 2025';
    document.body.append(date);
    let cafeSet,active=false,t=0,diameter=.46,ctx,amb,noise,road,room,finished=false;
    const url=Object.values(chatter)[0];
    function prime(){
        if(url&&!amb){amb=new Audio(url);amb.loop=true;amb.volume=0;amb.play().catch(()=>{});}
        const ear=camera.children.find(o=>o.isAudioListener||o.type==='AudioListener'||o.context&&o.getInput);
        if(!ear||ctx)return;
        ctx=ear.context;
        room=ctx.createGain();room.gain.value=0;room.connect(ear.getInput());
        const buf=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),data=buf.getChannelData(0);
        for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
        noise=ctx.createBufferSource();noise.buffer=buf;noise.loop=true;
        road=ctx.createBiquadFilter();road.frequency.value=310;
        noise.connect(road).connect(room);noise.start();
    }
    function clink(final=false){
        if(!ctx)return;
        for(const f of [1250,2690,3560]){
            const o=ctx.createOscillator(),g=ctx.createGain(),s=ctx.currentTime;
            o.frequency.value=f;
            g.gain.setValueAtTime(final?.022:.009,s);g.gain.exponentialRampToValueAtTime(.00001,s+(final?1.35:.55));
            o.connect(g).connect(ctx.destination);o.start();o.stop(s+1.4);
        }
    }
    function preload(){
        cafeSet??=cafe();
        loading??=castCafe(cafeSet).then(pair=>{actors=pair}).catch(error=>{
            console.warn('Adult rig unavailable. Using the table camera.',error);
            actors=[];return;

        });
    }
    function begin(){
        if(active)return;
        date.hidden=false;date.style.opacity=0;
        prime();cafeSet??=cafe();
        wash.style.background="#fff1da";wash.style.transition="none";finished=false;active=true;t=preview&&new URLSearchParams(location.search).has("cafe")?12:0;leaving=0;answers=null;talk.reset();
        if(preview && new URLSearchParams(location.search).has('afterCake')){
            leaving=3.13; answers=[];
        }
        glass??=createLens(renderer);clock=0;
        preload();
        const cake=scene.getObjectByName('Christmas cake');
        if(preview&&cake){
            scene.add(cake);cake.position.set(-3.45,.78,1.65);cake.rotation.set(0,0,0);cake.visible=true;
        }
        focus.set(-3.45,.85,1.65);
        if(cake){
            const bounds=new T.Box3().setFromObject(cake);
            if(!bounds.isEmpty()){
                bounds.getCenter(focus);
                const size=bounds.getSize(V());diameter=Math.max(.18,size.x,size.z);
            }
        }
        dir.subVectors(camera.position,focus);dir.y=0;
        if(preview||dir.lengthSq()<.01)dir.set(-1,0,.5);
        dir.normalize();
        player.resetMovement();player.controls.enabled=false;
        for(const id of ['objective','interaction','crosshair'])document.getElementById(id).hidden=true;
    }
    window.addEventListener('keydown',e=>{
        if(!active)return;
        if(!player.controls.isLocked)return;
        if(leaving||!actors){if(e.code!=='Escape'){e.preventDefault();e.stopImmediatePropagation()}return;}
        if(preview&&e.code==='KeyR'&&!e.repeat){t=0;finished=false;talk.reset();glass.reset();}
        if(t>=12&&!e.repeat){
            answers=talk.input(e.code);
            if(answers)leaving=.001;
        }
        if(/^(Digit[123]|Numpad[123]|Enter)$/.test(e.code)){e.preventDefault();e.stopImmediatePropagation();return}
        if(['Tab','Space','KeyE','KeyF','KeyV','KeyR'].includes(e.code)){
            e.preventDefault();e.stopImmediatePropagation();
        }
    },true);
    function render(dt){
        if(!active)return;
        const running=player.controls.isLocked&&!document.hidden;
        pauseTara('cafe', !running);
        if(amb&&amb.paused===running){if(running)amb.play().catch(()=>{});else amb.pause()}
        if(!running){talk.panel.hidden=true;if(amb)amb.pause();if(room)room.gain.value=0;sound.setCabinLevel(0);date.style.opacity=wash.style.opacity=0;return}
        clock+=Math.min(dt,.1);
        dt=Math.min(dt,.1);
        if(!actors){
            sound.setCabinLevel(0);sound.setMemoryMix(0);opening.setMemoryMix(0);
            if(amb)amb.volume=0;
            date.style.opacity=1;
            date.textContent=loadError||'Preparing the café…';
            return;
        }
        if(!titleSet){
            date.innerHTML='<span style="font:11px system-ui;letter-spacing:3px;display:block;margin-bottom:8px">THREE MONTHS BEFORE TARA’S DISAPPEARANCE</span>18 September 2025';
            titleSet=true;
        }
        view.aspect=camera.aspect;
        if(leaving){
            date.hidden=true;date.style.opacity=0;
            const last=leaving;leaving += avaniStep('cafe', leaving, dt, [15.5]);
            const fade=ease((leaving-2.5)/1.24);
            if(amb)amb.volume=.145*(1-fade);
            if(room)room.gain.value=0;
            if(last<3.02&&leaving>=3.02)clink(true);
            wash.style.background='#281e1b';
            wash.style.opacity=Math.sin(fade*Math.PI)**2;
            if(leaving<3.12){
                compose(cafeSet,view,glass,actors,talk,dt,clock,t,leaving);
            }else{
                dinner??=afterDinner(scene,scene.getObjectByName('Christmas cake'),cast,camera,preview);
                const u=ease((leaving-3.3)/2.4),look=ease((leaving-5.2)/2.7);
                const goal=dinner.center.clone().add(V(0,.08,0));
                const start=goal.clone().add(V(-.53,.34,.11));
                view.position.copy(start).lerp(dinner.eye,u);
                const a=goal.sub(view.position).normalize();
                const isha=cast?.characters?.isha;
                const face=isha?.getObjectByName('mixamorigHead');
                const speaking=leaving>=8.3 && leaving<12.75;
                if(last<8.3 && leaving>=8.3)cast?.playIsha?.('Sitting Talking');
                if(last<12.75 && leaving>=12.75)cast?.playIsha?.('Sitting Idle 02');
                cast?.update?.(dt,true);
                const target=dinner.destination();
                if(isha){
                    const ishaFace=face?face.getWorldPosition(V()).add(V(0,.06,0)):isha.getWorldPosition(V()).add(V(0,1.19,0));
                    target.lerp(ishaFace,ease((leaving-8.12)/1.35));
                }
                const b=target.sub(view.position).normalize();
                const answer=leaving>=13 && leaving<15.5;
                talk.panel.hidden=!(speaking||answer);
                if(!talk.panel.hidden){
                    const text=speaking?'Avani, you look tired. Go get some rest. I’ll clear the table.':'Yeah… I think I will.';
                    if(talk.panel.dataset.returnLine!==text){
                        talk.panel.dataset.returnLine=text;
                        talk.panel.innerHTML='<div style="font:12px system-ui;letter-spacing:4px;color:#dfba86;margin-bottom:9px">'+(speaking?'ISHA':'AVANI')+'</div>'+text;
                        avaniLine('cafe',speaking?'Isha':'Avani',text);
                    }
                }
                view.quaternion.setFromUnitVectors(V(0,0,-1),a);
                view.lookAt(view.position.clone().add(a));
                const qa=view.quaternion.clone();
                view.lookAt(view.position.clone().add(b));
                view.quaternion.slerp(qa,1-look);
                view.fov=mix(39,56,u);view.far=camera.far;view.updateProjectionMatrix();
                renderer.render(scene,view);
                sound.setCabinLevel(fade);sound.setMemoryMix(fade*.55);opening.setMemoryMix(fade*.55);
            }
            if(leaving>15.6){
                wash.style.background='#110d0b';
                wash.style.opacity=ease((leaving-15.6)/.55);
            }
            if(leaving>=16.2){
                talk.panel.hidden=true;delete talk.panel.dataset.returnLine;
                if(amb)amb.pause();
                if(noise){noise.stop();noise.disconnect();room.disconnect();noise=room=ctx=null;}
                sound.setCabinLevel(1);sound.setMemoryMix(1);opening.setMemoryMix(1);
                active=false;player.controls.enabled=true;player.resetMovement();
                wash.style.transition='opacity .7s';wash.style.opacity=0;
                glass.dispose();glass=null;
                if(preview){dinner?.restore();dinner=null}
                window.dispatchEvent(new CustomEvent('cafe-return',{detail:{answers,preview}}));
                
            }
            return;
        }
        const before=t;t=Math.min(12,t+dt);
        const fade=ease((t-3.21)/1.68),mixIn=ease((t-1.45)/2.5);
        sound.setCabinLevel(1-ease(t/3.35));opening.setMemoryMix(1-ease(t/3.4));sound.setMemoryMix(1-ease(t/3.4));
        if(amb)amb.volume=.145*mixIn;
        if(room){
            const car=Math.exp(-(((clock%17)-5.7)**2)/2);
            road.frequency.value=290+car*510;
            room.gain.value=mixIn*car*.095;
            if(before<4.4&&t>=4.4||before<7.3&&t>=7.3)clink();
        }
        const blur=Math.sin(Math.PI*fade);
        wash.style.opacity=blur**2;
        lens.style.filter=blur>.005?'blur('+blur*10+'px)':'';
        date.style.opacity=ease((t-6.2)/1.1)*(1-ease((t-9.2)/1.35));
        if(t<4.05){
            const u=ease(t/4.15),d=diameter*mix(1.82,1.065,u)*Math.max(1,1.45/view.aspect);
            view.position.copy(focus).addScaledVector(dir,d);
            view.position.y+=d*mix(.61,.78,u);
            view.fov=37;view.near=.01;view.far=camera.far;view.updateProjectionMatrix();
            view.lookAt(focus);renderer.render(scene,view);
        }else{
            if(t>=12)talk.tick(dt);
            compose(cafeSet,view,glass,actors,talk,dt,clock,t,0);
        }
    }
    return {begin,render,prime,preload,get active(){return active}};
}
function conversation(){
    const panel=document.createElement('section');
    panel.style.cssText='position:fixed;bottom:5%;left:50%;transform:translateX(-50%);width:min(680px,84vw);background:linear-gradient(110deg,#18110dba,#201814ad);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border-radius:4px;border-top:1px solid #cba775;color:#fff4e4;padding:16px 24px;text-align:center;font:clamp(15px,1.6vw,20px)/1.42 Georgia,serif;z-index:540;pointer-events:none;max-height:78vh;overflow:auto';
    document.body.append(panel);
    const beats=[
        ['Avani','Tara… are you crying?'],
        ['Tara','I waited until he left this morning. Then I called you.'],
        ['Avani','What happened?'],
        ['Tara','I think Dev’s seeing someone.'],
        ['Tara','He was on the phone with a woman last night. He thought I was asleep.'],
        ['Tara','I haven’t heard him laugh like that in months.'],
        ['Avani',[
            ['Comfort her','Hey. Take your time. I’m right here.','I’m so tired of pretending we’re okay.'],
            ['Reassure her','Could it have been someone from work?','That’s what I’ve been telling myself for weeks.'],
            ['Ask what she heard','Did he say her name?','No. I turned over and he hung up. Just like that.']
        ]],
        ['Tara','He comes home late. He takes his phone everywhere. Even into the bathroom.'],
        ['Tara','I need to know for sure. If he’s cheating on me, I’m leaving him.'],
        ['Avani',[
            ['Offer help','If you need somewhere to stay, you can come to mine.','I might take you up on that.'],
            ['Suggest talking','Maybe it’s time to ask him, Tara.','I will. I just need to know what I’m going to say.'],
            ['Urge caution','Give yourself a little time. You don’t have to decide today.','I know. I just wish I could stop thinking about it.']
        ]],
        ['Tara','Can we keep this between us for now?'],
        ['Avani','Of course.'],
        ['Tara','God… I used to love this place.']
    ];
    let i=-1,answers=[],reply=null,line='',choices=null,speaker='',age=0;
    let text,shown=0;
    function reveal(n){
        if(choices||!text||shown===n)return;
        shown=n;text.textContent=line.slice(0,n);
    }
    function show(){
        age=0;
        [speaker,line]=reply?.[0]||beats[i];
        choices=Array.isArray(line)?line:null;
        const body=choices?line.map(([title,text],n)=>'<div style="text-align:left;border-top:1px solid #ffffff24;padding:9px 0"><span style="color:#e5bf87">'+(n+1)+'　'+title+'</span>　'+text+'</div>').join(''):'<div data-line style="min-height:1.5em"></div>';
        panel.innerHTML='<div style="font:12px system-ui;letter-spacing:4px;color:#dfba86;margin-bottom:9px">'+speaker.toUpperCase()+'</div>'+body+'<div style="font:12px system-ui;color:#d8c8b2;margin-top:10px">'+(choices?'CHOOSE  1  /  2  /  3':'E  ·  '+(i===beats.length-1?'Return to Christmas':'Continue'))+'</div>';
        text=panel.querySelector("[data-line]");shown=0;panel.hidden=false;
        if(!choices){
            if(speaker==='Avani')reveal(line.length);
            avaniLine('cafe',speaker,line);
            taraLine('cafe',speaker,line);
        }
    }
    function reset(){stopTara('cafe');i=-1;answers=[];reply=null;choices=null;panel.hidden=true}
    reset();
    return {panel,reset,get index(){return i},get choosing(){return !!choices},get speaker(){return speaker},get age(){return age},
        tick(dt){if(i<0){i=0;show()}panel.hidden=false;age+=dt;if(!choices && speaker!=='Avani')reveal(Math.min(line.length,Math.floor(age*34)))},
        input(code){
            if(i<0||age<.16||avaniBusy('cafe'))return;
            if(choices){
                const n=Number(code.replace(/^(Digit|Numpad)/,''))-1;
                if(!choices[n])return;
                const [title,text,response]=choices[n];
                answers.push({title,text,response});
                reply=[['Avani',text],['Tara',response]];
            }else if(code==='KeyE'||code==='Enter'){
                if(shown<line.length){reveal(line.length);age=Math.max(age,line.length/34);return}
                if(taraBusy('cafe'))return;
                if(reply){reply.shift();if(!reply.length){reply=null;i++}}
                else i++;
                if(i===beats.length){i--;panel.hidden=true;return answers.slice()}
            }else return;
            show();
        }};
}
