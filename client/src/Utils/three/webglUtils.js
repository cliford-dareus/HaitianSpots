import * as THREE from "three";
import { HAITI_ORIGIN, WORLD_LANDMASSES } from "./geoCoords";

export const detectSoftwareWebGL = () => {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
};

export const scheduleAfterDraw = (renderer, callback) => {
  try {
    const gl = renderer.getContext();
    if (gl && typeof gl.fenceSync === "function") {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          return window.setTimeout(poll, 5);
        }
        if (sync) gl.deleteSync(sync);
        return window.setTimeout(callback, 60);
      };
      return window.setTimeout(poll, 5);
    }
  } catch {
    // Fallback
  }
  return window.setTimeout(callback, 60);
};

export const createBuildingFacadeTexture = (
  baseHex = "#e2ddd3",
  windowHex = "#334155",
  litHex = "#fef08a"
) => {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle architectural concrete bands
  ctx.fillStyle = "rgba(0,0,0,0.04)";
  for (let y = 0; y < 256; y += 32) {
    ctx.fillRect(0, y, 256, 3);
  }

  // Crisp window grid
  const cols = 6;
  const rows = 8;
  const padX = 10;
  const padY = 8;
  const cellW = 256 / cols;
  const cellH = 256 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const isLit = (r * 7 + c * 13) % 5 === 0;
      ctx.fillStyle = isLit ? litHex : windowHex;
      ctx.globalAlpha = isLit ? 0.55 : 0.72;
      ctx.fillRect(
        c * cellW + padX * 0.6,
        r * cellH + padY * 0.6,
        cellW - padX * 1.2,
        cellH - padY * 1.2
      );
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
};

export const createEarthTexture = () => {
  const W = 2048;
  const H = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  const project = (lat, lng) => ({
    x: ((lng + 180) / 360) * W,
    y: ((90 - lat) / 180) * H,
  });

  // Deep Atlantic & Caribbean ocean gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, H);
  oceanGrad.addColorStop(0, "#091b33");
  oceanGrad.addColorStop(0.5, "#0f355c");
  oceanGrad.addColorStop(1, "#08182e");
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle bathymetry glow around Atlantic & Caribbean basin
  const carib = project(24, -74);
  const caribGlow = ctx.createRadialGradient(carib.x, carib.y, 12, carib.x, carib.y, 260);
  caribGlow.addColorStop(0, "rgba(56, 189, 248, 0.22)");
  caribGlow.addColorStop(1, "rgba(15, 53, 92, 0)");
  ctx.fillStyle = caribGlow;
  ctx.fillRect(0, 0, W, H);

  // Real 15-degree geographic latitude/longitude graticule
  ctx.lineWidth = 1;
  for (let lng = -165; lng <= 180; lng += 15) {
    const { x } = project(0, lng);
    ctx.strokeStyle =
      lng === 0 ? "rgba(147, 197, 253, 0.34)" : "rgba(147, 197, 253, 0.13)";
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const { y } = project(lat, 0);
    ctx.strokeStyle =
      lat === 0 ? "rgba(251, 191, 36, 0.26)" : "rgba(147, 197, 253, 0.13)";
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Real (lng, lat) continent & Caribbean island outlines projected identically to SphereGeometry
  WORLD_LANDMASSES.forEach((land) => {
    ctx.beginPath();
    land.coords.forEach(([lng, lat], i) => {
      const pt = project(lat, lng);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.closePath();
    ctx.fillStyle = land.fill;
    ctx.fill();
    ctx.strokeStyle = land.stroke;
    ctx.lineWidth = land.name === "Hispaniola" ? 2.2 : 1.3;
    ctx.globalAlpha = land.name === "Hispaniola" ? 0.85 : 0.45;
    ctx.stroke();
    ctx.globalAlpha = 1;
  });

  // Subtle Haiti origin ring directly on the globe surface
  const haitiPt = project(HAITI_ORIGIN.lat, HAITI_ORIGIN.lng);
  ctx.strokeStyle = "rgba(251, 191, 36, 0.8)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(haitiPt.x, haitiPt.y, 7, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

export const latLngToSphere = (lat, lng, radius = 1.65) => {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
};
