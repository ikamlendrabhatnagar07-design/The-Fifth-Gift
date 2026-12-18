import * as T from 'three';
const v=(...p)=>new T.Vector3(...p);
const ease=x=>{x=T.MathUtils.clamp(x,0,1);return x*x*(3-2*x)};
export function createLens(renderer){
    const size=new T.Vector2();
    function frame(){
        const rt=new T.WebGLRenderTarget(1,1,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType});
        rt.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
        return rt;
    }
    let now=frame(),old=frame(),shot='',age=0,previousFocus=1;
    const u={};
    for(const [key,value] of Object.entries({source:null,past:null,zMap:null,lastZ:null,focusDist:1,pastFocus:1,time:0,px:new T.Vector2(),fade:1}))u[key]={value};
    const screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
    const mat=new T.ShaderMaterial({uniforms:u,depthWrite:false,depthTest:false,
        vertexShader:'varying vec2 coord; void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader:`
        varying vec2 coord;
        uniform sampler2D source,past,zMap,lastZ;
        uniform float focusDist,pastFocus,time,fade;
        uniform vec2 px;
        vec3 sampleShot(sampler2D tex,sampler2D depths,float f){
            float depth=texture2D(depths,coord).r;
            float z=.02*65./(65.-depth*64.98);
            float r=clamp(abs(1.-f/z)-.09,0.,1.)*10.+smoothstep(.4,.7,length(coord-.5))*1.7;
            vec3 a=texture2D(tex,coord).rgb;
            if(r<.32)return a;
            float total=1.;
            vec2 p=vec2(.0,1.);
            for(int i=0;i<16;i++){
                p=mat2(-.73737,.67549,-.67549,-.73737)*p;
                vec3 c=texture2D(tex,coord+px*r*p*sqrt((float(i)+.5)/16.)).rgb;
                float w=1.+.45*min(2.,max(c.r,c.g));
                a+=c*w;total+=w;
            }
            return a/total;
        }
        void main(){
            vec3 c=sampleShot(source,zMap,focusDist);
            if(fade<1.)c=mix(sampleShot(past,lastZ,pastFocus),c,fade);
            c=mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),.105)*vec3(1.035,1.,.965);
            c*=1.-.22*smoothstep(.26,.71,length(coord-.5));
            gl_FragColor=vec4(c,1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy+floor(time*18.),vec2(12.9898,78.233)))*43758.5453)-.5)*.019;
        }`});
    screen.add(new T.Mesh(new T.PlaneGeometry(2,2),mat));
    return {reset(){shot=''},dispose(){now.dispose();old.dispose();mat.dispose();screen.children[0].geometry.dispose()},
        draw(scene,cam,name,from,to,dist,dt,time){
            renderer.getDrawingBufferSize(size);
            const k=Math.min(1,1536/size.x,1000/size.y);
            size.multiplyScalar(k).floor();
            if(now.width!==size.x||now.height!==size.y){
                for(const rt of [now,old])rt.setSize(size.x,size.y);
                shot='';
            }
            if(shot!==name){
                age=shot?0:1;
                previousFocus=u.focusDist.value;
                [old,now]=[now,old];shot=name;
            }
            age+=dt;
            cam.position.copy(from);cam.lookAt(to);cam.near=.02;cam.far=65;cam.fov=37;cam.updateProjectionMatrix();
            renderer.setRenderTarget(now);
            try{renderer.render(scene,cam)}finally{renderer.setRenderTarget(null)}
            u.source.value=now.texture;u.zMap.value=now.depthTexture;
            const previous=age>=.57?now:old;u.past.value=previous.texture;u.lastZ.value=previous.depthTexture;
            u.focusDist.value=dist;u.pastFocus.value=previousFocus;
            u.time.value=time;u.fade.value=ease(age/.57);
            u.px.value.set(1/size.x,1/size.y);
            renderer.render(screen,ortho);
        }};
}
export function compose(scene,cam,lens,actors,talk,dt,clock,t,end){
    const [tara,avani]=actors;
    const index=talk.index,wait=talk.choosing,age=talk.age;
    const closing=end>0;
    for(const a of actors)a.update(clock,dt,talk,closing);
    scene.userData.street(clock);
    const fork=scene.userData.fork;
    const usingFork=!!tara&&!closing&&(index===1||index===2);
    const draw=scene.userData.pull=T.MathUtils.damp(scene.userData.pull||0,usingFork?1:0,4.8,dt);
    const press=usingFork?ease((age-.4)/1.1):0;
    const handle=v(-.216,.014,.081).lerp(v(-.195,.084,.056),draw);
    const tip=v(-.086,.02,.032).lerp(v(-.047+.011*press,.079-.009*press,.018),draw);
    fork.position.copy(handle).lerp(tip,.48);
    fork.quaternion.setFromUnitVectors(v(0,0,-1),tip.clone().sub(handle).normalize());
    const width=Math.max(1,1.52/cam.aspect);
    if(!tara || !avani){
        const pull=ease((t-4.05)/6),swing=Math.sin(clock*.16);
        const from=v(.014-.07*pull+.096*swing*pull,.139+.093*pull,.142+.363*pull);
        const to=v(0,.043+.029*pull,0);
        from.sub(to).multiplyScalar(width).add(to);
        lens.draw(scene,cam,'table',from,to,from.distanceTo(to),dt,clock);
        return;
    }
    const a=tara.look(),b=avani.look();
    let cut='wide';
    if(t<10.3)cut='cake';
    else if(closing)cut=end<.85?'close':'dessert';
    else if(t>=12&&!wait){
        cut=talk.speaker==='Tara'?'tara':'avani';
        if(index===0&&age<1.65)cut='wide';
        if(index===1&&age<1.95)cut='fork';
        if(index===3||index===8)cut=age<2.45?'avani':'close';
        if(index===5||index===10||index===12)cut='close';
        if(index===7&&age<2.4)cut='ring';
        if(index===11)cut='tara';
    }
    let from,to;
    const push=ease(age/5);
    if(cut==='cake'||cut==='dessert'){
        const u=cut==='cake'?ease((t-4.05)/5.95):.7-.19*ease((end-.85)/2);
        from=v(.014-.07*u,.139+.093*u,.142+.363*u);
        to=v(0,.043+.029*u,0);
    }else if(cut==='wide'){
        from=v(.065*Math.sin(clock*.24),.47,1.84-.057*Math.sin(clock*.23));to=v(0,.187,.01);
    }else if(cut==='ring'){
        to=tara.ring().add(v(0,-.028,.012));from=to.clone().add(v(.103,.26,-.184));
    }else if(cut==='fork'){
        from=v(-.045,.235,.31);to=v(-.077,.043,.028);
    }else if(cut==='close'){
        to=a.clone().add(v(.005,-.032,.014));
        from=a.clone().add(v(.596-.068*push,.003,.176-.031*push));
    }else{
        const s=cut==='tara'?1:-1;
        to=(s===1?a:b).clone().add(v(s*.02,-.096,.076));
        from=v(s*(.883-.034*push),.43,.314);
    }
    from.sub(to).multiplyScalar(width).add(to);
    const target=cut==='tara'||cut==='close'?a:cut==='avani'?b:to;
    lens.draw(scene,cam,cut,from,to,from.distanceTo(target),dt,clock);
}
