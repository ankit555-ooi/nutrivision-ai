import * as THREE from "three";

/**
 * Generates 1024x1024 PBR striated muscle textures (albedo, bump, and roughness)
 * with crimson myofibril grain, dark perimysium grooves, and pearlescent tendon ends.
 */
export function createAnatomicalMuscleTextures(): {
  albedoMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cctx = colorCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext("2d");

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext("2d");

  if (cctx && bctx && rctx) {
    const grad = cctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0.0, "#eae2d8");
    grad.addColorStop(0.08, "#cc8f82");
    grad.addColorStop(0.2, "#9c2f24");
    grad.addColorStop(0.5, "#7c1c14");
    grad.addColorStop(0.8, "#9c2f24");
    grad.addColorStop(0.92, "#cc8f82");
    grad.addColorStop(1.0, "#eae2d8");
    cctx.fillStyle = grad;
    cctx.fillRect(0, 0, size, size);

    bctx.fillStyle = "#808080";
    bctx.fillRect(0, 0, size, size);

    // Satin moist belly (darker = smoother ~0.34), matte dry tendon ends (~0.56)
    const rGrad = rctx.createLinearGradient(0, 0, 0, size);
    rGrad.addColorStop(0.0, "#949494");
    rGrad.addColorStop(0.14, "#666666");
    rGrad.addColorStop(0.5, "#565656");
    rGrad.addColorStop(0.86, "#666666");
    rGrad.addColorStop(1.0, "#949494");
    rctx.fillStyle = rGrad;
    rctx.fillRect(0, 0, size, size);

    for (let x = 0; x < size; x += 3) {
      const majorSeptum = x % 24 === 0;
      const minorFiber = x % 9 === 0;
      const sway = Math.sin(x * 0.08) * 5;

      cctx.strokeStyle = majorSeptum
        ? "rgba(38, 8, 5, 0.44)"
        : minorFiber
          ? "rgba(62, 15, 11, 0.25)"
          : "rgba(255, 224, 210, 0.12)";
      cctx.lineWidth = majorSeptum ? 2.4 : minorFiber ? 1.3 : 0.9;
      cctx.beginPath();
      cctx.moveTo(x, 0);
      cctx.bezierCurveTo(x + sway, 330, x - sway, 690, x, size);
      cctx.stroke();

      bctx.strokeStyle = majorSeptum ? "#2a2a2a" : minorFiber ? "#4e4e4e" : "#bebebe";
      bctx.lineWidth = majorSeptum ? 2.8 : 1.2;
      bctx.beginPath();
      bctx.moveTo(x, 0);
      bctx.bezierCurveTo(x + sway, 330, x - sway, 690, x, size);
      bctx.stroke();

      if (majorSeptum || minorFiber) {
        rctx.strokeStyle = majorSeptum ? "#8c8c8c" : "#6e6e6e";
        rctx.lineWidth = majorSeptum ? 2.4 : 1.1;
        rctx.beginPath();
        rctx.moveTo(x, 0);
        rctx.bezierCurveTo(x + sway, 330, x - sway, 690, x, size);
        rctx.stroke();
      }
    }

    // Subtle organic epimysium cross-sheen ripples
    for (let y = 140; y < size - 140; y += 36) {
      cctx.strokeStyle = "rgba(255, 232, 222, 0.05)";
      cctx.lineWidth = 4;
      cctx.beginPath();
      cctx.moveTo(0, y);
      cctx.bezierCurveTo(320, y + 8, 700, y - 8, size, y);
      cctx.stroke();
    }
  }

  const albedoMap = new THREE.CanvasTexture(colorCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.ClampToEdgeWrapping;
  albedoMap.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;

  return { albedoMap, bumpMap, roughnessMap };
}

/**
 * Generates 512x512 mineralized cortical bone texture with osteon grain and subtle AO.
 */
export function createBoneTextures(): {
  albedoMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cctx = colorCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext("2d");

  if (cctx && bctx) {
    cctx.fillStyle = "#ebe2d2";
    cctx.fillRect(0, 0, size, size);

    bctx.fillStyle = "#808080";
    bctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 2200; i++) {
      const px = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const py = (Math.sin(i * 78.233) * 19341.234) % 1;
      const x = Math.abs(px) * size;
      const y = Math.abs(py) * size;
      const w = 1.4 + (i % 4);
      const h = 7 + (i % 14);

      cctx.fillStyle =
        i % 3 === 0 ? "rgba(170, 152, 126, 0.24)" : "rgba(255, 250, 240, 0.22)";
      cctx.fillRect(x, y, w, h);

      bctx.fillStyle = i % 2 === 0 ? "#666666" : "#999999";
      bctx.fillRect(x, y, w, h * 0.75);
    }
  }

  const albedoMap = new THREE.CanvasTexture(colorCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { albedoMap, bumpMap };
}

/**
 * Generates realistic cerebral cortex gyri & sulci albedo and bump textures.
 */
export function createBrainCortexTextures(): {
  albedoMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cctx = colorCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext("2d");

  if (cctx && bctx) {
    cctx.fillStyle = "#dfa0a5";
    cctx.fillRect(0, 0, size, size);
    bctx.fillStyle = "#989898";
    bctx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += 14) {
      for (let x = 0; x < size; x += 16) {
        const jx = Math.sin(x * 0.31 + y * 0.23) * 5;
        const jy = Math.cos(y * 0.29 - x * 0.17) * 5;

        cctx.strokeStyle = "rgba(138, 58, 66, 0.45)";
        cctx.lineWidth = 2.6;
        cctx.beginPath();
        cctx.arc(x + jx, y + jy, 7, 0.15, Math.PI * 1.45);
        cctx.stroke();

        bctx.strokeStyle = "#2d2d2d";
        bctx.lineWidth = 3.2;
        bctx.beginPath();
        bctx.arc(x + jx, y + jy, 7, 0.15, Math.PI * 1.45);
        bctx.stroke();
      }
    }
  }

  const albedoMap = new THREE.CanvasTexture(colorCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.repeat.set(2, 2);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);

  return { albedoMap, bumpMap };
}

/**
 * Generates soft radial contact-shadow texture beneath the anatomical figure.
 */
export function createStudioShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      12,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0.0, "rgba(0, 0, 0, 0.65)");
    grad.addColorStop(0.45, "rgba(0, 0, 0, 0.34)");
    grad.addColorStop(1.0, "rgba(0, 0, 0, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createOrganBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, 192, 192);
    for (let y = 0; y < 192; y += 12) {
      for (let x = 0; x < 192; x += 14) {
        const jx = (Math.sin(x * 0.4 + y * 0.2) * 4) | 0;
        const jy = (Math.cos(y * 0.35 - x * 0.15) * 3) | 0;
        ctx.strokeStyle = "#484848";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x + jx, y + jy, 6, 0.2, Math.PI * 1.4);
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

/**
 * Builds an organic tapered fusiform muscle spindle along a 3D Catmull-Rom curve.
 */
export function createSpindleMuscleGeometry(
  points: THREE.Vector3[],
  rx: number,
  rz: number,
  tubularSegments = 22,
  radialSegments = 14
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegments, false);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const center = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    const taper = Math.pow(Math.sin(t * Math.PI), 0.72) * 0.86 + 0.14;
    const curRx = rx * taper;
    const curRz = rz * taper;

    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const p = center
        .clone()
        .addScaledVector(N, cosT * curRx)
        .addScaledVector(B, sinT * curRz);
      positions.push(p.x, p.y, p.z);
      uvs.push(u * 2, t);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * (radialSegments + 1) + j;
      const b = (i + 1) * (radialSegments + 1) + j;
      const c = (i + 1) * (radialSegments + 1) + (j + 1);
      const d = i * (radialSegments + 1) + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Smooth organic rounded pillow / dome sculpted from an ellipsoid.
 */
export function createOrganicPadGeometry(
  rx: number,
  ry: number,
  rz: number,
  deform?: (nx: number, ny: number, nz: number) => [number, number, number]
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 22, 18);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const nx = pos.getX(i);
    const ny = pos.getY(i);
    const nz = pos.getZ(i);
    let px = nx * rx;
    let py = ny * ry;
    let pz = nz * rz;
    if (deform) {
      const [dx, dy, dz] = deform(nx, ny, nz);
      px += dx;
      py += dy;
      pz += dz;
    }
    pos.setXYZ(i, px, py, pz);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Long bone shaft with natural flared epiphyses (femur, humerus, tibia, etc.).
 */
export function createLongBoneGeometry(
  points: THREE.Vector3[],
  midRadius: number,
  endFlare = 1.65,
  tubularSegments = 18
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const radialSegments = 12;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const center = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    const distFromEnds = Math.min(t, 1 - t);
    const endCap = distFromEnds < 0.04 ? Math.sin((distFromEnds / 0.04) * (Math.PI / 2)) : 1;
    const flareFactor = 1 + (endFlare - 1) * Math.pow(Math.cos(t * Math.PI), 4);
    const r = midRadius * flareFactor * (0.35 + 0.65 * endCap);

    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const theta = u * Math.PI * 2;
      const p = center
        .clone()
        .addScaledVector(N, Math.cos(theta) * r)
        .addScaledVector(B, Math.sin(theta) * r * 0.92);
      positions.push(p.x, p.y, p.z);
      uvs.push(u, t);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * (radialSegments + 1) + j;
      const b = (i + 1) * (radialSegments + 1) + j;
      const c = (i + 1) * (radialSegments + 1) + (j + 1);
      const d = i * (radialSegments + 1) + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createAnatomicalBodyFrameGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.02, -0.04),
    new THREE.Vector2(0.185, 0.03),
    new THREE.Vector2(0.215, 0.14),
    new THREE.Vector2(0.185, 0.28),
    new THREE.Vector2(0.215, 0.44),
    new THREE.Vector2(0.242, 0.57),
    new THREE.Vector2(0.21, 0.67),
    new THREE.Vector2(0.088, 0.72),
    new THREE.Vector2(0.068, 0.80),
    new THREE.Vector2(0.01, 0.83),
  ];
  const geo = new THREE.LatheGeometry(pts, 32);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const depthRatio = y < 0.25 ? 0.62 : y < 0.66 ? 0.58 : 0.76;
    z *= depthRatio;
    if (y > 0.35 && y < 0.65 && z > 0) z *= 1.08;
    if (y > 0.12 && y < 0.42 && z < 0) z += 0.012;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Slightly recessed deep muscular & fascial torso core so individual muscle
 * bellies in Muscles mode blend naturally without empty hollow gaps.
 */
export function createTorsoCoreUnderlayGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.02, -0.02),
    new THREE.Vector2(0.155, 0.04),
    new THREE.Vector2(0.175, 0.14),
    new THREE.Vector2(0.148, 0.28),
    new THREE.Vector2(0.178, 0.44),
    new THREE.Vector2(0.205, 0.57),
    new THREE.Vector2(0.17, 0.66),
    new THREE.Vector2(0.068, 0.71),
    new THREE.Vector2(0.056, 0.80),
    new THREE.Vector2(0.01, 0.82),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const depthRatio = y < 0.25 ? 0.56 : y < 0.66 ? 0.54 : 0.72;
    z *= depthRatio;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createSculptedHeadGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.112, 24, 20);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    y *= 1.18;
    x *= 0.86;
    if (y < -0.02) {
      const chinTaper = Math.max(0.52, 1 + y * 3.1);
      x *= chinTaper;
      if (z > 0) z *= 0.94;
    }
    if (y > 0 && z < 0) z *= 1.08;
    if (z > 0.06 && Math.abs(x) < 0.024 && y > -0.04 && y < 0.025) {
      z += (0.024 - Math.abs(x)) * 0.72;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted anatomical cranial vault with sunken orbital cavities, brow ridge,
 * zygomatic arches, nasal recess, and maxilla facial contours.
 */
export function createSculptedSkullCraniumGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.088, 36, 30);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Cranial proportion: taller anteriorly-superiorly, elongated occiput
    y *= 1.08;
    x *= 0.86;
    if (z < 0) z *= 1.15;

    // Facial plane taper below zygomatic line
    if (z > 0.02 && y < 0.01) {
      x *= 0.84;
      z *= 0.96;
    }

    // Brow ridge protrusion
    if (z > 0.05 && y > 0.01 && y < 0.036 && Math.abs(x) < 0.055) {
      z += 0.008 * Math.cos((x / 0.055) * (Math.PI / 2));
    }

    // Deep bilateral orbital eye sockets
    const leftEyeDist = Math.hypot((x - 0.025) / 0.018, (y - 0.002) / 0.015);
    const rightEyeDist = Math.hypot((x + 0.025) / 0.018, (y - 0.002) / 0.015);
    if (z > 0.038 && (leftEyeDist < 1 || rightEyeDist < 1)) {
      const d = Math.min(leftEyeDist, rightEyeDist);
      z -= (1 - d * d) * 0.024;
    }

    // Piriform nasal cavity recess
    const noseDist = Math.hypot(x / 0.011, (y + 0.022) / 0.016);
    if (z > 0.045 && noseDist < 1) {
      z -= (1 - noseDist * noseDist) * 0.016;
    }

    // Cheekbone / zygomatic projection
    const cheekL = Math.hypot((x - 0.046) / 0.018, (y + 0.015) / 0.016);
    const cheekR = Math.hypot((x + 0.046) / 0.018, (y + 0.015) / 0.016);
    if (z > 0.02 && (cheekL < 1 || cheekR < 1)) {
      const d = Math.min(cheekL, cheekR);
      z += (1 - d * d) * 0.009;
    }

    // Temporal fossa concavity
    if (Math.abs(x) > 0.06 && z > -0.01 && y < 0.02 && y > -0.035) {
      x *= 0.92;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates curved U-shaped mandible jawbone with ascending rami toward TMJ.
 */
export function createMandibleGeometry(): THREE.BufferGeometry {
  const jawCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.056, 0.008, -0.008),
    new THREE.Vector3(-0.052, -0.036, 0.004),
    new THREE.Vector3(-0.026, -0.056, 0.052),
    new THREE.Vector3(0.0, -0.06, 0.064),
    new THREE.Vector3(0.026, -0.056, 0.052),
    new THREE.Vector3(0.052, -0.036, 0.004),
    new THREE.Vector3(0.056, 0.008, -0.008),
  ]);
  return new THREE.TubeGeometry(jawCurve, 26, 0.011, 8, false);
}

/**
 * Generates an anatomical iliac wing shell (curved pelvic bowl) for left/right hip.
 */
export function createIliacWingGeometry(dir: -1 | 1): THREE.BufferGeometry {
  const geo = createOrganicPadGeometry(0.064, 0.072, 0.018, (nx, ny) => [
    dir * (ny * 0.018),
    0,
    Math.sin(nx * Math.PI * 0.5) * dir * 0.024 - ny * 0.016,
  ]);
  return geo;
}
