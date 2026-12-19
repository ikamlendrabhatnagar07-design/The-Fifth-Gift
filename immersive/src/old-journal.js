import { createJournalPages } from './journal-pages.js';

export function createOldJournal(camera,player,diary,story){

    let active=false;
    let reading=false;
    let finished=false;
    let previousControls=true;
    let pager=null;

    const panel=document.createElement('section');

    panel.style.cssText=`
        position:fixed;
        inset:0;
        z-index:280;
        background:rgba(8,6,4,.88);
        backdrop-filter:blur(8px);
        display:none;
        align-items:center;
        justify-content:center;
        pointer-events:none;
        color:#e8d8bd;
        font-family:Georgia,serif;
    `;

    document.body.appendChild(panel);

    function inBedroom(){
        const p=camera.position;

        return !player.inAttic &&
            p.y>4.5 && p.y<7.9 &&
            p.x<-1.5 && p.z<-2.8;
    }

    function ready(){
        return diary.collected && inBedroom();
    }

    function open(){
        if(active || !ready())return false;

        active=true;
        reading=false;

        previousControls=player.controls.enabled;
        player.controls.enabled=false;
        player.resetMovement();

        panel.style.display='flex';

        panel.innerHTML=`
            <div style="
                max-width:650px;
                padding:30px;
                text-align:center;
                font:italic 23px Georgia;
                line-height:1.7;
            ">
                Maybe I wrote something about that night.
                Something that explains why I can't
                remember parts of it.
            </div>
        `;

        setTimeout(()=>{
            if(active)showJournal();
        },4000);

        return true;
    }

    function showJournal(){
        reading=true;

        const textures=diary.getRecoveredPages();

        panel.innerHTML=`
            <div style="text-align:center">
                <div style="
                    font-size:13px;
                    letter-spacing:4px;
                    margin-bottom:18px;
                    opacity:.7;
                ">AVANI'S OLD JOURNAL</div>

                <div id="old-book" style="
                    position:relative;
                    display:flex;
                    width:min(850px,85vw);
                    height:min(560px,70vh);
                    padding:12px;
                    box-sizing:border-box;
                    background:#302019;
                    border:3px solid #49362a;
                    border-radius:5px;
                    box-shadow:0 20px 80px #000;
                    perspective:1800px;
                ">
                    <div class="avani-left"
                        style="width:50%;height:100%">
                    </div>

                    <div class="avani-right"
                        style="width:50%;height:100%">
                    </div>
                </div>

                <div id="old-page-count"
                    style="margin-top:16px;font-size:12px">
                </div>

                <div style="
                    margin-top:14px;
                    font-size:11px;
                    letter-spacing:2px;
                    opacity:.7;
                ">
                    LEFT / RIGHT · TURN PAGE
                    &nbsp; | &nbsp; TAB · CLOSE
                </div>
            </div>
        `;

        const book=panel.querySelector('#old-book');

        function show(index){

            ['.avani-left','.avani-right']
                .forEach((selector,side)=>{

                const page=book.querySelector(selector);
                const n=index*2+side;

                page.innerHTML='';

                if(!textures[n])return;

                const img=document.createElement('img');

                img.src=textures[n];

                img.style.cssText=`
                    width:100%;
                    height:100%;
                    object-fit:contain;
                    display:block;
                `;

                page.appendChild(img);

                story.collect('old-journal-read-'+n);
            });

            panel.querySelector('#old-page-count')
                .textContent=(index+1)+' / 3';

            if(index===2){
                finished=true;
                story.collect('old-journal-read');
            }
        }

        pager=createJournalPages(book,show);
        pager.setTotal(3);

        show(0);
    }

    function close(){
        active=false;
        reading=false;
        panel.style.display='none';
        player.controls.enabled=previousControls;
        player.resetMovement();
    }

    window.addEventListener('keydown',e=>{
        if(!active)return;

        e.preventDefault();
        e.stopImmediatePropagation();

        if(e.repeat)return;

        if(e.code==='Tab' || e.code==='Escape'){
            close();
            return;
        }

        if(!reading)return;

        if(e.code==='ArrowRight')pager.next();
        if(e.code==='ArrowLeft')pager.previous();

    },true);

    window.addEventListener('mousemove',e=>{
        if(active)e.stopImmediatePropagation();
    },true);

    player.controls.addEventListener('unlock',()=>{
        if(active)close();
    });

    return {
        interact:open,

        prompt(){
            if(!diary.collected)return '';
            if(active)return '';
            if(finished)return 'E - Read the old journal again';

            return ready()
                ? 'E - Read your old journal'
                : 'Return to your bedroom';
        },

        get active(){return active;},
        get finished(){return finished;}
    };
}
