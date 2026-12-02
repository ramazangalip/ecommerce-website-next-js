'use client';

import React, { useEffect, useRef } from 'react';
import { useTheme } from '@/context/ThemeContext';

export type Geometric3DVariant = 'icosahedron' | 'gyro' | 'wave';

interface Point3D {
  x: number;
  y: number;
  z: number;
}

// Golden ratio icosahedron vertices
const PHI = (1 + Math.sqrt(5)) / 2;
const ICO_RAW: Point3D[] = [
  { x: -1, y: PHI, z: 0 }, { x: 1, y: PHI, z: 0 }, { x: -1, y: -PHI, z: 0 }, { x: 1, y: -PHI, z: 0 },
  { x: 0, y: -1, z: PHI }, { x: 0, y: 1, z: PHI }, { x: 0, y: -1, z: -PHI }, { x: 0, y: 1, z: -PHI },
  { x: PHI, y: 0, z: -1 }, { x: PHI, y: 0, z: 1 }, { x: -PHI, y: 0, z: -1 }, { x: -PHI, y: 0, z: 1 },
];
const ICO_VERTICES: Point3D[] = ICO_RAW.map((v) => {
  const len = Math.hypot(v.x, v.y, v.z);
  return { x: v.x / len, y: v.y / len, z: v.z / len };
});
const ICO_FACES: Array<[number, number, number]> = [
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
  [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
  [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
  [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
];

function rotatePoint(p: Point3D, rx: number, ry: number, rz: number): Point3D {
  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y1 = p.y * cosX - p.z * sinX;
  const z1 = p.y * sinX + p.z * cosX;

  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x2 = p.x * cosY + z1 * sinY;
  const z2 = -p.x * sinY + z1 * cosY;

  const cosZ = Math.cos(rz);
  const sinZ = Math.sin(rz);
  const x3 = x2 * cosZ - y1 * sinZ;
  const y3 = x2 * sinZ + y1 * cosZ;

  return { x: x3, y: y3, z: z2 };
}

export default function Geometric3DCanvas({
  className = '',
  accentOnly = false,
  variant = 'icosahedron',
}: {
  className?: string;
  accentOnly?: boolean;
  variant?: Geometric3DVariant;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const { theme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let t = 0.5;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const handlePointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      pointerRef.current = {
        x: ((e.clientX - rect.left) / rect.width - 0.5) * 0.9,
        y: ((e.clientY - rect.top) / rect.height - 0.5) * 0.9,
      };
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const drawIcosahedron = (w: number, h: number, isDark: boolean) => {
      const cx = w / 2;
      const cy = h / 2;
      const scale = Math.min(w, h) * 0.34;
      const fov = 4.0;
      const rx = 0.4 + pointerRef.current.y * 0.7;
      const ry = t * 0.7 + pointerRef.current.x * 0.9;
      const rz = 0.25;

      const transformed = ICO_VERTICES.map((v) => rotatePoint(v, rx, ry, rz));
      const projected = transformed.map((v) => {
        const f = fov / (fov - v.z);
        return { x: cx + v.x * scale * f, y: cy + v.y * scale * f, z: v.z };
      });

      const faces = ICO_FACES.map((face, idx) => {
        const avgZ =
          (transformed[face[0]].z + transformed[face[1]].z + transformed[face[2]].z) / 3;
        return { face, avgZ, idx };
      }).sort((a, b) => a.avgZ - b.avgZ);

      for (const { face, avgZ, idx } of faces) {
        if (avgZ < -0.25) continue;
        ctx.beginPath();
        ctx.moveTo(projected[face[0]].x, projected[face[0]].y);
        ctx.lineTo(projected[face[1]].x, projected[face[1]].y);
        ctx.lineTo(projected[face[2]].x, projected[face[2]].y);
        ctx.closePath();

        if (idx % 5 === 0) {
          ctx.fillStyle = accentOnly
            ? 'rgba(255, 255, 255, 0.22)'
            : 'rgba(177, 18, 38, 0.26)';
        } else {
          ctx.fillStyle = isDark
            ? 'rgba(255, 255, 255, 0.04)'
            : 'rgba(10, 10, 10, 0.04)';
        }
        ctx.fill();

        ctx.lineWidth = 1.1;
        ctx.strokeStyle =
          idx % 5 === 0
            ? accentOnly
              ? 'rgba(255,255,255,0.7)'
              : 'rgba(177, 18, 38, 0.75)'
            : isDark
              ? 'rgba(239, 239, 239, 0.24)'
              : 'rgba(10, 10, 10, 0.18)';
        ctx.stroke();
      }
    };

    const drawGyro = (w: number, h: number) => {
      const cx = w / 2;
      const cy = h / 2;
      const baseR = Math.min(w, h) * 0.34;
      const fov = 4.2;

      const rings = [
        { r: baseR, rx: t * 0.6 + pointerRef.current.y, ry: t * 0.4, rz: 0.3, accent: false },
        { r: baseR * 0.78, rx: -t * 0.5, ry: t * 0.8 + pointerRef.current.x, rz: 1.1, accent: true },
        { r: baseR * 0.54, rx: t * 0.9, ry: -t * 0.6, rz: -0.5, accent: false },
      ];

      for (const ring of rings) {
        const steps = 44;
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const a = (i / steps) * Math.PI * 2;
          const p = rotatePoint(
            { x: Math.cos(a), y: Math.sin(a), z: 0 },
            ring.rx,
            ring.ry,
            ring.rz
          );
          const f = fov / (fov - p.z);
          const px = cx + p.x * ring.r * f;
          const py = cy + p.y * ring.r * f;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.lineWidth = ring.accent ? 2 : 1.3;
        ctx.strokeStyle = ring.accent
          ? accentOnly
            ? 'rgba(255, 255, 255, 0.85)'
            : 'rgba(177, 18, 38, 0.85)'
          : accentOnly
            ? 'rgba(255, 255, 255, 0.38)'
            : 'rgba(140, 140, 140, 0.38)';
        ctx.stroke();
      }
    };

    const drawWave = (w: number, h: number, isDark: boolean) => {
      const cols = 16;
      const rows = 10;
      const cx = w / 2;
      const cy = h * 0.56;
      const fov = 3.8;
      const rx = 0.85 + pointerRef.current.y * 0.25;
      const ry = pointerRef.current.x * 0.35;

      const grid: Array<Array<{ x: number; y: number; z: number; hVal: number }>> = [];

      for (let r = 0; r < rows; r++) {
        const rowArr: Array<{ x: number; y: number; z: number; hVal: number }> = [];
        for (let c = 0; c < cols; c++) {
          const nx = (c / (cols - 1) - 0.5) * 2.4;
          const nz = (r / (rows - 1) - 0.5) * 2.0;
          const hVal = Math.sin(nx * 2.5 + t * 1.4) * Math.cos(nz * 2.2 + t) * 0.22;
          const rotated = rotatePoint({ x: nx, y: hVal, z: nz }, rx, ry, 0);
          const f = fov / (fov - rotated.z);
          rowArr.push({
            x: cx + rotated.x * w * 0.32 * f,
            y: cy + rotated.y * h * 0.45 * f,
            z: rotated.z,
            hVal,
          });
        }
        grid.push(rowArr);
      }

      ctx.lineWidth = 1;
      for (let r = 0; r < rows; r++) {
        ctx.beginPath();
        for (let c = 0; c < cols; c++) {
          const p = grid[r][c];
          if (c === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = isDark
          ? 'rgba(239, 239, 239, 0.14)'
          : 'rgba(10, 10, 10, 0.12)';
        ctx.stroke();
      }

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p = grid[r][c];
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.hVal > 0.08 ? 2.2 : 1.4, 0, Math.PI * 2);
          ctx.fillStyle =
            p.hVal > 0.08
              ? 'rgba(177, 18, 38, 0.8)'
              : isDark
                ? 'rgba(239, 239, 239, 0.28)'
                : 'rgba(10, 10, 10, 0.24)';
          ctx.fill();
        }
      }
    };

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      const isDark = theme === 'dark';

      if (variant === 'icosahedron') {
        drawIcosahedron(w, h, isDark);
      } else if (variant === 'gyro') {
        drawGyro(w, h);
      } else {
        drawWave(w, h, isDark);
      }

      if (!prefersReduced) {
        t += 0.014;
        rafId = window.requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
    };
  }, [theme, accentOnly, variant]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none ${className}`}
    />
  );
}
