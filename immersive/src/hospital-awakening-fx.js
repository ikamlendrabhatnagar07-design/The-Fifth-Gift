export const AWAKENING_FX = {
    softEyelids: true,
    unevenFlutters: true,
    focusBlur: true,
    bloom: true,
    heartbeatPulse: true,
    chromaticAberration: true,
    breathingSway: true,

    heartbeatBPM: 72,
    maximumBlur: 14,
    breathingAmplitude: 0.0015,
    intensity: 0.85
};

export function createAwakeningFX(renderer,camera,overlay){

    const cfg=AWAKENING_FX;
    const canvas=renderer.domElement;

    const root=document.createElement('div');

    root.style.cssText=`
        position:fixed;
        inset:0;
        pointer-events:none;
        overflow:hidden;
        z-index:970;
        display:none;
    `;

    document.body.appendChild(root);

    function layer(css){
        const el=document.createElement('div');
        el.style.cssText=css;
        root.appendChild(el);
        return el;
    }

    const glow=layer(`
        position:absolute;
        inset:0;
        background:radial-gradient(
            ellipse at 50% 15%,
            rgba(255,250,235,.85),
            rgba(230,240,245,.15) 45%,
            transparent 75%
        );
        mix-blend-mode:screen;
    `);

    const pulse=layer(`
        position:absolute;
        inset:0;
        background:radial-gradient(
            ellipse at center,
            transparent 38%,
            rgba(45,5,10,.15) 70%,
            rgba(20,0,4,.85) 100%
        );
    `);

    const fringe=layer(`
        position:absolute;
        inset:0;
        box-shadow:
            inset 6px 0 18px rgba(180,35,45,.35),
            inset -6px 0 18px rgba(35,120,190,.35);
    `);

    const top=layer(`
        position:absolute;
        top:0;
        left:-5%;
        width:110%;
        background:linear-gradient(
            to bottom,
            #030101 0%,
            #080202 88%,
            #321012 96%,
            transparent 100%
        );
        border-radius:0 0 48% 48% / 0 0 12% 12%;
    `);

    const bottom=layer(`
        position:absolute;
        bottom:0;
        left:-5%;
        width:110%;
        background:linear-gradient(
            to top,
            #030101 0%,
            #080202 88%,
            #321012 96%,
            transparent 100%
        );
        border-radius:48% 48% 0 0 / 12% 12% 0 0;
    `);

    const clamp=x=>Math.max(0,Math.min(1,x));

    function smooth(a,b,t){
        const x=clamp((t-a)/(b-a));
        return x*x*(3-2*x);
    }

    function flutter(t,start,end,amount){
        if(t<=start || t>=end)return 0;

        return Math.sin(
            Math.PI*(t-start)/(end-start)
        )*amount;
    }

    let active=false;
    let originalVisibility='';

    function update(t){

        if(t>=6){
            if(active)finish();
            return;
        }

        if(!active){
            active=true;
            originalVisibility=overlay.style.visibility;
        }

        root.style.display='block';

        const strength=cfg.intensity;
        const recovery=smooth(1.8,6,t);

        // Preserve the original initial blackout.
        let opening=smooth(1.8,2.45,t);

        if(cfg.unevenFlutters){
            opening-=flutter(t,2.48,2.77,.65);
            opening-=flutter(t,3.04,3.24,.30);
            opening-=flutter(t,3.62,3.78,.16);
        }

        opening=clamp(opening);

        if(cfg.softEyelids){
            overlay.style.visibility='hidden';

            top.style.display='block';
            bottom.style.display='block';

            top.style.height=
                `${(1-opening)*56}%`;

            bottom.style.height=
                `${(1-opening)*56}%`;
        }else{
            overlay.style.visibility=originalVisibility;
            top.style.display='none';
            bottom.style.display='none';
        }

        const beatPhase=
            (t*cfg.heartbeatBPM/60)%1;

        const beat=
            Math.exp(-beatPhase*12);

        const fade=1-smooth(5,6,t);

        pulse.style.opacity=
            cfg.heartbeatPulse && t>=1.8
            ?(.10+beat*.22)*fade*strength
            :0;

        glow.style.opacity=
            cfg.bloom && t>=1.8
            ?(1-recovery)*.65*opening*strength
            :0;

        fringe.style.opacity=
            cfg.chromaticAberration
            ?(1-recovery)*.40*opening*strength
            :0;

        if(cfg.focusBlur){
            const blur=
                cfg.maximumBlur*
                (1-recovery)*strength;

            const brightness=.55+recovery*.45;
            const saturation=.65+recovery*.35;

            canvas.style.filter=
                `blur(${blur}px)
                 brightness(${brightness})
                 saturate(${saturation})`;
        }
    }

    // Apply only during rendering, then restore the
    // original camera so movement cannot accumulate.
    function beforeRender(t){

        if(t<1.8 || t>=6 || !cfg.breathingSway){
            return ()=>{};
        }

        const original=camera.quaternion.clone();

        const fade=
            smooth(1.8,2.5,t)*
            (1-smooth(5,6,t));

        camera.rotateZ(
            Math.sin(t*1.65)*
            cfg.breathingAmplitude*fade
        );

        camera.rotateX(
            Math.sin(t*1.25)*
            cfg.breathingAmplitude*.5*fade
        );

        return ()=>{
            camera.quaternion.copy(original);
        };
    }

    function finish(){
        active=false;
        root.style.display='none';
        overlay.style.visibility=originalVisibility;
        canvas.style.filter='none';
    }

    function dispose(){
        if(active)finish();
        root.remove();
    }

    return {update,beforeRender,finish,dispose};
}
