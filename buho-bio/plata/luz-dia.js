import * as T from 'three';
export function satinada(scene, body) {
    const fill = new T.HemisphereLight(0xfffbf4, 0xe6e6e5, 0);
    scene.add(fill);
    const keys = scene.children.filter((o) => o.isDirectionalLight).map((o) => [o, o.intensity]);
    const states = new Map();
    body.traverse((o) => {
        if (!o.isMesh || Array.isArray(o.material)) return;
        const m = o.material;
        if (states.has(m)) return;
        // Color lineal, rugosidad y metalicidad. Mantener libres las lentes y los iris.
        let v;
        if (/^Plata/.test(m.name)) v = [0.62, 0.62, 0.609, 0.54, 0.5];
        else if (/^Acero/.test(m.name)) v = [0.406, 0.432, 0.45, 0.57, 0.46];
        else if (/^Pavonado/.test(m.name)) v = [0.216, 0.25, 0.283, 0.54, 0.5];
        else if (/^Carbón/.test(m.name)) v = [0.074, 0.087, 0.107, 0.62, 0.29];
        else if (/^Zafiro/.test(m.name)) v = [0.112, 0.148, 0.185, 0.5, 0.39];
        else if (/^Bronce/.test(m.name)) v = [0.37, 0.218, 0.126, 0.48, 0.6];
        else if (/^Ámbar/.test(m.name)) v = [0.67, 0.428, 0.211, 0.476, 0.54];
        else if (/^Oro viejo/.test(m.name)) v = [0.58, 0.337, 0.133, 0.474, 0.66];
        else if (/^Oro claro/.test(m.name)) v = [0.73, 0.497, 0.227, 0.415, 0.72];
        if (v)
            states.set(m, {
                color: m.color.clone(),
                rough: m.roughness,
                metal: m.metalness,
                day: new T.Color().fromArray(v),
                v,
            });
    });
    let previous = -1;
    return function update(k) {
        if (Math.abs(previous - k) < 0.000001) return;
        previous = k;
        fill.intensity = k * 1.54;
        keys.forEach(([light, amount], i) => (light.intensity = amount * (1 - k * [0.31, 0.33, 0.71, 0.66][i])));
        for (const [m, s] of states) {
            m.color.lerpColors(s.color, s.day, k);
            m.roughness = T.MathUtils.lerp(s.rough, s.v[3], k);
            m.metalness = T.MathUtils.lerp(s.metal, s.v[4], k);
        }
    };
}
