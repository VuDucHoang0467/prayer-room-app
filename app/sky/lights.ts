import { createLotus } from "./lotus";
import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  Points,
  ShaderMaterial,
  Vector2,
} from "three";
import type { Light } from "./lamp";

function seed(i: number, j: number) {
  const x = Math.sin(i * 82.2 + j * 54.19) * 45213.83;
  return x - Math.floor(x);
}

const shared = `
 uniform float seconds,night,fire,height,aspect,count,bloom,score,travel,compact;
 uniform vec2 look;
 varying float intensity,kind;
`;

// Each recent prayer has a small travelling lantern. Cap the number on
// screen to protect legibility in very active rooms.
export function createLights(light: Light) {
  const uniforms = {
    ...light,
    height: { value: 800 },
    aspect: { value: 1 },
    look: { value: new Vector2() },
    count: { value: 12 },
    travel: { value: 0 },
    compact: { value: 0 },
    bloom: { value: 0 },
  };
  const ids = [],
    coords = [];
  for (let i = 0; i < 225; i++) {
    coords.push(seed(i, 5), seed(i, 1), seed(i, 2));
    ids.push(i);
  }
  const cloud = new BufferGeometry();
  cloud.setAttribute("position", new Float32BufferAttribute(coords, 3));
  cloud.setAttribute("serial", new Float32BufferAttribute(ids, 1));
  const ambient = new Points(
    cloud,
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader:
        shared +
        `
    attribute float serial;
    void main(){
     vec3 p=position;
     float along=fract(p.y+seconds*(.013+p.z*.017));
     kind=serial<28.?1.:0.;
     float x=p.x+.027*sin(seconds*.29+p.z*80.);
     float y=.22+.85*along;
     float size=height*(.002+pow(p.z,4.)*.011)*(1.+score*.88);
     intensity=.19+score*.68+.73*pow(.5+.5*sin(seconds*2.+p.y*77.),2.);
     if(kind>.5){
       intensity=(1.-step(count,serial))*(.7+p.z*.29);
       // Distribute across the sky, keeping the reading column quiet.
       x=fract(.106+serial*.618)+.025*sin(seconds*.2+p.z*80.);
       if(compact<.5)x=.42+x*.55;
       size=height*(.039+.084*pow(p.z,2.6));
     }
     vec2 xy=vec2(x,y)+look*(.005+.025*p.z);
     vec2 center=vec2(mix(.75,.5,compact),.53);
     float parallax=travel*(.18+p.z*p.z*.82);
     xy+=parallax*(xy-center)*.88;
     xy.y-=parallax*.14;
     size*=1.+parallax*2.4;
     intensity*=smoothstep(.0,.12,along)*(1.-smoothstep(.78,1.,along));
     if(compact<.5)intensity*=.24+.76*smoothstep(.3,.54,x);
     gl_Position=vec4(xy*2.-1.,.998,1.);
     gl_PointSize=max(2.,size);
    }`,
      fragmentShader:
        shared +
        `
    void main(){
      if(intensity<.003)discard;
      vec2 q=gl_PointCoord-.5;
      float d=length(q);
      vec3 color=mix(vec3(1.,.69,.19),vec3(.59,.89,1.),night*.65);
      float a=1.-smoothstep(.0,.49,d);
      if(kind>.5){
        float body=1.-smoothstep(.10,.123,length(q*vec2(1.1,.91)));
        float band=1.-smoothstep(.013,.023,abs(q.y-.095));
        float thread=(1.-smoothstep(.005,.011,abs(q.x-.005*sin(seconds*1.42))))*step(.113,q.y)*(1.-step(.20,q.y));
        a=exp(-d*8.)*.64+body*.82+band*body*.32+thread*.79;
        color=mix(vec3(1.,.32,.042),vec3(1.,.85,.38),body*smoothstep(-.14,.11,q.y));
      }
      gl_FragColor=vec4(color,a*intensity);
    }`,
    }),
  );
  ambient.frustumCulled = false;

  const lotus = createLotus(uniforms);
  return { ambient, lotus, uniforms };
}
