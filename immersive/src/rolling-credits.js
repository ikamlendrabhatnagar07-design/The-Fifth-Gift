export function createRollingCredits() {
    const root = document.createElement('div');
    root.id = 'fg-rolling-credits';
    root.hidden = true;

    root.innerHTML = `
        <div class="rc-scenery"></div>
        <div class="rc-snow"></div>
        <div class="rc-vignette"></div>
        <div class="rc-roll"></div>
        <div class="rc-controls">
            
            &nbsp;&nbsp; 
            &nbsp;&nbsp; 
        </div>
    `;

    document.body.append(root);

    const roll = root.querySelector('.rc-roll');
    const snow = root.querySelector('.rc-snow');
    const scenery = root.querySelector('.rc-scenery');

    const music = new Audio(
        '/assets/original/audio/bgm/childhood.mp3'
    );

    music.loop = true;
    music.volume = .20;

    let animation;
    let running = false;

    // Layered winter landscape.
    scenery.innerHTML = `
    <svg viewBox="0 0 1600 900"
         preserveAspectRatio="xMidYMid slice">
        <defs>
            <linearGradient id="rc-sky" x2="0" y2="1">
                <stop stop-color="#101d30"/>
                <stop offset="1" stop-color="#465665"/>
            </linearGradient>
        </defs>

        <rect width="1600" height="900"
              fill="url(#rc-sky)"/>

        <circle cx="1190" cy="145" r="65"
                fill="#dbe4eb" opacity=".65"/>

        <path d="M0 540 L240 190 L460 430
                 L730 100 L1040 450 L1300 180
                 L1600 490 V900 H0Z"
              fill="#596a7c"/>

        <path d="M160 306 L240 190 L340 310
                 L250 280 L220 320Z
                 M570 295 L730 100 L890 290
                 L760 235 L710 270 L680 225Z
                 M1200 305 L1300 180 L1420 310
                 L1310 260 L1270 290Z"
              fill="#c1ced8" opacity=".8"/>

        <path d="M0 590 L300 370 L610 610
                 L950 350 L1280 570 L1600 410
                 V900 H0Z"
              fill="#263746"/>

        ${Array.from({length:36},(_,i)=>{
            const x=i*49;
            const y=410+Math.sin(i*2.4)*85;
            const h=150+(i*37)%180;

            return `<path d="
                M${x} ${y}
                l${-h*.24} ${h*.48}
                h${h*.12}
                l${-h*.19} ${h*.32}
                h${h*.17}
                l${-h*.22} ${h*.35}
                h${h*.72}
                l${-h*.22} ${-h*.35}
                h${h*.17}
                l${-h*.19} ${-h*.32}
                h${h*.12} Z"
                fill="${i%2?'#101e29':'#172630'}"/>`;
        }).join('')}

        <path d="M0 780 Q400 680 800 790
                 T1600 730 V900 H0Z"
              fill="#899ba9"/>

        <path d="M650 900 Q930 790 870 750
                 L900 750 Q1010 810 1040 900Z"
              fill="#26313c"/>
    </svg>`;

    // Falling snow.
    for(let i=0;i<65;i++){
        const flake=document.createElement('i');

        flake.style.left=Math.random()*100+'%';
        flake.style.width=flake.style.height=
            1+Math.random()*3+'px';

        flake.style.animationDuration=
            8+Math.random()*15+'s';

        flake.style.animationDelay=
            -Math.random()*20+'s';

        flake.style.opacity=.15+Math.random()*.45;

        snow.append(flake);
    }

    function show(route, skipped=false){
        running=true;
        root.hidden=false;

        roll.innerHTML=`
            <section>
                <small>THE FIFTH GIFT</small>
                <h1>${route.title}</h1>
                <p>${skipped?'Epilogue skipped.':route.closing}</p>
            </section>

            <section>
                <small>CREATED BY</small>
                <h2>Neha &amp; Kavi</h2>
            </section>

            <section>
                <small>VOICE CAST</small>
                <p>Avani</p><h3>Neha</h3>
                <p>Tara</p><h3>Parul</h3>
                <p>Dev</p><h3>Kavi</h3>
                <p>Kabir</p><h3>Umang</h3>
                <p>Isha</p><h3>Saloni</h3>
            </section>

            <section>
                <small>DEVELOPED FOR</small>
                <h2>Amazon Winter Hackathon</h2>
            </section>

            <section>
                <small>BUILT WITH</small>
                <h3>Three.js</h3>
                <h3>Vite</h3>
                <h3>HumanForge</h3>
                <h3>Amazon Web Services</h3>
            </section>

            <section>
                <h1>Thank you for playing.</h1>
                <small>THE FIFTH GIFT</small>
            </section>
        `;

        animation?.cancel();

        animation=roll.animate([
            {transform:'translateY(100vh)'},
            {transform:`translateY(-${roll.scrollHeight}px)`}
        ],{
            duration:45000,
            easing:'linear',
            fill:'forwards'
        });

        animation.onfinish=skip;

        music.currentTime=0;
        music.play().catch(()=>{});
    }

    function skip(){
        animation?.cancel();

        roll.innerHTML=`
            <section class="rc-thanks">
                <small>THE FIFTH GIFT</small>
                <h1>Thank you for playing.</h1>
                <p>A game by Neha &amp; Kavi</p>
            </section>
        `;

        roll.style.transform='none';
        running=false;
    }

    function hide(){
        animation?.cancel();
        music.pause();
        root.hidden=true;
        running=false;
    }

    return {show,hide,skip,
        get running(){return running;}
    };
}
