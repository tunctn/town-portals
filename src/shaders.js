import * as T from "three";

// GLSL for three.js; the water functions are easy to port. Uniforms: time, close (0..1), enter (0..1), night (0..1).

// The moving sheet, shared by the view and the mirror.
const WATER = `
      float hash(float n){ return fract(sin(n*127.1)*43758.5453); }
      float value(vec2 p){
        vec2 i=floor(p), f=fract(p); f*=f*(3.-2.*f);
        float n=i.x+57.*i.y;
        return mix(mix(hash(n),hash(n+1.),f.x), mix(hash(n+57.),hash(n+58.),f.x), f.y);
      }
      float height(vec2 p){
        float r=length(p);
        // Standing swell from the middle.
        float h=sin(r*34.-time*4.2)*.35*exp(-r*1.4);
        // Drops: each a ring that spreads, fades and falls somewhere new.
        for(int k=0;k<5;k++){
          float phase=time*.34+float(k)*.2;
          float id=floor(phase)*7.+float(k), age=fract(phase);
          vec2 at=(vec2(hash(id),hash(id+3.))-.5)*1.3;
          float d=length(p-at)-age*1.15;
          h+=.7*sin(d*38.)*exp(-d*d*80.)*(1.-age)*(1.-age)*smoothstep(0.,.06,age);
        }
        // Small restless chop.
        h+=(value(p*9.+vec2(time*.9,-time*.6))+value(p*15.-vec2(time*.7,time*1.1))-1.)*.12;
        // Going through throws a heavy splash from the middle.
        float front=r-enter*1.5;
        h+=enter*5.*sin(front*30.)*exp(-front*front*22.);
        return h;
      }
`;

// The picture from the other side, seen through a standing sheet of water, as
// in a star gate: rings run out from the middle and from stray drops, bend the
// picture and catch the light. The picture itself never sways or turns.
export function screenMaterial(map, uniforms, brightness = 1) {
  return new T.ShaderMaterial({
    uniforms: { ...uniforms, map: { value: map }, brightness: { value: brightness } },
    toneMapped: false,
    vertexShader: `varying vec2 st;
      void main(){ st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 st;
      uniform sampler2D map; uniform float time, close, enter, night, brightness;
      ${WATER}
      void main(){
        vec2 p=st*2.-1.;
        float r=length(p);
        const vec2 e=vec2(.006,0.);
        vec2 slope=vec2(height(p+e.xy)-height(p-e.xy), height(p+e.yx)-height(p-e.yx))/(2.*e.x);
        float force=1.+.7*close+2.*enter;
        // Calm at the rim, where the sheet meets the frame.
        float inside=1.-smoothstep(.86,1.,r);
        vec2 bend=slope*.00026*force*inside;
        vec2 at=st+bend;
        vec3 col=vec3(texture2D(map,at+bend*.12).r, texture2D(map,at).g, texture2D(map,at-bend*.12).b);
        vec3 n=normalize(vec3(-slope*.045*force,1.));
        float glint=pow(max(0.,dot(n,normalize(vec3(-.45,.6,.66)))),18.);
        float crest=smoothstep(.25,1.6,height(p));
        col=mix(col,col*vec3(.74,.9,1.08),.5);
        col+=vec3(.5,.75,1.)*(glint*.34+crest*.16)*inside;
        float rim=smoothstep(.7,1.,r);
        col=mix(col,vec3(.42,.68,1.)*(.8+.5*value(p*7.+time*1.4)),rim*rim*(.55+.25*close));
        col=mix(col,vec3(1.4),enter*enter*enter);
        gl_FragColor=vec4(col*brightness*mix(1.,.55,night),1.);
        #include <colorspace_fragment>
      }`,
  });
}

// For a town with no picture: the same sheet as liquid metal. It mirrors the
// host's environment map and takes its lights.
export function mirrorMaterial(uniforms) {
  const material = new T.MeshStandardMaterial({ color: 0xc4ced8, metalness: 1, roughness: 0.24, envMapIntensity: 0.9 });
  material.onBeforeCompile = (s) => {
    for (const name of ["time", "close", "enter", "night"]) s.uniforms[name] = uniforms[name];
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 sheet; varying vec3 across, upward;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nsheet=uv; across=normalMatrix*vec3(1.,0.,0.); upward=normalMatrix*vec3(0.,1.,0.);");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec2 sheet; varying vec3 across, upward;
        uniform float time, close, enter, night;
        ${WATER}`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `vec2 p=sheet*2.-1.;
        const vec2 e=vec2(.006,0.);
        vec2 slope=vec2(height(p+e.xy)-height(p-e.xy), height(p+e.yx)-height(p-e.yx))/(2.*e.x);
        slope*=.035*(1.+.7*close+2.*enter)*(1.-smoothstep(.86,1.,length(p)));
        normal=normalize(normal-normalize(across)*slope.x-normalize(upward)*slope.y);`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        float edge=smoothstep(.7,1.,length(sheet*2.-1.));
        totalEmissiveRadiance+=vec3(.2,.33,.5)*edge*edge*(.5+.5*night)+vec3(1.4)*enter*enter*enter;`,
      )
      // A sun in a small environment map turns into bright squares: cap it.
      .replace("#include <opaque_fragment>", "outgoingLight=min(outgoingLight,vec3(1.3));\n#include <opaque_fragment>");
  };
  material.customProgramCacheKey = () => "portal-mirror";
  return material;
}

// Soft radial or boxed gradient on the paving.
export function pool(width, depth, colour, opacity, blending = T.NormalBlending) {
  const material = new T.ShaderMaterial({
    uniforms: { colour: { value: new T.Color(colour) }, opacity: { value: opacity }, sharp: { value: blending === T.NormalBlending ? 1 : 0 } },
    vertexShader: `varying vec2 st; void main(){ st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 st; uniform vec3 colour; uniform float opacity, sharp;
      void main(){ vec2 p=abs(st*2.-1.); float d=mix(length(p),length(pow(p,vec2(3.))),sharp);
        gl_FragColor=vec4(colour,opacity*(1.-smoothstep(.15,1.,d)));
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(width, depth).rotateX(-Math.PI / 2), material);
  mesh.position.y = 0.012;
  mesh.userData.noShadow = true;
  return mesh;
}

// The lit funnel between the stone and the glass.
export function funnelMaterial(uniforms) {
  return new T.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec3 local; void main(){ local=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 local; uniform float night, time, close;
      void main(){
        float k=clamp((length(local.xy)-.875)/.12,0.,1.);
        float band=exp(-pow((k-.38)*2.6,2.));
        float breathe=1.+.05*close*sin(time*2.2);
        vec3 col=vec3(1.,.955,.89)*(.55+1.5*band)*breathe*mix(1.,1.15,night);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
    side: T.DoubleSide,
    toneMapped: false,
  });
}
