import {
  BufferAttribute,
  BufferGeometry,
  Group,
  LatheGeometry,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { brocade } from "./brocade";

export type Light = {
  seconds: { value: number };
  fire: { value: number };
  night: { value: number };
  bend: { value: number };
  focus: { value: number };
  score: { value: number };
};

const pi = Math.PI;
const vertex = `
 varying vec3 n,eye;
 varying vec2 tex;
 void main() {
   tex = uv;
   n = normalMatrix * normal;
   vec4 p = modelViewMatrix * vec4(position,1.);
   eye = -p.xyz;
   gl_Position = projectionMatrix * p;
 }
`;

const silkFragment = `
 uniform sampler2D embroidery;
 uniform float seconds, fire, night, score;
 varying vec3 n,eye;
 varying vec2 tex;
 float rand(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 void main(){
   vec3 N=normalize(n);
   vec3 V=normalize(eye);
   float rim=1.-max(dot(N,V),0.);
   float height=2.*tex.y-1.;
   vec2 paint=texture2D(embroidery,tex).rg;
   float flicker=.013*sin(seconds*4.7)+.009*sin(seconds*9.1)+.006*sin(seconds*16.);
   float beam=clamp(1.-abs(height+.18+flicker)*.74-.58*pow(rim,1.4)+flicker,0.,1.);
   float rib=pow(.5+.5*cos(tex.x*100.531),8.);
   float seam=pow(.5+.5*cos(tex.x*100.531),150.);
   float weave=sin(tex.y*730.)*.014+sin(tex.y*377.)*.018;
   float thread=1.-smoothstep(.0,.09,abs(fract(tex.y*44.)-.5));
   float grain=rand(floor(tex*vec2(1380.,550.)));
   vec3 cherry=vec3(.24,.012,.055);
   vec3 base=mix(cherry,vec3(.92,.155,.024),smoothstep(.02,.56,beam));
   base=mix(base,vec3(1.,.59,.09),smoothstep(.44,.88,beam));
   base=mix(base,vec3(1.,.905,.50),smoothstep(.75,1.02,beam));
   base+=vec3(.12,.055,.068)*pow(rim,2.);
   float shine=pow(max(dot(N,normalize(vec3(-.52,.62,.78))),0.),14.);
   base+=shine*vec3(.33,.22,.15);
   float glint=pow(.5+.5*sin(tex.x*65.+tex.y*10.+seconds*.54+V.x*4.),6.);
   vec3 gilt=mix(vec3(.91,.44,.085),vec3(1.,.96,.61),.6*glint+.4*beam);
   base=mix(base,vec3(.25,.028,.021)+vec3(.34,.109,.018)*beam,.9*paint.r);
   base=mix(base,gilt,paint.g);
   base*=1.-rib*.075-seam*.22+weave-thread*.076+(grain-.5)*.101;
   base+=pow(rim,7.)*vec3(.65,.21,.025);
   base*=1.-night*.065;
   base+=vec3(.14,.116,.04)*beam*score;
   base+=vec3(.97,.84,.46)*fire*(.26+.73*beam);
   gl_FragColor=vec4(pow(max(base,vec3(0.)),vec3(2.2)),1.);
   #include <colorspace_fragment>
 }
`;

// Horizontal ribs support sixteen gently bowed silk panels.
function bodyGeometry() {
  const columns = 192,
    rows = 112;
  const vertices = [],
    normals = [],
    coords = [],
    indices = [];
  function radial(a: number, t: number) {
    return (
      Math.pow(1 - 0.93 * t * t, 0.565) *
      (1 + 0.068 * t) *
      (0.985 - 0.015 * Math.cos(16 * a))
    );
  }
  for (let j = 0; j <= rows; j++) {
    const t = (2 * j) / rows - 1;
    for (let i = 0; i <= columns; i++) {
      const theta = ((2 * i) / columns - 1) * pi;
      const r = radial(theta, t);
      const x = Math.sin(theta),
        z = Math.cos(theta);
      vertices.push(r * x, t * 1.015, r * z);
      coords.push(i / columns, j / rows);
      // Analytical tangents keep the UV seam invisible while rotating.
      const slope =
        (radial(theta, t + 0.0005) - radial(theta, t - 0.0005)) / 0.001015;
      const curl =
        (0.24 * Math.sin(theta * 16)) / (0.985 - 0.015 * Math.cos(theta * 16));
      normals.push(x - z * curl, -slope, z + x * curl);
      const a = j * (columns + 1) + i,
        b = a + columns + 1;
      if (i < columns && j < rows) indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(vertices), 3),
  );
  g.setAttribute("normal", new BufferAttribute(new Float32Array(normals), 3));
  g.normalizeNormals();
  g.setAttribute("uv", new BufferAttribute(new Float32Array(coords), 2));
  g.setIndex(indices);
  return g;
}

function turn(profile: number[][], segments = 64) {
  return new LatheGeometry(
    profile.map(([x, y]) => new Vector2(x, y)),
    segments,
  );
}
function ring(radius: number, tube: number, y: number) {
  return new TorusGeometry(radius, tube, 7, 60)
    .rotateX(pi / 2)
    .translate(0, y, 0);
}
function join(parts: BufferGeometry[]) {
  const merged = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return merged;
}
function hardware() {
  const parts: BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    const cap = turn([
      [0.001, 0.954],
      [0.32, 0.96],
      [0.342, 0.98],
      [0.33, 1.002],
      [0.29, 1.018],
      [0.267, 1.066],
      [0.248, 1.088],
      [0.188, 1.099],
      [0.15, 1.129],
      [0.117, 1.165],
      [0.08, 1.19],
      [0.001, 1.198],
    ]);
    if (side < 0) cap.rotateZ(pi);
    parts.push(
      cap,
      ring(0.34, 0.012, 0.982 * side),
      ring(0.282, 0.012, 1.057 * side),
      ring(0.246, 0.012, 1.094 * side),
      ring(0.126, 0.012, 1.16 * side),
    );
    for (let i = 0; i < 32; i++) {
      const a = (i * pi) / 16;
      parts.push(
        new SphereGeometry(0.014, 7, 5)
          .scale(1, 1.4, 1)
          .translate(0.284 * Math.cos(a), side * 1.029, 0.284 * Math.sin(a)),
      );
    }
  }
  parts.push(
    new TorusGeometry(0.105, 0.016, 9, 36).translate(0, 1.256, 0),
    new TorusGeometry(0.067, 0.012, 8, 28)
      .rotateY(pi / 2)
      .translate(0, -1.23, 0),
  );
  return join(parts);
}

const brassFragment = `
 uniform float fire, night;
 varying vec3 n,eye;
 varying vec2 tex;
 void main(){
  vec3 N=normalize(n);
  vec3 V=normalize(eye);
  vec3 R=reflect(-V,N);
  float bands=.5+.5*sin(R.y*12.+R.x*1.3);
  float spec=pow(max(dot(R,normalize(vec3(-.58,.52,.83))),0.),26.);
  float edge=pow(1.-abs(dot(V,N)),3.);
  float sky=smoothstep(-.45,.78,R.y);
  float stripe=pow(max(0.,1.-abs(R.x+.36)),11.);
  vec3 col=mix(vec3(.073,.019,.008),vec3(.74,.31,.056),.12+sky*.52+.31*bands);
  col+=vec3(1.,.72,.36)*(stripe+spec*1.8+edge*.62+.3*fire);
  col+=vec3(.31,.12,.021)*smoothstep(.64,1.,-R.y);
  col+=vec3(.15,.13,.27)*night*edge;
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }
`;

function fringe(light: Light) {
  const joint = new Group();
  joint.position.y = -1.257;
  const knot = join([
    new TorusGeometry(0.049, 0.01, 7, 24).translate(0, -0.042, 0),
    turn(
      [
        [0.001, -0.331],
        [0.046, -0.3],
        [0.056, -0.246],
        [0.031, -0.202],
        [0.029, -0.096],
        [0.001, -0.068],
      ],
      28,
    ),
    ring(0.054, 0.013, -0.254),
    ring(0.047, 0.008, -0.222),
  ]);
  const bead = turn(
    [
      [0.001, -0.21],
      [0.057, -0.176],
      [0.066, -0.148],
      [0.052, -0.108],
      [0.001, -0.087],
    ],
    36,
  );
  const tassel = turn(
    [
      [0.077, -0.77],
      [0.068, -0.54],
      [0.061, -0.31],
      [0.056, -0.25],
    ],
    112,
  );
  const position = tassel.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) < -0.7)
      position.setY(i, position.getY(i) - 0.04 * Math.sin(i * 19));
  }
  const strands = new ShaderMaterial({
    uniforms: light,
    vertexShader: vertex
      .replace(
        "vec4 p = modelViewMatrix * vec4(position,1.);",
        `
   vec3 displaced=position;
   float tip=pow(max(0.,-position.y-.25),2.);
   displaced.x+=tip*(bend+.065*sin(seconds*2.+position.y*7.));
   displaced.z+=tip*.06*cos(seconds*2.3+position.y*8.);
   vec4 p=modelViewMatrix*vec4(displaced,1.);
  `,
      )
      .replace(
        "varying vec3 n,eye;",
        "uniform float seconds,bend; varying vec3 n,eye;",
      ),
    fragmentShader: `
    varying vec3 n,eye;
    varying vec2 tex;
    void main(){
      float grain=sin(tex.x*400.)*.09+cos(tex.x*870.)*.13;
      float gleam=pow(max(dot(normalize(n),normalize(vec3(-.55,.17,.84))),0.),6.);
      float brightness=.45+grain+.45*gleam+.13*tex.y;
      gl_FragColor=vec4(vec3(.9,.072,.027)*brightness+vec3(.15,.068,.009)*gleam,1.);
      #include <colorspace_fragment>
    }`,
  });
  const ruby = new ShaderMaterial({
    uniforms: light,
    vertexShader: vertex,
    fragmentShader: `
  varying vec3 n,eye;
  void main(){
   float s=max(dot(normalize(n),normalize(vec3(-.44,.64,.78))),0.);
   gl_FragColor=vec4(vec3(.16,.004,.018)+vec3(.66,.04,.002)*s+vec3(1.,.88,.5)*pow(s,24.),1.);
   #include <colorspace_fragment>
  }`,
  });
  joint.add(new Mesh(tassel, strands), new Mesh(bead, ruby));
  return { joint, knot };
}

export function createLamp(light: Light) {
  const group = new Group();
  const embroidery = brocade();
  const silk = new ShaderMaterial({
    uniforms: { ...light, embroidery: { value: embroidery } },
    vertexShader: vertex,
    fragmentShader: silkFragment,
  });
  const brass = new ShaderMaterial({
    uniforms: light,
    vertexShader: vertex,
    fragmentShader: brassFragment,
  });
  const { joint, knot } = fringe(light);
  joint.add(new Mesh(knot, brass));
  group.add(new Mesh(bodyGeometry(), silk), new Mesh(hardware(), brass), joint);
  return { group, joint, embroidery };
}
