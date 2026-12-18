import * as T from 'three';
import {village} from './village.js';
import {loadFriends,friends} from './friends.js';
import {createWalkAudio} from './audio.js';
import {END,walkState,travel,hill,center,heading,clamp,mix,smooth} from './route.js';
import photograph from './scene/photograph.webp?url';
import './walk.css';

const icon=body=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6" aria-hidden="true">'+body+'</svg>';
const house=icon('<path d="M2 11L12 3L22 11M5 10V21H10V14H14V21H19V10"/>');
const soundIcon=icon('<path d="M11 4 5.8 9H2V15H5.8L11 20Z"/><path class="waves" d="M15 8Q19 12 15 16M18 5Q25 12 18 19"/><path class="slash" d="m15 9 6 6m0-6-6 6"/>');
const turn=icon('<rect x="2" y="6" width="20" height="15" rx="3"/><path d="M7 6 9 3H15L17 6"/><circle cx="12" cy="13.4" r="4"/>');
const pauseIcon=icon('<path d="M8 5V19M16 5V19" stroke-width="3"/>');
const tree=icon('<path d="M12 2 5 11H8L3 18H21L16 11H19Z M12 18V22"/>');
function ui(standalone){
    const root=document.createElement('section');root.id='walk-home';root.hidden=true;
    root.setAttribute('aria-label','Walk home with Tara');
    root.innerHTML=[
        '<div class="wh-soft"></div><div class="wh-drag"></div>',
        '<div class="wh-photo" hidden><div class="wh-print"><img alt="Young Tara and Avani in Shimla, sharing a burgundy scarf"><span>Tara &amp; Avani, Shimla</span></div></div>',
        '<div class="wh-loading" hidden></div><div class="wh-caption" role="status" hidden></div>',
        '<div class="wh-hud" hidden>',
        '<div class="wh-place">SHIMLA · MANY YEARS EARLIER<i>A childhood memory</i></div>',
        '<div class="wh-steps"></div>',
        '<div class="wh-bar">'+tree+'<div class="thread"><b></b></div>'+house+'</div>',
        '<div class="wh-tools"><button title="Switch camera (C)" aria-label="Switch camera" class="wh-view">'+turn+'</button><button title="Sound (M)" aria-label="Mute sound" class="wh-mute">'+soundIcon+'</button><button title="Pause" aria-label="Pause" class="wh-stop">'+pauseIcon+'</button></div></div>',
        '<div class="wh-bloom"></div><div class="wh-pause" hidden><button class="wh-resume">Resume</button></div>'
    ].join('');document.body.appendChild(root);
    const get=s=>root.querySelector('.wh-'+s);
    const nodes={root};for(const name of ['photo','print','caption','loading','place','steps','bar','tools','view','mute','hud','stop','bloom','pause','resume','drag'])nodes[name]=get(name);
    nodes.img=root.querySelector('img');nodes.img.src=photograph;
    nodes.fill=root.querySelector('.thread b');
    const touch=matchMedia('(pointer:coarse)').matches;
    nodes.steps.innerHTML=touch?'Hold to walk &nbsp; · &nbsp; Slide to steer':'<span><kbd>W</kbd> Walk</span> <span><kbd>A</kbd><kbd>D</kbd> Steer</span> <span><kbd>C</kbd> Camera</span>';
    if(!standalone){
        nodes.tools.innerHTML='<kbd>C</kbd> Camera &nbsp; <kbd>M</kbd> Sound';
        nodes.drag.hidden=true;
    }
    return nodes;
}
export function createWalkHome({renderer,player,cast,story,opening,sound,onReturn,standalone=false}){
    const u=ui(standalone),audio=createWalkAudio();
    const scene=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.045,175);
    const keys=new Set(),pointer={down:false,dx:0,dy:0,x:0,y:0},viewTarget=new T.Vector3();
    const ctl=player?.controls;
    let models,env,pair,ready=false,loading=null,loadError=null;
    let state='off',clock=0,time=0,paused=false,p,prev,front=false,travelled=0,signal=-1,held=0;
    let autoShot=true,oldEnabled=true,wasExposure=1,backMix=1,photoReady=false;
    const integrated=!standalone;
    const active=()=>state!=='off';
    function resetInput(){
        pointer.down=false;pointer.dx=pointer.dy=0;keys.clear();player?.resetMovement?.();
    }
    function subtitle(name,line){
        u.caption.innerHTML='<small>'+name+'</small>'+line;u.caption.hidden=false;
    }
    function setMode(s){state=s;clock=0;u.root.dataset.beat=s;}
    function prime(){
        if(loading)return loading;
        loadError=null;
        loading=Promise.all([loadFriends(),u.img.decode()]).then(([data])=>{
            models=data;photoReady=true;
            env=village(scene);
            pair=friends(scene,models,env.disk,audio.step);
            ready=true;
        }).catch(err=>{loadError=err;loading=null;console.error('Childhood scene',err)});
        return loading;
    }
    function begin(skipIntro=false){
        if(active()||story?.hasEvidence('photo'))return false;
        prime();resetInput();audio.start();
        if(ctl){oldEnabled=ctl.enabled;ctl.enabled=false;}
        wasExposure=renderer.toneMappingExposure;
        time=travelled=held=0;signal=-1;front=false;autoShot=true;paused=false;
        pair?.reset();u.view.setAttribute('aria-pressed','false');
        p=walkState();p.s=26;p.way=-1;prev=0;backMix=1;
        document.documentElement.classList.add('walk-show');
        u.root.hidden=false;u.loading.hidden=u.pause.hidden=u.hud.hidden=u.photo.hidden=true;
        u.bloom.style.opacity=0;u.caption.style.opacity=1;
        setMode('isha');
        cast?.playIsha(ishaTalk());
        if(skipIntro) {
        clock=4.27;
        u.caption.hidden=true;
    } else {
        subtitle('Isha','I found something that belonged to you.');
    }
        return true;
    }
    function seated(){return cast?.characters?.isha?.position.y>.2}
    function ishaTalk(){return seated()?'Sitting Talking':'Idle Talking'}
    function ishaIdle(){return seated()?'Sitting Idle 02':'Anrico Standing 11'}
    function cabinMix(t){
        if(t===backMix)return;
        backMix=t;opening?.setMemoryMix?.(t);sound?.setMemoryMix?.(t);
        sound?.setWalkAmbience?.(t);
    }
    function done(ok){
        setMode('off');u.root.hidden=true;document.documentElement.classList.remove('walk-show');
        audio.stop();cabinMix(1);renderer.toneMappingExposure=wasExposure;
        if(ctl)ctl.enabled=oldEnabled;
        resetInput();cast?.playIsha(ishaIdle());
        if(ok)cast?.playKabir('Standing 02');
        onReturn?.(ok,p.choice);
    }
    function pause(){
        if(!active()||paused)return;
        paused=true;audio.pause();resetInput();u.pause.hidden=false;u.root.dataset.paused='true';
    }
    function resume(){
        if(!active()||!paused)return;
        paused=false;u.pause.hidden=true;audio.resume();u.root.dataset.paused='false';
    }
    function askResume(){
        if(ctl&&!ctl.isLocked && document.body.requestPointerLock)ctl.lock();else resume();
    }
    function toggleView(){if(state==='road'&&p.s<END-3){autoShot=false;front=!front;u.view.setAttribute('aria-pressed',String(front))}}
    function mute(){
        audio.mute();u.mute.classList.toggle('wh-muted',audio.muted);
        u.mute.setAttribute('aria-label',audio.muted?'Unmute sound':'Mute sound');
        if(!standalone)u.tools.innerHTML='<kbd>C</kbd> Camera &nbsp; <kbd>M</kbd> '+(audio.muted?'Muted':'Sound');
    }
    u.view.onclick=toggleView;u.mute.onclick=mute;u.stop.onclick=pause;u.resume.onclick=askResume;
    u.drag.onpointerdown=e=>{
        if(state!=='road'||paused)return;
        u.drag.setPointerCapture(e.pointerId);pointer.down=true;pointer.x=e.clientX;pointer.y=e.clientY;
    };
    u.drag.onpointermove=e=>{
        if(pointer.down){pointer.dx=clamp((e.clientX-pointer.x)/65,-1,1);pointer.dy=e.clientY-pointer.y}
    };
    u.drag.onlostpointercapture=u.drag.onpointercancel=u.drag.onpointerup=()=>{pointer.down=false;pointer.dx=pointer.dy=0};
    ctl?.addEventListener('unlock',pause);ctl?.addEventListener('lock',resume);
    window.addEventListener('blur',()=>{if(active())pause()});
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&active())pause()});
    window.addEventListener('keydown',e=>{
        if(!active()||e.metaKey||e.ctrlKey||e.altKey)return;
        if(e.code==='Escape'&&integrated)return;
        if(e.code==='Tab'&&standalone)return;
        e.stopImmediatePropagation();
        if(e.code!=='Tab'||!paused)e.preventDefault();
        if(e.repeat)return;
        if(paused){if(['Enter','Space','Escape','KeyP'].includes(e.code))askResume();return}
        if(e.code==='Escape'||e.code==='KeyP'){if(ctl&&ctl.isLocked)ctl.unlock();else pause();return}
        if(e.code==='KeyC')toggleView();
        if(e.code==='KeyM')mute();
        keys.add(e.code);
    },true);
    window.addEventListener('keyup',e=>{keys.delete(e.code);if(active()&&!e.metaKey&&!e.ctrlKey)e.stopImmediatePropagation()},true);
    for(const event of ['mousedown','mousemove','wheel'])window.addEventListener(event,e=>{
        if(integrated&&active()&&!paused)e.stopImmediatePropagation();
    },true);
    function roadCamera(dt,start,ending){
        const aspect=innerWidth/innerHeight, narrow=clamp((1.1-aspect)/.62);
        const side=p.side,x=center(p.s,p.way||-1)+side,y=hill(p.s),z=-p.s;
        const angle=heading(p.s,p.way||-1);
        const delta=Math.atan2(Math.sin(angle-prev),Math.cos(angle-prev));
        prev+=delta*(1-Math.exp(-4.8*dt));
        const away=front?-1:1;
        const distance=(front?2.24:mix(1.74,2.78,start))+.76*narrow;
        const cx=x-away*distance*Math.sin(prev),cz=z+away*distance*Math.cos(prev);
        const lift=front?1.19:mix(1.28,1.54,start)+.10*ending;
        cam.position.set(cx,y+lift,cz);
        // Stay on the near side of the tree and bridge railing during turns.
        const behind=-cz,mid=center(behind,p.way||-1),limit=1.04;
        cam.position.x=clamp(cam.position.x,mid-limit,mid+limit);
        const tx=center(p.s+away*.6,p.way||-1)+side*.85;
        viewTarget.set(tx,y+(front?.766:mix(.885,.82,start))+.16*ending,z-.6*away);
        cam.lookAt(viewTarget);cam.aspect=aspect;cam.fov=(front?42:45)+narrow*11;cam.updateProjectionMatrix();
    }
    function renderRoad(dt){
        const go=Number(keys.has('KeyW')||keys.has('ArrowUp')||pointer.down&&pointer.dy<58)-
            Number(keys.has('KeyS')||keys.has('ArrowDown')||pointer.down&&pointer.dy>=58);
        const steer=clamp(Number(keys.has('KeyD')||keys.has('ArrowRight'))-
            Number(keys.has('KeyA')||keys.has('ArrowLeft'))+pointer.dx,-1,1);
        const prevS=p.s;
        if(state==='road')travel(p,dt,go,steer);
        if(p.s>END-3)front=false;
        if(p.moved)travelled+=dt;
        if(prevS<28&&p.s>=28&&signal<0){
            signal=time;audio.play('tara',1);audio.level('music',.095);
            subtitle('Tara','Now you can’t leave me behind.');
        }
        const since=signal>=0?time-signal:-1;
        // Let the player see Tara turn towards Avani as she speaks. A manual
        // camera change always takes priority for the rest of the walk.
        if(autoShot && signal>=0)front=since<3.65;
        if(since>1.88&&u.caption.hidden===false){
            u.caption.hidden=true;audio.play('laugh',.37,false,1,.81,-.18);audio.level('music',.23);
        }
        if(since>4.98)audio.level('laugh',0);
        if(state==='road'&&p.exit){p.pace=p.slide=0;setMode('door');resetInput()}
        const door=state==='door'?clock:0;
        const smile=since<0?0:smooth(since*2)*(1-smooth((since-2.8)/1.2));
        pair.update(p,dt,time,smile,smooth(door));
        roadCamera(dt,smooth(held/2.5),smooth(door));
        env.update(dt,p,cam,time,door);
        u.place.style.opacity=String(1-smooth((held-4)/1.5));
        u.steps.style.opacity=String(1-smooth((travelled-.65)/1.2));
        u.fill.style.width=(100*clamp((p.s-26)/(END-26)))+'%';u.bar.hidden=door>0;
        u.tools.style.opacity=door>0?'0':'1';
        u.bloom.style.opacity=String(Math.max(1-smooth(held/2.2),smooth((door-.85)/1.22)));
        renderer.render(scene,cam);
        if(door>.55) {
            const fade=1-smooth((door-.55)/1.45);
            audio.level('music',.23*fade);audio.level('wind',.18*fade);
        }
        if(door>=2.08){
            setMode('return');u.hud.hidden=true;
            renderer.toneMappingExposure=wasExposure;
            cast?.playKabir('Idle Talking');
            subtitle('Kabir','Where did you find that scarf?');
            audio.play('kabir',.96);cabinMix(.22);
        }
    }
    function tick(dt){
        if(!active()||paused)return;
        dt=clamp(dt,.0001,.10);time+=dt;clock+=dt;
        if(state==='isha'){
            if(clock>=2.26 && clock-dt<2.26)subtitle('Isha','I thought you might want it back.');
            if(clock>4.26){
                if(!photoReady||!ready){
                    if(loadError){setMode('error');subtitle('Memory unavailable','Please speak to Isha again.');return}
                    u.caption.hidden=true;u.loading.hidden=false;u.loading.textContent='Finding the photograph…';return;
                }
                u.caption.hidden=u.loading.hidden=true;
                cast?.playIsha(ishaIdle());
                story?.collect('photo');
                setMode('photo');u.photo.hidden=false;audio.play('music',.23,true);
            }
        }
        if(state==='photo'){
            const rise=smooth(clock/.46);
            u.photo.style.opacity=String(rise);
            u.print.style.transform='translateY('+((1-rise)*14)+'vh) rotate('+(-5+3*rise+clock*.3)+'deg) scale('+(.91+clock*.052)+')';
            u.bloom.style.opacity=String(smooth((clock-1.88)/.66));
            cabinMix(1-smooth(clock/1.66));
            if(clock>=2.56){
                setMode('road');u.photo.hidden=true;u.hud.hidden=false;
                renderer.toneMappingExposure=1.12;
                audio.play('wind',.165,true);prev=heading(p.s,-1);
            }
        }
        if(state==='road'||state==='door'){held+=dt;renderRoad(dt)}
        else if(state==='return'){
            u.bloom.style.opacity=String(1-smooth(clock/.66));
            cabinMix(.22+.78*smooth(clock/2.4));
            if(clock>=2.48)done(true);
        }else if(state==='error'&&clock>2.1)done(false);
    }
    return {begin,tick,prime,unlockAudio:audio.prime,pause,
        get active(){return active()},get paused(){return paused},
        get cabinVisible(){return !['road','door'].includes(state)},
        get state(){return state},get distance(){return p?.s||0}};
}
