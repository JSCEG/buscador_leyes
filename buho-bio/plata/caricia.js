import * as T from 'three';
export function caricia(model, camera, canvas, begin, tappableEyes) {
    const head = model.getObjectByName('Cuello'),
        ray = new T.Raycaster(),
        inv = new T.Matrix4(),
        pt = new T.Vector2(),
        local = new T.Ray(),
        hit = new T.Vector3();
    // Test a forehead ellipsoid in the moving head's local coordinates.
    const volume = new T.Sphere(new T.Vector3(), 1);
    const normalization = new T.Matrix4()
        .makeScale(1 / 0.905, 1 / (tappableEyes ? 0.36 : 0.495), 1 / 0.74)
        .multiply(new T.Matrix4().makeTranslation(0, tappableEyes ? -0.965 : -0.855, -0.064));
    const mouse = { time: 0, x: 0, y: 0, travel: 0 };
    let pointer = null,
        until = 0,
        direction = 0,
        closed = 0,
        tilt = 0,
        elapsed = 0;
    function locate(e) {
        const r = canvas.getBoundingClientRect();
        pt.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
        camera.updateWorldMatrix(true, false);
        head.updateWorldMatrix(true, false);
        ray.setFromCamera(pt, camera);
        if (tappableEyes?.(ray.ray)) return false;
        inv.copy(head.matrixWorld).invert().premultiply(normalization);
        local.copy(ray.ray).applyMatrix4(inv);
        return !!local.intersectSphere(volume, hit);
    }
    function stroke(x, seconds) {
        const now = performance.now();
        if (until <= now) begin();
        direction = T.MathUtils.clamp(x, -1, 1);
        until = now + seconds * 1000;
    }
    function end(e) {
        if (pointer === null || (e.pointerId !== undefined && e.pointerId !== pointer)) return;
        const id = pointer;
        pointer = null;
        if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
        until = performance.now() + 680;
        mouse.travel = 0;
        mouse.time = 0;
        canvas.style.cursor = '';
    }
    canvas.addEventListener(
        'pointerdown',
        (e) => {
            if (pointer !== null) {
                end(e);
                return;
            }
            if (e.button !== 0 || !e.isPrimary || !locate(e)) return;
            e.preventDefault();
            e.stopImmediatePropagation();
            pointer = e.pointerId;
            canvas.setPointerCapture(pointer);
            canvas.style.cursor = 'grabbing';
            stroke(hit.x, 1.1);
        },
        true,
    );
    canvas.addEventListener(
        'pointermove',
        (e) => {
            if (pointer === e.pointerId) {
                e.stopImmediatePropagation();
                e.preventDefault();
                if (locate(e)) stroke(hit.x, 0.95);
                else end(e);
                return;
            }
            // Durante el tour, pasar el cursor hacia los controles no debe detener la cámara.
            if (e.pointerType !== 'mouse' || e.buttons || document.body.classList.contains('en-guia')) return;
            const over = locate(e);
            canvas.style.cursor = over ? 'pointer' : '';
            const now = performance.now(),
                d = Math.hypot(mouse.x - e.clientX, mouse.y - e.clientY);
            if (!over || now - mouse.time > 320) mouse.travel = 0;
            else mouse.travel += Math.min(13, d);
            mouse.x = e.clientX;
            mouse.y = e.clientY;
            mouse.time = over ? now : 0;
            if (mouse.travel >= 15) {
                stroke(hit.x, 1.05);
                mouse.travel = 0;
            }
        },
        true,
    );
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, end, true);
    canvas.addEventListener('pointerleave', () => {
        mouse.travel = 0;
        mouse.time = 0;
        if (pointer === null) canvas.style.cursor = '';
    });
    window.addEventListener('blur', end);
    canvas.addEventListener('keydown', (e) => {
        if (e.key !== ' ' || e.altKey || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        if (!e.repeat) stroke(0.33, 2.4);
    });
    return (dt, reduced) => {
        const down = pointer !== null || performance.now() < until;
        const pace = down ? 1 / 0.285 : -1 / 0.54;
        closed = reduced ? Number(down) : T.MathUtils.clamp(closed + dt * pace, 0, 1);
        const k = closed * closed * (3 - 2 * closed);
        elapsed += dt;
        tilt = T.MathUtils.damp(tilt, direction, 5, dt);
        const active = down || closed > 0;
        return { active, k, tilt: reduced ? 0 : tilt, breath: reduced ? 0 : Math.sin(elapsed * 4.1) };
    };
}
