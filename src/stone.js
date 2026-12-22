import * as T from "three";

// Cast concrete: a CC0 rock scan on three planes plus procedural aggregate.
// colour/data are textures (data: R height, G roughness).

// Rock 004, projected on three planes in the portal's own metres.
export function stone({ colour, data, uniforms, tint, scale = 1.8, roughness = 0.75, halo = false }) {
  const material = new T.MeshStandardMaterial({ color: tint, roughness });
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { stoneColour: { value: colour }, stoneData: { value: data }, night: uniforms.night });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 local, localNormal;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nlocal = position; localNormal = normal;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 local, localNormal;
        uniform sampler2D stoneColour, stoneData; uniform float night;
        float hash3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        // Round grains of one cell size, faded out before they can shimmer.
        float grains(vec3 p, float cell, float share){
          vec3 g=p/cell, id=floor(g);
          vec3 at=fract(g)-.5-(vec3(hash3(id),hash3(id+7.),hash3(id+13.))-.5)*.4;
          float dot_=step(1.-share,hash3(id+31.))*(1.-smoothstep(.22,.42,length(at)));
          return dot_*(1.-smoothstep(.4,1.1,length(fwidth(p))/cell));
        }
        vec3 triplanar(sampler2D map, vec3 p, vec3 w){
          return texture2D(map,p.zy).rgb*w.x+texture2D(map,p.xz).rgb*w.y+texture2D(map,p.xy).rgb*w.z;
        }`,
      )
      .replace(
        "#include <map_fragment>",
        `vec3 w=pow(abs(normalize(localNormal)),vec3(4.)); w/=w.x+w.y+w.z;
        vec3 q=local/${scale.toFixed(2)};
        float grain=dot(triplanar(stoneColour,q,w),vec3(.213,.715,.072));
        float speck=dot(triplanar(stoneColour,q*3.7+.31,w),vec3(.213,.715,.072));
        float cloud=dot(triplanar(stoneColour,q*.23+.57,w),vec3(.213,.715,.072));
        diffuseColor.rgb*=clamp(1.+1.5*(grain-.3)+1.1*(speck-.3)+.7*(cloud-.3),.55,1.6);
        vec3 stoneInfo=triplanar(stoneData,q,w);
        mat3 turn=mat3(.8,.36,-.48,-.6,.48,-.64,0.,.8,.6);
        float pore=grains(turn*local,.031,.05), flint=grains(turn*turn*local,.008,.2), mica=grains(local+7.7,.005,.18);
        diffuseColor.rgb*=(1.-.34*pore)*(1.-.24*flint)*(1.+.4*mica);`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "float roughnessFactor=clamp(roughness+.5*(stoneInfo.g-.5),.35,.95);",
      )
      .replace(
        "#include <normal_fragment_maps>",
        `{ // Fine relief from the scan height.
          vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition);
          vec3 r1=cross(sy,normal), r2=cross(normal,sx);
          float det=dot(sx,r1);
          float h=stoneInfo.r*.0025-pore*.0016;
          vec3 grad=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);
          normal=normalize(abs(det)*normal-grad);
        }`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        halo
          ? `#include <emissivemap_fragment>
          float d=max(0.,length(local.xy)-1.03);
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.93,.82)*exp(-d*11.)*(.55+1.1*night)*step(.2,local.z);`
          : "#include <emissivemap_fragment>",
      );
  };
  material.customProgramCacheKey = () => "portal-stone" + scale + halo;
  return material;
}

