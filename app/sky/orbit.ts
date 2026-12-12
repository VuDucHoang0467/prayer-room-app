import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  Points,
  ShaderMaterial,
} from "three";
import type { Light } from "./lamp";

// Ribbons in world space pass in front of and behind the silk. Depth testing
// clips the far side against the model, including during a drag.
export function createOrbit(light: Light, height: { value: number }) {
  const data = [];
  for (let i = 0; i < 2600; i++) {
    const rnd = Math.sin(i * 37.17) * 10205.81;
    data.push(i / 2600, rnd - Math.floor(rnd), i % 2);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(data, 3));
  const orbit = new Points(
    geometry,
    new ShaderMaterial({
      uniforms: { ...light, height },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: `
    varying float energy,spark;
    uniform float height,seconds,focus,score;
    void main(){
      float phase=position.x,seed=position.y,layer=position.z;
      float t=seconds;
      float breath=.5+.5*sin(.733*t);
      float a=phase*6.283185+(.25+.09*layer)*t;
      float r=(1.32+.13*layer+.13*breath+.081*score)*(.68+.32*focus);
      float spread=(seed-.5)*(.029+.107*pow(.5+.5*cos(a*3.-t),3.));
      r+=spread;
      vec3 p=vec3(r*cos(a),.0,r*sin(a));
      p.y=-.37+(.35+.14*layer)*cos(a+.48*sin(t*.54))+.093*sin(a*2.+t*.71)+spread;
      p.y+=.19*layer+.16*sin(t*.63);
      // Broader trails near the tips and quick glints running with the flow.
      float tail=fract(phase*2.-.23*t+.42*layer);
      energy=.15+.6*pow(tail,2.)+.43*pow(tail,11.);
      spark=pow(seed,14.);
      energy*=focus*(.58+spark*.6+score*.68);
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_PointSize=max(1.5,height*(.004+.014*spark)*9./(-mv.z));
      gl_Position=projectionMatrix*mv;
    }`,
      fragmentShader: `
    varying float energy,spark;
    void main(){
      float d=length(gl_PointCoord-.5);
      float glow=(1.-smoothstep(.0,.5,d));
      gl_FragColor=vec4(mix(vec3(1.,.51,.115),vec3(1.,1.,.77),spark),energy*glow);
    }`,
    }),
  );
  orbit.renderOrder = 2;
  orbit.frustumCulled = false;
  orbit.visible = false;
  return orbit;
}
