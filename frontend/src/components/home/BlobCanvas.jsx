import { useEffect, useRef } from 'react';
import './BlobCanvas.css';

const TWO_PI = Math.PI * 2;

function createBlob(numPoints) {
    return Array.from({ length: numPoints }, (_, i) => ({
        baseAngle: (TWO_PI * i) / numPoints,
        freqR: 0.2 + Math.random() * 0.3,
        freqA: 0.1 + Math.random() * 0.2,
        phaseR: Math.random() * TWO_PI,
        phaseA: Math.random() * TWO_PI,
    }));
}

function getPoints(blob, t, baseRadius, variance) {
    return blob.map(p => {
        const r = baseRadius + variance * Math.sin(t * p.freqR + p.phaseR);
        const a = p.baseAngle + 0.12 * Math.cos(t * p.freqA + p.phaseA);
        return { x: r * Math.cos(a), y: r * Math.sin(a) };
    });
}

function drawBlob(ctx, points, fillStyle) {
    const n = points.length;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
        const p0 = points[(i - 1 + n) % n];
        const p1 = points[i];
        const p2 = points[(i + 1) % n];
        const p3 = points[(i + 2) % n];
        const cp1x = p1.x + (p2.x - p0.x) / 6;
        const cp1y = p1.y + (p2.y - p0.y) / 6;
        const cp2x = p2.x - (p3.x - p1.x) / 6;
        const cp2y = p2.y - (p3.y - p1.y) / 6;
        if (i === 0) ctx.moveTo(p1.x, p1.y);
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
    }
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
}

export default function BlobCanvas() {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        let animId;

        const blob1 = createBlob(8);
        const blob2 = createBlob(7);
        const blob3 = createBlob(9);

        const setSize = () => {
            const dpr = window.devicePixelRatio || 1;
            canvas.width = canvas.offsetWidth * dpr;
            canvas.height = canvas.offsetHeight * dpr;
            ctx.scale(dpr, dpr);
        };
        setSize();
        window.addEventListener('resize', setSize);

        let t = 0;

        const draw = () => {
            const w = canvas.offsetWidth;
            const h = canvas.offsetHeight;
            const cx = w / 2;
            const cy = h / 2;
            const base = Math.min(w, h) * 0.14;

            ctx.clearRect(0, 0, w, h);
            ctx.save();
            ctx.translate(cx, cy);

            const g1 = ctx.createRadialGradient(0, 0, 0, 0, 0, base * 1.2);
            g1.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
            g1.addColorStop(1, 'rgba(0, 0, 0, 0.0)');

            const g2 = ctx.createRadialGradient(0, 0, 0, 0, 0, base);
            g2.addColorStop(0, 'rgba(0, 0, 0, 0.45)');
            g2.addColorStop(1, 'rgba(0, 0, 0, 0.0)');

            const g3 = ctx.createRadialGradient(0, 0, 0, 0, 0, base * 0.9);
            g3.addColorStop(0, 'rgba(0, 0, 0, 0.4)');
            g3.addColorStop(1, 'rgba(0, 0, 0, 0.0)');

            drawBlob(ctx, getPoints(blob1, t, base, base * 0.2), g1);
            drawBlob(ctx, getPoints(blob2, t + 2.1, base * 0.82, base * 0.24), g2);
            drawBlob(ctx, getPoints(blob3, t + 4.3, base * 0.68, base * 0.18), g3);

            ctx.restore();
            t += 0.008;
            animId = requestAnimationFrame(draw);
        };

        draw();

        return () => {
            cancelAnimationFrame(animId);
            window.removeEventListener('resize', setSize);
        };
    }, []);

    return <canvas ref={canvasRef} className="blob-canvas" />;
}
