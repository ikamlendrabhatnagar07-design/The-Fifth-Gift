// Distance along the lane, positive towards the cottage. All distances are metres.
export const END = 43;
export const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
export const smooth = t => (t = clamp(t), t*t*(3-2*t));
export const mix = (a,b,t) => a + (b-a)*t;
export const bound = (n,d) => clamp(n,-d,d);
export const hill = s => .038 * Math.min(END,s) + .085 * Math.sin(Math.min(s,END)*.25);
export const base = s => 1.15 * Math.sin(s*.213) - .58 * Math.sin(s*.39);
export const fork = s => smooth((s-11)/9) * (1-smooth((s-24)/9));
export const center = (s,way) => base(s) + way * 2.48 * fork(s);
export const heading = (s,way) => Math.atan2(center(s+.08,way)-center(s-.08,way),.16);
export function walkState() {
    return {s:0,side:0,way:0,choice:0,pace:0,slide:0,lag:0,space:.59,
        previousButton:0, stride:0, exit:false, moved:false, elapsed:0};
}
export function travel(p,dt,forward,steer) {
    if (p.exit) return;
    const d=p.s;
    const target=1.37*(forward<0?.69:1)*forward;
    p.pace=mix(p.pace,target,1-Math.exp(-8*dt));
    p.slide=mix(p.slide,steer*1.05,1-Math.exp(-9*dt));
    if (Math.abs(p.pace)<.002 && !forward) p.pace=0;
    if (Math.abs(p.slide)<.002 && !steer) p.slide=0;
    p.s=clamp(p.s+dt*p.pace,0,END);
    if(p.s===0 && p.pace<0)p.pace=0;
    // Both routes work. The bridge is the natural route if the player just walks.
    if(p.s<10.7 || p.s>33.3) p.way=0;
    if(!p.way && p.s>=10.7 && p.s<=33.3) p.way=(steer>.15 || (p.side>.12 && steer>=0))?1:-1;
    if(p.s>17 && p.s<28) p.choice=p.way;
    const width=mix(1.02,.49,fork(p.s))*(1-smooth((p.s-39)/3.6));
    p.side=bound(p.side+dt*p.slide,width);
    const step=p.s-d;
    p.lag=mix(p.lag,bound(step/Math.max(.00001,dt)*.126,.20),1-Math.exp(-4.9*dt));
    p.space=mix(p.space,.56+.13*Math.abs(p.slide)+.045*Math.abs(p.pace)+.032*Math.cos(p.s*1.18),1-Math.exp(-3.6*dt));
    p.stride+=step;
    p.moved=p.moved || p.s>.1 || Math.abs(p.side)>.21;
    p.exit=p.s>=END;
}
// Keep the two girls inside the lane even when the player moves diagonally.
export function positions(p) {
    const way=p.way||-1, a=heading(p.s,way);
    const x=center(p.s,way)+p.side;
    return [-1,1].map(side=>{
        const across=side*p.space/2;
        const s=p.s - across*Math.sin(a) + side*p.lag*.5;
        return {x:x+across*Math.cos(a)+side*p.lag*.5*Math.sin(a),s,y:hill(s),a};
    });
}
