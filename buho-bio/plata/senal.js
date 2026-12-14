/** Trazo sobre el visor, en píxeles CSS. El canvas conserva los gestos y el foco. */
export function montarSenal(canvas) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.classList.add('senal-guia');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `
        <path class="borde"></path><path class="hilo"></path>
        <g>
            <circle class="borde pulso" r="8"></circle>
            <circle class="pulso" r="8"></circle>
            <circle class="aro" r="8"></circle>
            <circle class="punto" r="5"></circle>
        </g>`;
    const lines = svg.querySelectorAll('path');
    const pin = svg.querySelector('g');
    canvas.after(svg);

    let origin, position;
    function hide() {
        if (!position) return;
        position = null;
        svg.classList.remove('visible');
    }
    function start(x, y, edge) {
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        if (x === origin?.x && y === origin?.y && edge === origin.edge) return;
        origin = { x, y, edge };
        hide();
    }
    function draw(x, y) {
        if (!origin || !Number.isFinite(x) || !Number.isFinite(y)) return hide();
        const fromLeft = origin.edge === 'left';
        if ((fromLeft ? x - origin.x : origin.y - y) <= 8) return hide();
        // Una décima de píxel evita reescribir el SVG cuando la cámara está quieta.
        x = Math.round(x * 10) / 10;
        y = Math.round(y * 10) / 10;
        if (position?.x === x && position.y === y) return;
        // Salir perpendicular a la punta del globo, también en orientación horizontal.
        const dx = x - origin.x, dy = y - origin.y;
        const diagonal = fromLeft ? Math.min(Math.abs(dy), dx - 8) : Math.min(Math.abs(dx), -dy - 8);
        const path = `M${origin.x},${origin.y} ` + (fromLeft
            ? `H${x - diagonal} L${x},${origin.y + Math.sign(dy) * diagonal} V${y}`
            : `V${y + diagonal} L${origin.x + Math.sign(dx) * diagonal},${y} H${x}`);
        for (const line of lines) line.setAttribute('d', path);
        pin.setAttribute('transform', `translate(${x} ${y})`);
        if (!position) svg.classList.add('visible');
        position = { x, y };
    }
    function hit(event) {
        if (!position) return false;
        const radius = event.pointerType === 'touch' ? 20 : 12;
        return Math.hypot(event.clientX - position.x, event.clientY - position.y) <= radius;
    }
    return { start, draw, hide, hit };
}
