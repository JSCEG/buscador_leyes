import * as T from 'three';
import { angulosAla, PLUMAS_ALA, ALA, D2R, suave, lerp } from '../modelo.js';
const Z = new T.Vector3(0, 0, 1),
    V = T.Vector3;
const grupos = [
    ['radio', 'guinda'],
    ['mano', 'larga'],
    ['radio', 'cristal'],
    ['mano', 'cristal'],
    ['radio', 'hoja'],
    ['mano', 'hoja'],
    ['humero', 'hoja'],
];
export const capas = grupos.map(([h, c]) => PLUMAS_ALA.filter((p) => p.hueso === h && p.clase === c));
export const alasNodos = [
    [199, 187, 200, 188, 201, 189, 210],
    [245, 234, 246, 235, 247, 236, 256],
];

// Both the exported clip and the interactive viewer use this pose function.
export function motor(root) {
    const all = {};
    root.traverse((o) => {
        all[o.name] = o;
    });
    const alas = [1, -1].map((lado, q) => {
        const get = (n) => all[n + q],
            huesos = { humero: get('Brazo'), radio: get('Codo'), mano: get('Mano') };
        const engranes = [0, 1, 2].map((i) => get('Rueda' + i + '_'));
        const plumas = capas.flatMap((l, j) =>
            l.map((p, i) => ({ p, m: get('Pluma' + j + '_' + i + '_'), i, n: l.length })),
        );
        return {
            lado,
            plumas,
            huesos,
            plano: get('Ala'),
            casquillo: get('Casquillo'),
            engranes,
            pata: get('Pata'),
            plumon: get('Oreja'),
            ojo: get('Pupila'),
            reloj: get('Reloj'),
        };
    });
    const cola = [9, 7, 5].flatMap((n, j) =>
        Array.from({ length: n }, (_, i) => ({
            m: all['Cola' + j + '_' + i],
            d: i - (n - 1) * 0.5,
            base: [5.5, 6, 9][j],
            fin: [15, 16, 18][j],
        })),
    );
    const { Cuello, Torax, Vuelo, Minutero, Anillo, Abanico } = all;
    const tau = 2 * Math.PI;
    return function posar({
        t,
        a,
        yaw = 0,
        pitch = 0,
        roll = 0,
        gazeX = 0,
        gazeY = 0,
        night = 0,
        boost = 0,
        phase = t,
        caricia = 0,
    }) {
        const res = Math.sin(t * 1.63),
            lift = suave((a - 0.14) / 0.8),
            g = angulosAla(a);
        const flutter = lift * (0.051 * Math.sin(t * 2.6) - 0.024 + 0.013 * Math.sin(t * 5.2 + 0.4));
        Vuelo.position.y = lift * (0.253 - 0.045 * Math.sin(t * 2.6 - 0.55));
        Vuelo.rotation.x = 0.042 * lift;
        Torax.scale.set(1 + 0.009 * res, 1 + 0.006 * res, 1 + 0.014 * res);
        Cuello.rotation.set(pitch + 0.011 * Math.sin(t * 1.16), yaw, roll + 0.015 * Math.sin(t * 0.89), 'YXZ');
        Cuello.position.y = 0.72 + 0.012 * res + 0.012 * lift - 0.035 * caricia;
        Minutero.rotation.z = (phase * tau) / 12;
        Anillo.rotation.z = (-phase * tau) / 8;
        for (let q = 0; q < 2; q++) {
            const { lado, plumas, huesos, plano, casquillo, engranes, pata, plumon, ojo, reloj } = alas[q];
            const h = g.humero * D2R + flutter,
                r = g.radio * D2R + 1.5 * flutter,
                m = g.mano * D2R + 1.8 * flutter;
            plano.rotation.set(g.inclina, g.giro * D2R, 0, 'XYZ');
            huesos.humero.rotation.z = h;
            huesos.radio.rotation.z = r - h;
            huesos.mano.rotation.z = m - r;
            casquillo.rotation.z = h * 0.25;
            pata.rotation.x = -0.29 * lift;
            plumon.rotation.z =
                lado * (0.026 * Math.sin(t * 1.65 + 0.28 * q) + 0.038 * boost + 0.04 * lift - 0.082 * caricia);
            const pupila = 1 + 0.08 * night - 0.055 * boost + 0.013 * Math.sin(t * 1.76);
            ojo.scale.set(pupila, pupila, 1);
            ojo.position.x = gazeX * 0.012;
            ojo.position.y = -gazeY * 0.008;
            const angle = (phase * tau) / 8 + lift * 0.92;
            engranes[0].rotation.z = angle;
            engranes[1].rotation.z = (-angle * 32) / 23;
            engranes[2].rotation.z = (angle * 32) / 16;
            reloj.rotation.z = -angle * 0.35;
            for (const { p, m: obj, i, n } of plumas) {
                const k = suave(a * 1.25 - (0.25 * i) / n);
                const bone = p.hueso === 'humero' ? h : p.hueso === 'radio' ? r : m;
                obj.rotation.z = (lerp(p.plegada, p.abierta, k) - 90) * D2R - bone + flutter * (0.75 + (1.1 * i) / n);
                if (p.clase === 'larga') obj.scale.y = lerp(0.76, 1, k);
            }
        }
        for (const { m, d, base, fin } of cola)
            m.rotation.z = d * lerp(base, fin, lift) * D2R + 0.013 * Math.sin(t * 1.02);
        Abanico.rotation.x = (-128 + 14 * lift) * D2R;
    };
}
