import { avaniLine, watchAvani, watchAvaniOnce, avaniAfter } from './avani-voice.js';
import * as THREE from 'three';

export function createAtticInvestigation(
    attic,camera,player
){

    let opened=false;
    let progress=0;

    const position=new THREE.Vector3();
    const direction=new THREE.Vector3();
    const forward=new THREE.Vector3();

    function getBox(){
        return attic.root.getObjectByName(
            'attic-keepsake-box'
        );
    }

    function nearby(){

        const box=getBox();

        if(!box || !player.inAttic)return false;

        box.getWorldPosition(position);
        position.y+=.22;

        direction.copy(position).sub(camera.position);

        if(direction.length()>2.2)return false;

        camera.getWorldDirection(forward);

        return forward.dot(direction.normalize())>.65;
    }


    const inspected=new Set();
    const raycaster=new THREE.Raycaster();

    let active=false;
    let oldEnabled=true;
    let selected=null;
    let rx=0,ry=0,zoom=1;
    let dragging=false;

    const items=[
        {
            name:'keepsake-childhood-photo',
            title:'Childhood photograph',
            thought:"Isha showed me this earlier. We were so happy back then."
        },
        {
            name:'keepsake-birthday-card',
            title:'Birthday card',
            thought:"She always remembered my birthday."
        },
        {
            name:'keepsake-empty-frame',
            title:'Empty photograph frame',
            thought:"I wonder what used to be in here."
        }
    ];


    items.push({
        name:'keepsake-hidden-letter',
        title:"Kabir's letter",
        thought:"Kabir loved Tara? How did I not know about this?"
    });

    let letterUnfolded=false;
    let letterRead=false;

    const panel=document.createElement('div');

    panel.style.cssText=`
        position:fixed;
        inset:0;
        background:rgba(8,10,15,.96);
        color:#e8dfd1;
        display:none;
        flex-direction:column;
        align-items:center;
        justify-content:center;
        text-align:center;
        font-family:Georgia,serif;
        z-index:210;
        perspective:1000px;
        user-select:none;
    `;

    panel.innerHTML=`
        <small style="letter-spacing:5px">
            CHILDHOOD BELONGINGS
        </small>
        <h2 id="attic-item-title"></h2>
        <div id="attic-item-view"
            style="width:min(65vw,520px);
            height:340px;
            display:grid;
            place-items:center;
            cursor:grab;
            transform-style:preserve-3d">
        </div>
        <p id="attic-item-thought"
            style="font-style:italic;max-width:80%">
        </p>
        <small>
            Drag to rotate · Scroll to zoom · E to return
        </small>
    `;

    document.body.appendChild(panel);

    const returnButton=document.createElement('button');

    returnButton.textContent='Return to game [E]';

    returnButton.style.cssText=`
        margin-top:22px;
        padding:12px 26px;
        background:#292f39;
        border:1px solid #8795aa;
        color:#eee5d7;
        font:15px Georgia,serif;
        cursor:pointer;
        border-radius:4px;
    `;

    panel.appendChild(returnButton);

    returnButton.addEventListener('pointerdown',e=>{
        e.stopPropagation();
    });

    returnButton.addEventListener('click',e=>{
        e.stopPropagation();
        closeInspection();
    });



    const view=panel.querySelector('#attic-item-view');


    const itemCenter=new THREE.Vector3();
    const itemScreen=new THREE.Vector3();
    const itemBounds=new THREE.Box3();

    const marker=document.createElement('div');

    marker.style.cssText=`
        position:fixed;
        display:none;
        transform:translate(-50%,-125%);
        padding:7px 13px;
        background:rgba(15,18,24,.85);
        border:1px solid #aa9975;
        border-radius:4px;
        color:#e9d9b8;
        font:13px Georgia,serif;
        text-align:center;
        pointer-events:none;
        z-index:180;
        white-space:nowrap;
        box-shadow:0 0 14px #c4aa6530;
    `;

    document.body.appendChild(marker);

    let highlighted=null;
    let highlight=null;

    function clearHighlight(){

        marker.style.display='none';

        if(highlight){
            highlight.removeFromParent();
            highlight.geometry.dispose();
            highlight.material.dispose();
            highlight=null;
        }

        highlighted=null;
    }

    function targetItem(){

        if(active || !opened ||
            progress<.99 || !nearby() ||
            !player.controls.isLocked){

            clearHighlight();
            return null;
        }

        let best=null;
        let bestScore=Infinity;

        for(const item of items){

            

            const obj=getBox()?.getObjectByName(item.name);

            if(!obj)continue;

            itemBounds.setFromObject(obj);
            itemBounds.getCenter(itemCenter);

            if(itemCenter.distanceTo(camera.position)>2.8)
                continue;

            itemScreen.copy(itemCenter).project(camera);

            if(itemScreen.z>1 || itemScreen.z<-1)
                continue;

            const dx=itemScreen.x*innerWidth/2;
            const dy=itemScreen.y*innerHeight/2;

            const score=Math.hypot(dx,dy);

            if(score<Math.min(125,innerWidth*.13) &&
                score<bestScore){

                bestScore=score;

                best={
                    item,obj,
                    x:(itemScreen.x+1)*innerWidth/2,
                    y:(1-itemScreen.y)*innerHeight/2
                };
            }
        }

        if(!best){
            clearHighlight();
            return null;
        }

        if(highlighted!==best.obj){

            clearHighlight();

            highlighted=best.obj;

            highlight=new THREE.BoxHelper(
                best.obj,0xc7af78
            );

            highlight.material.transparent=true;
            highlight.material.opacity=.55;

            attic.root.parent.add(highlight);
        }

        highlight?.update();

        marker.style.display='block';
        marker.style.left=best.x+'px';
        marker.style.top=best.y+'px';

        marker.textContent=
            best.item.title+' · E / Click';

        return best.item;
    }

    window.addEventListener('mousedown',e=>{

        if(e.button!==0 || active ||
            !player.inAttic ||
            !player.controls.isLocked)return;

        const item=targetItem();

        if(item){
            e.preventDefault();
            e.stopImmediatePropagation();
            inspect(item);
        }

    },true);


    const belongingsMenu=document.createElement('div');

    belongingsMenu.style.cssText=`
        position:fixed;
        right:4%;
        top:35%;
        display:none;
        flex-direction:column;
        gap:9px;
        padding:18px;
        background:rgba(12,15,21,.92);
        border:1px solid #81745d;
        border-radius:5px;
        color:#e5d8bf;
        font:15px Georgia,serif;
        z-index:185;
    `;

    document.body.appendChild(belongingsMenu);

    let choosing=false;

    const pauseGuard=new MutationObserver(()=>{

        if(!choosing && !active)return;

        const pauseMenu=document.querySelector('#menu');

        if(pauseMenu && !pauseMenu.hidden){
            pauseMenu.hidden=true;
        }

    });

    pauseGuard.observe(document.body,{
        subtree:true,
        attributes:true,
        attributeFilter:['hidden']
    });



    function closeBelongingsMenu(){
        choosing=false;
        belongingsMenu.style.display='none';
    }

    function openBelongingsMenu(){

        if(active || !opened || progress<.99)return;

        choosing=true;
        clearHighlight();

        belongingsMenu.innerHTML=`
            <small style="letter-spacing:2px">
                EXAMINE BELONGINGS
            </small>
        `;

        for(const item of items){

            

            const button=document.createElement('button');

            button.textContent=item.title+
                (inspected.has(item.name)?' ✓':'');

            button.style.cssText=`
                padding:11px 18px;
                background:#292d35;
                color:#e8dcc6;
                border:1px solid #726957;
                border-radius:3px;
                cursor:pointer;
                text-align:left;
                font:15px Georgia,serif;
            `;

            button.addEventListener('click',e=>{
                e.stopPropagation();
                closeBelongingsMenu();
                inspect(item);
            });

            belongingsMenu.appendChild(button);
        }

        const cancel=document.createElement('button');
        cancel.textContent='Return to game';

        cancel.addEventListener('click',()=>{
            closeBelongingsMenu();
            player.controls.enabled=true;
            player.resetMovement?.();
            player.controls.lock();
        });

        belongingsMenu.appendChild(cancel);
        belongingsMenu.style.display='flex';

        clearHighlight();

        player.resetMovement?.();
        player.controls.unlock();
    }

    window.addEventListener('keydown',e=>{

        if(e.repeat || active)return;

        if(e.code==='KeyQ' && opened &&
            progress>=.99 && nearby()){

            e.preventDefault();
            e.stopImmediatePropagation();

            openBelongingsMenu();
        }

    },true);

    function transform(){
        view.style.transform=
            `rotateX(${rx}deg) rotateY(${ry}deg) scale(${zoom})`;
    }

    panel.addEventListener('pointerdown',e=>{
        if(letterUnfolded &&
            selected?.name==='keepsake-hidden-letter')return;

        dragging=true;
        panel.setPointerCapture(e.pointerId);
    });

    panel.addEventListener('pointerup',()=>{
        dragging=false;
    });

    panel.addEventListener('pointercancel',()=>{
        dragging=false;
    });

    panel.addEventListener('pointermove',e=>{
        if(!dragging || letterUnfolded &&
            selected?.name==='keepsake-hidden-letter')return;
        ry+=e.movementX*.45;
        rx-=e.movementY*.45;
        transform();
    });

    panel.addEventListener('wheel',e=>{
        if(letterUnfolded &&
            selected?.name==='keepsake-hidden-letter')return;

        e.preventDefault();
        zoom=THREE.MathUtils.clamp(
            zoom-e.deltaY*.001,.65,1.7
        );
        transform();
    },{passive:false});

    function inspect(item){

        clearHighlight();


        letterUnfolded=false;
        returnButton.textContent='Return to game [E]';



        selected=item;
        watchAvaniOnce(panel.querySelector('#attic-item-thought'),'attic');
        active=true;

        rx=ry=0;
        zoom=1;
        transform();

        oldEnabled=player.controls.enabled;
        player.controls.enabled=false;
        player.resetMovement?.();

        panel.style.display='flex';
        panel.style.pointerEvents='auto';
        player.controls.unlock();

        panel.querySelector('#attic-item-title')
            .textContent=item.title;

        panel.querySelector('#attic-item-thought')
            .textContent=item.thought;

        if(item.name==='keepsake-childhood-photo'){

            const url=new URL(
                './walk-home/scene/photograph.webp',
                import.meta.url
            ).href;

            view.innerHTML=`
                <div style="background:#d9cbb0;
                    padding:12px 12px 35px;
                    box-shadow:0 12px 35px #0008">
                    <img src="${url}"
                        draggable="false"
                        style="width:100%;
                        max-height:260px;
                        object-fit:contain">
                </div>
            `;


        }else if(item.name==='keepsake-hidden-letter'){

            letterUnfolded=false;

            panel.querySelector('#attic-item-thought')
                .textContent='A folded letter...';

            view.innerHTML=`
                <div style="
                    width:270px;
                    height:175px;
                    background:linear-gradient(
                        145deg,#d7c5a1,#b7a17e
                    );
                    color:#514236;
                    border:1px solid #938064;
                    box-shadow:0 12px 35px #0008;
                    display:grid;
                    place-items:center;
                    font:italic 28px Georgia;
                ">
                    Tara
                </div>
            `;

            returnButton.textContent='Unfold letter [E]';

        }else if(item.name==='keepsake-birthday-card'){

            view.innerHTML=`
                <div style="background:#d4c3a6;
                    color:#784951;
                    width:220px;height:280px;
                    border:5px double #a17672;
                    padding:20px;
                    display:grid;
                    align-content:center;
                    font-style:italic;
                    box-shadow:0 12px 35px #0008">
                    <h2>Happy Birthday, Avani!</h2>
                    <p>Love, Tara</p>
                </div>
            `;

        }else{

            view.innerHTML=`
                <div style="width:260px;height:190px;
                    border:18px ridge #70503b;
                    box-shadow:0 12px 35px #0008">
                </div>
            `;
        }
    }




    function agedPaperTexture(){

        const canvas=document.createElement('canvas');
        canvas.width=900;
        canvas.height=1200;

        const ctx=canvas.getContext('2d');

        ctx.fillStyle='#ded2b6';
        ctx.fillRect(0,0,900,1200);

        let seed=719;

        function random(){
            seed=(seed*16807)%2147483647;
            return seed/2147483647;
        }

        for(let i=0;i<65000;i++){

            const x=random()*900;
            const y=random()*1200;

            ctx.fillStyle=random()>.5
                ? 'rgba(91,73,47,.055)'
                : 'rgba(255,250,228,.12)';

            ctx.fillRect(x,y,random()*3+1,random()*2+1);
        }

        // Natural discoloration along the edges.

        const edge=ctx.createRadialGradient(
            450,600,250,450,600,750
        );

        edge.addColorStop(0,'rgba(120,87,43,0)');
        edge.addColorStop(.65,'rgba(120,87,43,.035)');
        edge.addColorStop(1,'rgba(98,67,31,.30)');

        ctx.fillStyle=edge;
        ctx.fillRect(0,0,900,1200);

        // Faint moisture marks.

        for(const [x,y,r] of [
            [55,180,115],
            [825,1060,140],
            [710,35,85]
        ]){

            const stain=ctx.createRadialGradient(
                x,y,0,x,y,r
            );

            stain.addColorStop(0,'rgba(115,82,39,.10)');
            stain.addColorStop(.72,'rgba(115,82,39,.035)');
            stain.addColorStop(.9,'rgba(115,82,39,.10)');
            stain.addColorStop(1,'rgba(115,82,39,0)');

            ctx.fillStyle=stain;
            ctx.fillRect(x-r,y-r,r*2,r*2);
        }

        // Old horizontal folds.

        for(const y of [400,800]){

            const crease=ctx.createLinearGradient(
                0,y-7,0,y+7
            );

            crease.addColorStop(0,'transparent');
            crease.addColorStop(.4,'rgba(86,65,40,.13)');
            crease.addColorStop(.5,'rgba(86,65,40,.22)');
            crease.addColorStop(.6,'rgba(255,250,225,.45)');
            crease.addColorStop(1,'transparent');

            ctx.fillStyle=crease;
            ctx.fillRect(0,y-7,900,14);
        }

        return canvas.toDataURL();
    }

    const paperTexture=agedPaperTexture();

    function createPaperWrinkles(){

        const canvas=document.createElement('canvas');
        canvas.width=900;
        canvas.height=1200;

        const ctx=canvas.getContext('2d');

        function crease(points,width,strength){

            function stroke(offset,color,w,blur){

                ctx.save();
                ctx.translate(offset,offset);
                ctx.strokeStyle=color;
                ctx.lineWidth=w;
                ctx.lineCap='round';
                ctx.lineJoin='round';
                ctx.filter=`blur(${blur}px)`;

                ctx.beginPath();
                ctx.moveTo(...points[0]);

                for(let i=1;i<points.length;i++){
                    ctx.lineTo(...points[i]);
                }

                ctx.stroke();
                ctx.restore();
            }

            // Soft indentation shadow.
            stroke(
                2,
                `rgba(65,49,30,${strength*.35})`,
                width*4,5
            );

            // Raised paper ridge.
            stroke(
                -2,
                `rgba(255,252,235,${strength*.95})`,
                width*1.6,1.2
            );

            // Narrow crease shadow.
            stroke(
                1,
                `rgba(76,59,38,${strength*.65})`,
                width,.8
            );
        }

        const folds=[
            [[0,398],[130,404],[280,396],
             [445,405],[610,399],[760,406],[900,398]],

            [[0,801],[160,795],[320,803],
             [480,797],[650,805],[900,800]],

            [[0,95],[65,130],[110,195],[170,224],[208,295]],

            [[900,140],[830,195],[785,260],[700,310]],

            [[0,580],[75,552],[145,570],[208,625]],

            [[900,680],[840,645],[790,662],[735,720]],

            [[0,1120],[92,1060],[155,1085],[240,1015]],

            [[900,1150],[810,1090],[760,1010],[690,970]],

            [[320,0],[350,65],[335,125],[390,190]],

            [[110,195],[85,245],[100,310]],

            [[785,260],[815,315],[800,370]],

            [[155,1085],[180,1145],[225,1200]],

            [[760,1010],[820,980],[900,990]]
        ];

        folds.forEach((points,i)=>{
            crease(
                points,
                i<2?2.4:1.7,
                i<2?.42:.34
            );
        });

        return canvas.toDataURL();
    }

    const wrinkleTexture=createPaperWrinkles();



    function unfoldLetter(){

        letterUnfolded=true;

        rx=ry=0;
        zoom=1;
        transform();

        view.style.height='auto';
        view.style.cursor='default';

        view.innerHTML=`
            <article style="
                background:
                    radial-gradient(
                        ellipse at center,
                        #e5d5b4,#c5ad87
                    );
                color:#41382d;
                padding:30px 38px;
                width:min(76vw,480px);
                max-height:55vh;
                overflow-y:auto;
                text-align:left;
                font:italic 17px/1.55 Georgia,serif;
                box-shadow:0 15px 45px #0009;
                border:1px solid #a08a67;
                user-select:text;
            ">
                <p style="
                    text-align:right;
                    font-size:13px;
                    opacity:.65;
                ">17 October 2023</p>

                <p>Tara,</p>

                <p>I tried telling you this yesterday,
                but I couldn't.</p>

                <p>I've known you for almost my entire
                life, and somewhere along the way,
                things changed for me. I don't know
                when exactly.</p>

                <p>When you told me about Dev,
                I wanted to be happy for you.
                I really did.</p>

                <p>Sometimes I wish I'd told you sooner.
                Maybe nothing would've changed,
                but at least I wouldn't have to keep
                wondering.</p>

                <p>I know you've made your choice.
                I just wish it hadn't been him.</p>

                <p>I don't think I'll ever give you
                this letter.</p>

                <p style="text-align:right;
                    font-size:24px">Kabir</p>
            </article>
        `;

        panel.querySelector('#attic-item-thought')
            .textContent='';


        const paper=view.querySelector('article');

        if(paper){

            
            const realPaper=new URL(
                './material-textures/letter-paper.jpg',
                import.meta.url
            ).href;

            const wrinkles=new URL(
                './material-textures/letter-wrinkles.jpg',
                import.meta.url
            ).href;



            paper.style.backgroundColor='#eee3ca';


            paper.style.backgroundImage=`
                url(${wrinkleTexture}),
                url(${paperTexture}),
                url(${realPaper})
            `;

            paper.style.backgroundBlendMode=
                'normal,multiply,normal';

            paper.style.backgroundSize='100% 100%';

            paper.style.backgroundRepeat='no-repeat';


            paper.style.backgroundSize='100% 100%';

            paper.style.color='#303640';

            paper.style.fontFamily=
                "'Bradley Hand','Segoe Print','Comic Sans MS',cursive";

            paper.style.fontSize='17px';
            paper.style.userSelect='none';
            paper.style.lineHeight='1.65';
            paper.style.fontWeight='400';
            paper.style.fontStyle='normal';
            paper.style.letterSpacing='.15px';

            paper.style.width='min(76vw,510px)';
            
            paper.style.maxHeight='none';
            paper.style.height='auto';
            paper.style.overflow='visible';
            paper.style.flexShrink='0';
            paper.style.boxSizing='border-box';

            view.style.display='flex';
            view.style.flexDirection='column';
            view.style.alignItems='center';
            view.style.justifyContent='flex-start';
            view.style.maxHeight='62vh';
            view.style.overflowY='auto';
            view.style.overflowX='hidden';
            view.style.padding='12px 0';
            view.style.width='min(85vw,600px)';
            view.scrollTop=0;


            paper.style.border='none';
            paper.style.borderRadius='2px 5px 3px 1px';

            paper.style.clipPath=`polygon(
                0.4% 0.5%, 23% 0%, 48% 0.4%,
                75% 0%, 99.5% 0.6%,
                100% 26%, 99.6% 52%,
                100% 77%, 99.2% 99.6%,
                76% 100%, 48% 99.4%,
                24% 100%, 0.3% 99.4%,
                0% 73%, 0.5% 49%, 0% 24%
            )`;

            paper.style.boxShadow=
                'inset 0 0 35px #8b70422b';

            const paragraphs=paper.querySelectorAll('p');

            paragraphs.forEach((line,i)=>{

                line.style.margin='0 0 14px';

                line.style.transform=
                    `rotate(${Math.sin(i*2.7)*.45}deg)`;

                line.style.opacity=
                    String(.97+Math.sin(i*1.9)*.02);
            });

            const signature=paragraphs[paragraphs.length-1];

            if(signature){
                signature.style.fontSize='31px';
                signature.style.transform='rotate(-4deg)';
                signature.style.color='#343b49';
            }

            if(!window.matchMedia(
                '(prefers-reduced-motion: reduce)'
            ).matches){

                paper.animate([
                    {
                        transform:'perspective(900px) rotateX(-70deg) scaleY(.35)',
                        opacity:.65
                    },
                    {
                        transform:'perspective(900px) rotateX(8deg) scaleY(1.02)',
                        opacity:1,
                        offset:.75
                    },
                    {
                        transform:'rotateX(0deg) scaleY(1)',
                        opacity:1
                    }
                ],{
                    duration:750,
                    easing:'ease-out'
                });
            }
        }

        returnButton.textContent='Fold letter [E]';

    }

    function closeInspection(){

        if(!active)return;

        if(selected?.name==='keepsake-hidden-letter'){

            if(!letterUnfolded){
                unfoldLetter();
                return;
            }

            letterRead=true;

            const thought=document.createElement('div');
    watchAvani(thought,'attic');

            thought.style.cssText=`
                position:fixed;
                bottom:12%;
                left:10%;
                width:80%;
                text-align:center;
                font:italic 23px Georgia,serif;
                color:#eee5da;
                text-shadow:0 2px 8px black;
                pointer-events:none;
                z-index:190;
            `;

            thought.textContent=
                "Kabir loved Tara? How did I not know about this?";

            document.body.appendChild(thought);

            avaniAfter('attic',4500,()=>thought.remove());

            window.dispatchEvent(
                new CustomEvent('attic-letter-read')
            );
        }

        
        view.style.height='340px';
        view.style.maxHeight='none';
        view.style.overflow='visible';
        view.style.display='grid';
        view.style.padding='0';
        view.style.width='min(65vw,520px)';

        view.style.cursor='grab';

        returnButton.textContent='Return to game [E]';



        if(selected)inspected.add(selected.name);

        selected=null;
        active=false;
        dragging=false;

        panel.style.display='none';
        panel.style.pointerEvents='none';

        player.controls.enabled=true;
        player.resetMovement?.();

        try{
            player.controls.lock();
        }catch(error){
            console.warn('Pointer lock retry needed',error);
        }
    }

    document.addEventListener('click',e=>{

        if(active || !player.inAttic)return;

        if(e.target.tagName==='CANVAS' &&
            !player.controls.isLocked){

            player.controls.enabled=true;
            player.resetMovement?.();
            player.controls.lock();
        }

    });

    window.addEventListener('keydown',e=>{

        if(!active || e.repeat)return;

        if(e.code==='KeyE' || e.code==='Escape'){

            e.preventDefault();
            e.stopImmediatePropagation();
            closeInspection();
        }

    },true);

    function interact(){

        if(active){
            closeInspection();
            return true;
        }

        if(!nearby())return false;

        if(!opened){
            opened=true;
            return true;
        }

        const item=targetItem();

        if(item){
            inspect(item);
            return true;
        }

        return false;
    }

    function update(dt){

        const box=getBox();
        if(!box)return;

        const lid=box.getObjectByName('keepsake-lid');
        if(!lid)return;

        const target=opened?1:0;

        progress=THREE.MathUtils.moveTowards
            ?THREE.MathUtils.moveTowards(
                progress,target,dt*.85
            )
            :Math.min(target,progress+dt*.85);

        const t=progress*progress*(3-2*progress);

        lid.rotation.x=-t*1.85;
    }

    function prompt(){

        if(!nearby())return '';

        if(!opened)return 'Press E to open the wooden box';

        if(progress<.99)return 'Opening the box...';

        if(active)return '';

        const item=targetItem();

        if(item)return 'E: Inspect '+item.title.toLowerCase()+' | Q: Choose belongings';

        return 'Press Q to choose belongings';
    }

    return {
        interact,
        update,
        prompt,
        get opened(){return opened;},
        get active(){return active;},
        get inspected(){return inspected;}
    };
}
