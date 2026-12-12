import {
  AdditiveBlending,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  Points,
  ShaderMaterial,
} from "three";

function seed(i: number, j: number) {
  const x = Math.sin(i * 21.25 + j * 54.19) * 45213.83;
  return x - Math.floor(x);
}

// One curved surface per petal. Edge sparks and silk share this deformation
// so they meet as the flower opens, before dispersing into individual lights.
const petal = `
 uniform float bloom,seconds,height;
 vec3 blossom(vec3 coord){
  float s=coord.x,t=coord.y,k=coord.z;
  float open=smoothstep(.03,.40,bloom-.022*abs(k));
  float axis=k*.455*(.22+.78*open);
  float lengthAlong=(1.92-.17*abs(k))*(.54+.46*open);
  float arc=sin(t*3.1415926);
  float w=s*pow(max(arc,0.),.92)*lengthAlong*.215*(1.-.32*t)*open;
  float h=t*lengthAlong;
  float z=.06*abs(k)+.25*arc*(1.-s*s)+.19*t*t;
  vec3 p=vec3(w*cos(axis)+h*sin(axis),h*cos(axis)-w*sin(axis)-.64,z);
  p.y+=.10*sin(bloom*4.)+.20*smoothstep(.43,.86,bloom);
  p.x+=.05*p.z*sin(seconds);
  return p;
 }
`;

export function createLotus(uniforms: {
  bloom: { value: number };
  seconds: { value: number };
  height: { value: number };
}) {
  const lotus = new Group();
  const tiles = [],
    indices = [],
    traces = [],
    random = [];
  const rows = 52,
    cols = 12;
  for (let k = -3; k <= 3; k++) {
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const n = tiles.length / 3;
        tiles.push((2 * i) / cols - 1, j / rows, k);
        if (i < cols && j < rows)
          indices.push(
            n,
            n + 1,
            n + cols + 1,
            n + cols + 1,
            n + 1,
            n + cols + 2,
          );
      }
    for (let j = 0; j < 200; j++) {
      const i = (k + 3) * 200 + j;
      const s = (j % 2 ? -1 : 1) * (j % 5 ? 1 : 0.6);
      traces.push(s, seed(i, 1), k);
      random.push(seed(i, 3), seed(i, 4), seed(i, 5));
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(tiles, 3));
  g.setIndex(indices);
  const petals = new Mesh(
    g,
    new ShaderMaterial({
      uniforms,
      side: DoubleSide,
      forceSinglePass: true,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      vertexShader:
        petal +
        `
    varying vec3 leaf;
    void main(){
      leaf=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(blossom(position),1.);
    }`,
      fragmentShader: `
    varying vec3 leaf;
    uniform float seconds,bloom;
    void main(){
      float s=abs(leaf.x), t=leaf.y;
      float edge=1.-smoothstep(.0,.065,1.-s);
      float veins=pow(.5+.5*cos(leaf.x*27.+t*3.),16.);
      float pulse=.5+.5*sin(t*14.-seconds*6.+leaf.z*.9);
      float reveal=smoothstep(.12,.37,bloom-t*.084)*(1.-smoothstep(.53,.69,bloom));
      float a=.085+edge*.85+.3*pow(s,6.)+veins*pulse*.14+.26*pow(t,7.);
      vec3 color=mix(vec3(1.,.22,.065),vec3(1.,.89,.43),edge*.62+.38*t);
      gl_FragColor=vec4(color,reveal*a);
    }`,
    }),
  );
  petals.frustumCulled = false;
  petals.renderOrder = 3;

  const cloud = new BufferGeometry();
  cloud.setAttribute("position", new Float32BufferAttribute(traces, 3));
  cloud.setAttribute("seed", new Float32BufferAttribute(random, 3));
  const sparks = new Points(
    cloud,
    new ShaderMaterial({
      uniforms,
      blending: AdditiveBlending,
      depthWrite: false,
      transparent: true,
      vertexShader:
        petal +
        `
   attribute vec3 seed;
   varying float intensity,kind;
   void main(){
    float p=clamp((bloom-seed.x*.065)*1.075,.0,1.);
    float phi=seed.y*6.283+seconds*.73;
    vec3 scatter=vec3(cos(phi),seed.z-.26,sin(phi));
    vec3 start=vec3(cos(phi)*.52,-.18-p*1.15,sin(phi)*.52);
    vec3 point=mix(start,blossom(position),smoothstep(0.,.326,p));
    point+=(seed-.5)*.062;
    point+=scatter*smoothstep(.604,1.,p)*(1.+seed.x*2.8);
    point.y+=smoothstep(.604,1.,p)*1.23;
    vec4 mv=modelViewMatrix*vec4(point,1.);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=max(2.,height*.010*(.23+seed.z*seed.z)*9./(-mv.z));
    intensity=smoothstep(0.,.26,p)*(1.-smoothstep(.69,1.,p));
    intensity*=.55+.45*sin(seconds*8.+seed.y*33.);
    kind=seed.x;
   }`,
      fragmentShader: `
    varying float intensity,kind;
   void main(){
     vec2 q=gl_PointCoord-.5;
     float a=1.-smoothstep(.01,.49,length(q));
     gl_FragColor=vec4(mix(vec3(1.,.38,.063),vec3(1.,.98,.69),kind),intensity*a);
   }`,
    }),
  );
  sparks.frustumCulled = false;
  sparks.renderOrder = 4;
  lotus.add(petals, sparks);
  lotus.visible = false;
  return lotus;
}
