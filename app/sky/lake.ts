import {
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Texture,
  Vector2,
  Vector3,
} from "three";
import type { Light } from "./lamp";

// Project the viewing ray onto a horizontal lake. The mirrored shore is
// sampled through two travelling wave trains. The lamp reflection tracks its
// projected position, including its ascent and its motion across the screen.
export function createLake(panorama: Texture, light: Light) {
  const uniforms = {
    ...light,
    panorama: { value: panorama },
    aspect: { value: 1 },
    horizon: { value: 0.24 },
    compact: { value: 0 },
    anchor: { value: new Vector2(0.75, 0.58) },
    lamp: { value: new Vector3(0.75, 0.55, 0.2) },
    look: { value: new Vector2() },
    ripple: { value: 4 },
    tap: { value: new Vector2(0, 0) },
    tapAge: { value: 4 },
    bloom: { value: 0 },
    rain: { value: 0 },
    zoom: { value: 1 },
    star: { value: -1 },
  };
  const mesh = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: `
    varying vec2 screen;
    void main(){screen=uv;gl_Position=vec4(position.xy,1.,1.);}
   `,
      fragmentShader: `
    varying vec2 screen;
    uniform sampler2D panorama;
    uniform float seconds,aspect,night,horizon,compact,fire,ripple,zoom,star,bloom,score,rain,focus;
    uniform vec2 look,anchor,tap;
    uniform float tapAge;
    uniform vec3 lamp;

    float hash(vec2 v){
      vec3 p=fract(vec3(v.xyx)*vec3(.1031,.103,.0973));
      p+=dot(p,p.yzx+33.33);
      return fract((p.x+p.y)*p.z);
    }
    float noise(vec2 p){
      vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),
                 mix(hash(a+vec2(0.,1.)),hash(a+1.),f.x),f.y);
    }
    float stars(vec2 p,float scale){
      vec2 q=p*scale;
      float seed=hash(floor(q));
      vec2 delta=fract(q)-.16-.68*vec2(fract(seed*37.),fract(seed*63.));
      return (1.-smoothstep(0.,.115,length(delta)))*step(.925,seed)*
          (.68+.32*sin(seconds*(1.3+seed)+seed*437.));
    }
    vec3 sky(vec2 uv) {
      vec2 uvMap=vec2(.70,.40)+(uv-vec2(.70,.40))/zoom;
      // Keep a margin for pointer parallax even on short, wide mobile headers.
      float span=clamp(aspect/1.98,.43,mix(.926,.528,compact));
      uvMap.x=(uvMap.x-anchor.x)*span+.72;
      uvMap.x=clamp(uvMap.x+.009*look.x,.001,.999);
      uvMap.y=.03+.961*(uvMap.y-horizon)/(1.-horizon)+.005*look.y;
      vec3 c=texture2D(panorama,uvMap).rgb;
      vec2 q=vec2(uv.x*aspect,uv.y);
      float y=uv.y;
      float luma=dot(c,vec3(.27,.63,.1));
      vec3 navy=vec3(.025,.026,.105);
      vec3 indigo=vec3(.065,.17,.37);
      vec3 blue=mix(navy,indigo,smoothstep(.07,.62,luma)) + vec3(.2,.15,.28)*pow(luma,2.);
      // Keep amber light in the distant houses.
      float houses=step(.25,c.r-c.b)*(1.-smoothstep(horizon+.035,horizon+.10,y));
      blue=mix(blue,c,houses);
      float ribbons=.09*sin(q.x*4.6+seconds*.29)+.07*sin(q.x*7.7-seconds*.18);
      float curtain=noise(vec2(q.x*42.-seconds*.19,y*.8))*.48+.54;
      float arc=(y-.70-ribbons)*8.;
      float haze=exp(-abs(arc)*1.24)*curtain+.57*exp(-abs(arc-1.3)*2.);
      blue+=mix(vec3(.12,.61,.57),vec3(.46,.19,.68),.5+.5*sin(q.x*4.3+seconds*.27))*haze*.71;
      vec2 moon=vec2((uv.x-mix(.56,.195,compact))*aspect,y-mix(.78,.635,compact)-look.y*.014);
      float d=length(moon);
      float lunar=(1.-smoothstep(.037,.039,d))*smoothstep(.041,.043,length(moon-vec2(.018,.012)));
      blue+=vec3(.99,.94,.78)*(lunar+.17*exp(-d*9.));
      c=mix(c,blue,night);
      float sparkle=stars(q+look*.012,39.)+.6*stars(q+look*.016,71.);
      c+=smoothstep(.46,.83,y)*sparkle*(.38+.79*night)*vec3(.85,.87,1.);
      if(star>0.&&star<1.){
        vec2 tail=vec2((uv.x-(.94-.46*star))*aspect,uv.y-(.98-.32*star));
        vec2 dir=normalize(vec2(.46*aspect,.32));
        float along=dot(tail,dir);
        float across=abs(dot(tail,vec2(-dir.y,dir.x)));
        float trail=exp(-across*650.)*exp(-max(along,0.)*9.)*smoothstep(-.003,0.,along);
        c+=vec3(1.,.9,.62)*(trail+exp(-length(tail)*130.))*sin(star*3.14159);
      }
      return c;
    }
    vec3 water(vec2 uv){
      float depth=(horizon-uv.y)/horizon;
      vec2 ray=vec2((uv.x-anchor.x)*aspect,1.);
      vec2 p=ray/(.35+depth);
      float t=seconds;
      float dist=length(vec2(ray.x*1.18,(depth-.53)*.56));
      float wake=sin((dist-ripple*.64)*68.)*exp(-abs(dist-ripple*.64)*16.)*max(0.,1.-ripple*.49);
      if(tapAge<1.8){
        float distTap=length(vec2((uv.x-tap.x)*aspect,(uv.y-tap.y)*2.64));
        float x=distTap-.4*tapAge;
        wake+=.9*cos(x*124.)*exp(-abs(x)*26.)*max(0.,1.-tapAge*.63);
      }
      float wave1=noise(vec2(p.x*9.+t*.44,p.y*99.+t*.86));
      float wave2=noise(vec2(p.x*18.-t*.45,p.y*210.+2.*sin(p.x*8.+t*.4)-t*1.2));
      float wave=(wave1-.5)*.69+(wave2-.5)*.47+wake*.69;
      vec2 v=vec2(uv.x+.04*wave*depth,horizon+max(0.,depth*horizon*1.28+wave*.32*depth));
      vec3 c=sky(v)*vec3(.61,.58,.64);
      c=mix(c,vec3(.025,.018,.082),depth*.59);
      float dx=abs((uv.x-lamp.x)*aspect+(.024+.16*depth)*wave);
      float width=(.026+.136*depth)*clamp(lamp.z*5.,.2,1.);
      float path=exp(-dx/max(.006,width));
      float glimmer=smoothstep(.06,.38,wave+.14);
      float energy=clamp(lamp.z*5.,.15,1.)*(1.+fire*.72+score*.56);
      c+=vec3(1.,.45,.10)*path*(glimmer*1.12+.23)*energy;
      c+=vec3(.73,.45,.23)*max(wake,0.)+vec3(.15,.17,.20)*glimmer*depth;
      return c;
    }
    void main(){
      bool lake=screen.y<horizon;
      vec3 c=lake ? water(screen) : sky(screen);
      vec2 delta=(screen-lamp.xy)*vec2(aspect,1.);
      float distanceToLight=length(delta)/max(lamp.z,.003);
      float radiance=exp(-max(distanceToLight-.70,0.)*1.74);
      c+=vec3(1.,.38,.048)*radiance*(.64+.78*fire+.15*score);
      c+=vec3(.14,.045,.01)*fire;
      vec2 center=(screen-anchor)*vec2(aspect,1.);
      float bloomLight=smoothstep(.13,.35,bloom)*(1.-smoothstep(.56,.86,bloom));
      float dusk=bloomLight*(.26+.59*exp(-dot(center,center)*5.));
      c=mix(c,vec3(.105,.055,.172),dusk);
      if(rain>.01){
        vec2 p=vec2(screen.x*aspect-.13*screen.y,screen.y);
        float streaks=0.;
        for(int j=0;j<2;j++){
          float k=float(j);
          vec2 q=(p+vec2(.13*k,seconds*(.81+.31*k)))*vec2(112.-k*27.,8.+k*.7);
          q.y+=hash(vec2(floor(q.x),k))*5.4;
          vec2 cell=floor(q),f=fract(q);
          float seed=hash(cell);
          float blade=1.-smoothstep(.006,.076,abs(f.x-.12-.76*seed));
          streaks+=step(.72,seed)*blade*smoothstep(.48,.76,f.y)*(1.-smoothstep(.77,.81,f.y));
        }
        c+=vec3(.65,.82,1.)*rain*streaks*.35;
        c=mix(c,c*vec3(.8,.9,1.1),.65*rain);
      }
      c*=1.-.14*focus;
      float glow=length(center+vec2(0.,.10));
      c+=bloomLight*(vec3(1.,.36,.047)*exp(-glow*17.)+.073*vec3(1.,.58,.55)*exp(-glow*4.));
      float shade=mix(.68,.015,smoothstep(.21,.65,screen.x))*(1.-compact);
      shade+=.18*smoothstep(.86,1.,screen.y);
      c=mix(c,vec3(.055,.036,.095),clamp(shade,0.,.79));
      c=mix(c,vec3(.066,.041,.093),.8*(1.-smoothstep(0.,.13,screen.y)));
      c+=.009*(hash(gl_FragCoord.xy)-.5);
      gl_FragColor=vec4(pow(max(c,vec3(0.)),vec3(2.2)),1.);
      #include <colorspace_fragment>
    }
   `,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;
  return { mesh, uniforms };
}
