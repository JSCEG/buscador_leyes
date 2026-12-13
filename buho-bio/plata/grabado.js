// The coordinates follow the moving feather, in its own local frame.
import { BufferAttribute } from 'three';
export function grabarAlas(root) {
    const finishes = new Map();
    root.traverse((o) => {
        if (!o.isMesh || !/^Pluma[0-6]_/.test(o.name)) return;
        const g = o.geometry,
            kind = +o.name[5],
            material = o.material;
        g.computeBoundingBox();
        const p = g.attributes.position,
            h = g.boundingBox.max.y,
            w = g.boundingBox.max.x;
        const xy = new Float32Array(p.count * 2);
        for (let i = 0; i < p.count; i++) {
            xy[2 * i] = p.getX(i) / w;
            xy[2 * i + 1] = p.getY(i) / h;
        }
        g.setAttribute('grabado', new BufferAttribute(xy, 2));
        if (!finishes.has(material)) {
            const m = material.clone();
            const amber = kind === 2 || kind === 3;
            if (amber) {
                m.color.setRGB(0.67, 0.307, 0.066);
                m.metalness = 0.86;
                m.roughness = 0.265;
                m.emissiveIntensity = 0.045;
            } else if (kind === 1 || kind === 0) {
                m.color.setRGB(0.115, 0.169, 0.24);
                m.roughness = 0.29;
            }
            m.onBeforeCompile = (shader) => {
                shader.vertexShader =
                    'attribute vec2 grabado; varying vec2 placa;\n' +
                    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nplaca=grabado;');
                shader.fragmentShader =
                    'varying vec2 placa;\n' +
                    shader.fragmentShader.replace(
                        '#include <color_fragment>',
                        `
          #include <color_fragment>
          float x=abs(placa.x);
          float y=placa.y;
          float edge=max(fwidth(x)*.62,.006);
          float pin=(1.-smoothstep(.034-edge,.034+edge,x))*smoothstep(.08,.32,y)*(1.-smoothstep(.89,1.,y));
          float v=(y-.15*x+.032*x*x)*17.;
          float dv=max(fwidth(v)*.55,.024);
          float mark=(1.-smoothstep(.035-dv,.035+dv,abs(fract(v)-.5)))*(1.-smoothstep(.22,.72,dv));
          float trace=mark*smoothstep(.04,.15,x)*(1.-smoothstep(.67,.94,x))*smoothstep(.14,.45,y);
          diffuseColor.rgb*=.94-.54*trace+.16*y;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.53,.23),pin*.81);
       `,
                    );
            };
            finishes.set(material, m);
        }
        o.material = finishes.get(material);
    });
}
