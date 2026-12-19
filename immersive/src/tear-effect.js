import * as THREE from 'three';

export const TEAR_CONFIG = {
    intensity: 1,
    duration: 30,

    fadeIn: 2,
    fadeOut: 3,

    blurRadius: 19,
    wideBlurRadius: 34,
    bloomRadius: 42,
    bloomThreshold: .85,
    bloomStrength: .42,

    waterlineHeight: .085,
    waterRefraction: .045,
    waterMagnification: .24,

    dropletCount: 6,
    dropletSize: .013,

    blinkMin: 3,
    blinkMax: 5,
    blinkDuration: .30,

    saturation: .87,
    vignette: .16,
    cameraTilt: .018,

    resolutionScale: 1,
    blurScale: .35
};

export function createTearEffect(renderer) {

    const C = TEAR_CONFIG;
    const clamp = THREE.MathUtils.clamp;
    const reduced = matchMedia(
        '(prefers-reduced-motion: reduce)'
    );

    const ease = x => {
        x = clamp(x,0,1);
        return x*x*(3-2*x);
    };

    function makeTarget(depth = false){
        return new THREE.WebGLRenderTarget(1,1,{
            type: THREE.HalfFloatType,
            minFilter: THREE.LinearFilter,
            magFilter: THREE.LinearFilter,
            depthBuffer: depth
        });
    }

    const source = makeTarget(true);
    const soft = makeTarget();
    const bloom = makeTarget();

    const screen = new THREE.Scene();

    const camera2D = new THREE.OrthographicCamera(
        -1,1,1,-1,0,1
    );

    const geometry = new THREE.PlaneGeometry(2,2);
    const size = new THREE.Vector2();

    const vertexShader = `
        varying vec2 vUv;

        void main(){
            vUv=uv;
            gl_Position=vec4(position.xy,0.,1.);
        }
    `;

    // Circular golden-angle sampling.
    // No horizontal or vertical sampling axes.

    const discShader = `
        varying vec2 vUv;

        uniform sampler2D tInput;
        uniform vec2 uResolution;
        uniform float uRadius;
        uniform float uThreshold;
        uniform float uBloom;

        void main(){

            vec3 total=vec3(0.);
            float weights=0.;

            for(int i=0;i<48;i++){

                float fi=float(i)+.5;
                float r=sqrt(fi/48.);
                float angle=fi*2.39996323;

                vec2 offset=vec2(
                    cos(angle),sin(angle)
                )*r*uRadius/uResolution;

                vec3 c=texture2D(
                    tInput,
                    clamp(vUv+offset,.001,.999)
                ).rgb;

                float lum=max(c.r,max(c.g,c.b));

                if(uBloom>.5){

                    float bright=smoothstep(
                        uThreshold*.75,
                        uThreshold*1.5,
                        lum
                    );

                    c*=bright;
                }

                float w=exp(-r*r*1.7);

                total+=c*w;
                weights+=w;
            }

            gl_FragColor=vec4(total/weights,1.);
        }
    `;

    const discMaterial = new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader: discShader,
        depthTest:false,
        depthWrite:false,
        toneMapped:false,

        uniforms:{
            tInput:{value:source.texture},
            uResolution:{value:new THREE.Vector2()},
            uRadius:{value:20},
            uThreshold:{value:C.bloomThreshold},
            uBloom:{value:0}
        }
    });

    const drops = Array.from(
        {length:8},
        ()=>new THREE.Vector4()
    );

    const ages = new Float32Array(8);

    const U = {
        tScene:{value:source.texture},
        tSoft:{value:soft.texture},
        tBloom:{value:bloom.texture},

        uResolution:{value:new THREE.Vector2()},
        uTime:{value:0},
        uAmount:{value:0},
        uBlink:{value:0},
        uClear:{value:0},

        uBlur:{value:C.blurRadius},
        uWaterline:{value:C.waterlineHeight},
        uRefraction:{value:C.waterRefraction},
        uMagnification:{value:C.waterMagnification},
        uBloomStrength:{value:C.bloomStrength},

        uSaturation:{value:C.saturation},
        uVignette:{value:C.vignette},

        uDrops:{value:drops}
    };

    const finalMaterial = new THREE.ShaderMaterial({
        vertexShader,
        depthTest:false,
        depthWrite:false,
        uniforms:U,

        fragmentShader:`
            varying vec2 vUv;

            uniform sampler2D tScene;
            uniform sampler2D tSoft;
            uniform sampler2D tBloom;

            uniform vec2 uResolution;

            uniform float uTime;
            uniform float uAmount;
            uniform float uBlink;
            uniform float uClear;
            uniform float uBlur;
            uniform float uWaterline;
            uniform float uRefraction;
            uniform float uMagnification;
            uniform float uBloomStrength;
            uniform float uSaturation;
            uniform float uVignette;

            uniform vec4 uDrops[8];

            float hash(float n){
                return fract(sin(n*127.1)*43758.5453);
            }

            float noise(float x){

                float i=floor(x);
                float f=fract(x);

                f=f*f*(3.-2.*f);

                return mix(hash(i),hash(i+1.),f);
            }

            vec3 circularBlur(vec2 uv,float radius){

                vec3 color=vec3(0.);
                float weights=0.;

                for(int i=0;i<48;i++){

                    float fi=float(i)+.5;
                    float r=sqrt(fi/48.);
                    float angle=fi*2.39996323;

                    vec2 offset=vec2(
                        cos(angle),sin(angle)
                    )*r*radius/uResolution;

                    float w=exp(-r*r*1.8);

                    color+=texture2D(
                        tScene,
                        clamp(uv+offset,.001,.999)
                    ).rgb*w;

                    weights+=w;
                }

                return color/weights;
            }

            void main(){

                vec2 uv=vUv;
                float a=uAmount;

                float wet=a*(1.-uClear*.94);

                float aspect=
                    uResolution.x/uResolution.y;

                // Thin, irregular lower-eyelid meniscus.

                float waterline=wet*(
                    uWaterline
                    + .014*sin(uTime*.65)
                    + .012*sin(uv.x*9.+uTime*.4)
                    + .022*noise(uv.x*5.+uTime*.18)
                );

                float water=(
                    1.-smoothstep(
                        waterline-.018,
                        waterline+.012,
                        uv.y
                    )
                )*wet;

                float depth=clamp(
                    (waterline-uv.y)/
                    max(waterline,.001),
                    0.,1.
                );

                // Refraction confined to the waterline.

                vec2 lensCenter=vec2(
                    .5,waterline*.5
                );

                vec2 magnified=lensCenter+
                    (uv-lensCenter)*
                    (1.-uMagnification*water);

                uv=mix(uv,magnified,water);

                uv.y+=sin(depth*3.14159)
                    *uRefraction*water;

                uv.x+=(
                    noise(vUv.x*8.+uTime*.25)-.5
                )*uRefraction*water*.5;

                float specular=0.;

                // Individual clear droplets.
                // Analytic surface normals create refraction.

                for(int i=0;i<8;i++){

                    vec4 d=uDrops[i];

                    if(d.w>.001){

                        vec2 q=uv-d.xy;
                        q.x*=aspect;
                        q.y*=.78;

                        float radius=max(d.z,.001);
                        float r=length(q)/radius;

                        float mask=1.-smoothstep(
                            .72,1.,r
                        );

                        float surface=sqrt(
                            max(0.,1.-r*r)
                        );

                        vec2 normal=q/radius;

                        normal.x/=aspect;

                        uv-=normal*surface*mask
                            *radius*.7*d.w*wet;

                        float trail=
                            exp(-abs(q.x)*450.)
                            *exp(-max(q.y,0.)*65.)
                            *step(0.,q.y)
                            *smoothstep(
                                .045,.01,abs(q.y)
                            );

                        uv.x+=q.x*trail*.25*wet;

                        specular+=mask*
                            pow(surface,7.)*
                            .025*d.w*wet;
                    }
                }

                uv=clamp(uv,.001,.999);

                float edge=smoothstep(
                    .05,.65,length(vUv-.5)
                );

                // Equal blur in every direction.

                float radius=uBlur*wet*
                    (.60+edge*.40);

                vec3 sharp=texture2D(
                    tScene,uv
                ).rgb;

                vec3 roundBlur=circularBlur(
                    uv,radius
                );

                vec3 wide=texture2D(
                    tSoft,uv
                ).rgb;

                vec3 color=mix(
                    sharp,roundBlur,wet
                );

                color=mix(
                    color,wide,wet*.48
                );

                color=mix(
                    color,wide,water*.28
                );

                // Broad, round highlight halos.

                vec3 glow=texture2D(
                    tBloom,uv
                ).rgb;

                color+=glow*
                    uBloomStrength*wet;

                float lum=dot(
                    color,vec3(.299,.587,.114)
                );

                color=mix(
                    color,vec3(lum),
                    (1.-uSaturation)*a
                );

                color*=mix(
                    vec3(1.),
                    vec3(1.035,1.012,.975),
                    wet
                );

                color*=1.-edge*uVignette*a;

                color+=specular;

                // Soft curved eyelids.

                float x=vUv.x*2.-1.;

                float curved=
                    .045*(1.-x*x);

                float opening=mix(
                    .60,.0,uBlink
                );

                float lid=smoothstep(
                    opening-.035,
                    opening+.025,
                    abs(vUv.y-.5)+curved
                );

                color*=1.-lid*uBlink;

                gl_FragColor=vec4(color,1.);

                #include <tonemapping_fragment>
                #include <colorspace_fragment>
            }
        `
    });

    const quad=new THREE.Mesh(
        geometry,finalMaterial
    );

    quad.frustumCulled=false;
    screen.add(quad);

    let phase='idle';
    let elapsed=0;
    let clock=0;
    let amount=0;
    let strength=1;
    let initial=0;
    let duration=30;
    let blinkAge=100;
    let nextBlink=4;
    let index=0;

    function interval(){
        return THREE.MathUtils.randFloat(
            C.blinkMin,C.blinkMax
        );
    }

    function spawnDrop(){

        const count=clamp(
            Math.floor(C.dropletCount),0,8
        );

        if(!count)return;

        const i=index++%count;

        drops[i].set(
            THREE.MathUtils.randFloat(.12,.88),
            THREE.MathUtils.randFloat(.15,.28),
            .002,
            1
        );

        ages[i]=0;
    }

    function startTearEffect({
        intensity=C.intensity,
        duration:seconds=C.duration
    }={}){

        strength=clamp(intensity,0,1);
        duration=Math.max(C.fadeIn,seconds);

        initial=amount;
        elapsed=0;
        phase='rise';

        nextBlink=interval();
        blinkAge=100;
    }

    function stopTearEffect(){

        if(phase==='idle' ||
           phase==='fall')return;

        initial=amount;
        elapsed=0;
        phase='fall';
    }

    function update(dt){

        if(phase==='idle')return;

        dt=Math.min(dt,.05);

        elapsed+=dt;
        clock+=dt;

        if(phase==='rise'){

            amount=THREE.MathUtils.lerp(
                initial,strength,
                ease(elapsed/C.fadeIn)
            );

            if(elapsed>=duration){
                stopTearEffect();
            }

        }else{

            amount=initial*
                (1.-ease(elapsed/C.fadeOut));

            if(elapsed>=C.fadeOut){
                amount=0;
                phase='idle';
                drops.forEach(d=>d.set(0,0,0,0));
            }
        }

        nextBlink-=dt;
        blinkAge+=dt;

        if(nextBlink<=0 && phase==='rise'){

            blinkAge=0;
            nextBlink=interval();

            spawnDrop();
        }

        const blink=blinkAge<C.blinkDuration
            ?Math.sin(
                Math.PI*blinkAge/C.blinkDuration
            ):0;

        const clear=blinkAge>=.15
            ?1.-ease((blinkAge-.15)/.4)
            :0;

        drops.forEach((d,i)=>{

            if(d.w<=0)return;

            ages[i]+=dt;

            d.z=C.dropletSize*
                ease(ages[i]/.65);

            if(ages[i]>.65){

                d.y-=dt*.035;

                if(!reduced.matches){
                    d.x+=Math.sin(
                        ages[i]*2+i
                    )*dt*.001;
                }
            }

            d.w=clamp(d.y/.045,0,1);
        });

        U.uTime.value=clock;
        U.uAmount.value=amount;
        U.uClear.value=clear;

        U.uBlink.value=reduced.matches
            ?0:blink*amount;
    }

    function blurPass(output,radius,isBloom){

        quad.material=discMaterial;

        discMaterial.uniforms.uRadius.value=radius;

        discMaterial.uniforms.uBloom.value=
            isBloom?1:0;

        renderer.setRenderTarget(output);
        renderer.render(screen,camera2D);
    }

    function render(scene,camera,dt){

        update(dt);

        if(phase==='idle'){

            renderer.render(scene,camera);
            return;
        }

        renderer.getDrawingBufferSize(size);

        const w=Math.max(
            1,Math.floor(size.x*C.resolutionScale)
        );

        const h=Math.max(
            1,Math.floor(size.y*C.resolutionScale)
        );

        if(source.width!==w ||
           source.height!==h){

            source.setSize(w,h);

            const bw=Math.max(
                1,Math.floor(w*C.blurScale)
            );

            const bh=Math.max(
                1,Math.floor(h*C.blurScale)
            );

            soft.setSize(bw,bh);
            bloom.setSize(bw,bh);
        }

        U.uResolution.value.set(w,h);

        discMaterial.uniforms
            .uResolution.value.set(w,h);

        const previous=renderer.getRenderTarget();
        const rotation=camera.quaternion.clone();

        const pixelScale=h/1080;

        U.uBlur.value=C.blurRadius*pixelScale;

        try{

            if(!reduced.matches){
                camera.rotateX(
                    -C.cameraTilt*amount
                );
            }

            renderer.setRenderTarget(source);
            renderer.render(scene,camera);

            blurPass(
                soft,
                C.wideBlurRadius*
                pixelScale*amount,
                false
            );

            blurPass(
                bloom,
                C.bloomRadius*pixelScale,
                true
            );

            quad.material=finalMaterial;

            renderer.setRenderTarget(previous);
            renderer.render(screen,camera2D);

        }finally{

            camera.quaternion.copy(rotation);
            renderer.setRenderTarget(previous);
        }
    }

    function onKey(e){

        if(e.code!=='KeyT'||e.repeat)return;

        if(phase==='idle'||phase==='fall'){

            startTearEffect({
                intensity:1,
                duration:3600
            });

        }else{
            stopTearEffect();
        }
    }

    if(import.meta.env.DEV){
        window.addEventListener('keydown',onKey);
    }

    return {
        startTearEffect,
        stopTearEffect,
        render,

        get active(){
            return phase!=='idle';
        },

        dispose(){
            window.removeEventListener(
                'keydown',onKey
            );

            source.dispose();
            soft.dispose();
            bloom.dispose();
            geometry.dispose();
            discMaterial.dispose();
            finalMaterial.dispose();
        }
    };
}
