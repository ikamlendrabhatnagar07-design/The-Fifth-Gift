import * as T from 'three';
import {createWalkHome} from './walk.js';
import room from '../../../web/assets/cabin.webp?url';
import './preview.css';

document.body.className='walk-preview';
document.body.innerHTML='<div class="preview-art"></div><canvas id="snow-world"></canvas><section class="walk-cover"><div class="veil"></div><div class="walk-intro"><div class="walk-key">The fifth gift &nbsp; / &nbsp; Shimla</div><h1>The walk <em>home</em></h1><button id="take"><span>E</span> Take the photo from Isha <b>→</b></button></div></section>';
const art=document.querySelector('.preview-art'),canvas=document.querySelector('#snow-world'),cover=document.querySelector('.walk-cover'),take=document.querySelector('#take');
art.style.backgroundImage='url("'+room+'")';
function preview(){
    const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
    const resize=()=>renderer.setSize(innerWidth,innerHeight);
    resize();window.addEventListener('resize',resize);
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
    const walk=createWalkHome({renderer,standalone:true,onReturn:ok=>{
        art.style.filter='';cover.hidden=false;canvas.hidden=true;
        cover.querySelector('h1').innerHTML=ok?'Back at the <em>cabin</em>':'The walk <em>home</em>';
        take.innerHTML='<span>E</span> '+(ok?'Walk together again':'Try again')+' <b>↻</b>';
    }});
    walk.prime();
    function start(){
        if(walk.active)return;
        cover.hidden=true;art.style.filter='brightness(.82)';walk.begin();
        take.blur();
    }
    take.onclick=start;
    window.addEventListener('keydown',e=>{
        if(!e.repeat&&!walk.active&&['KeyE','Enter','Space'].includes(e.code)){
            e.preventDefault();start();
        }
    });
    let then=performance.now();
    renderer.setAnimationLoop(now=>{
        const dt=(now-then)/1000;then=now;
        if(walk.active)walk.tick(Math.min(dt,.1));
        canvas.hidden=walk.cabinVisible;
    });
}
try{preview()}catch(error){
    console.error(error);
    take.textContent='Open in a browser with WebGL 2 enabled';take.disabled=true;
}
