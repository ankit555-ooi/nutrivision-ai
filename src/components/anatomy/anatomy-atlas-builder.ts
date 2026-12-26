import * as THREE from "three";
import type { OrganId } from "@/types/nutrition";
import type { AnatomyMeshCategory } from "@/components/anatomy/anatomy-classifier";
import {
  createBrainCortexTextures,
  createOrganicPadGeometry,
  createOrganBumpTexture,
  createSpindleMuscleGeometry,
} from "@/components/anatomy/anatomy-geometry";

export interface RegisteredAtlasMesh {
  mesh: THREE.Mesh;
  material: THREE.MeshPhysicalMaterial;
  category: AnatomyMeshCategory;
  organId: OrganId;
  label: string;
  meshName: string;
  muscleCatalogLabel: string | null;
  defaultColor: number;
  baseEmissive: number;
  baseEmissiveIntensity: number;
  baseRoughness: number;
  baseOpacity: number;
  cutawayHide?: boolean;
  isCartilage?: boolean;
  vesselKind?: "artery" | "vein" | "nerve";
  isLungOrDiaphragm?: boolean;
}

/**
 * Generates an organic sculpted haustrated tube (segmented pouches for colon).
 */
function createHaustratedColonGeometry(points: THREE.Vector3[]): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const tubularSegments = 96;
  const radialSegments = 16;
  const frames = curve.computeFrenetFrames(tubularSegments, false);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const center = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const pouch = 0.0175 + Math.sin(t * Math.PI * 34) * 0.0042;
    const taper = Math.pow(Math.sin(Math.min(1, t * 14) * (Math.PI / 2)), 0.4);
    const r = pouch * taper;

    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const theta = u * Math.PI * 2;
      const p = center
        .clone()
        .addScaledVector(N, Math.cos(theta) * r)
        .addScaledVector(B, Math.sin(theta) * r);
      positions.push(p.x, p.y, p.z);
      uvs.push(u, t * 8);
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
 * Generates an anatomical J-shaped stomach with wider fundus/body tapering into pylorus.
 */
function createStomachGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.016, 1.192, 0.022),
    new THREE.Vector3(0.056, 1.174, 0.026),
    new THREE.Vector3(0.072, 1.138, 0.036),
    new THREE.Vector3(0.052, 1.096, 0.044),
    new THREE.Vector3(0.012, 1.092, 0.038),
  ]);
  const tubularSegments = 48;
  const radialSegments = 18;
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const center = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    // Narrow cardia -> bulging fundus/body -> narrow pyloric sphincter
    const profile =
      t < 0.18
        ? 0.014 + (t / 0.18) * 0.022
        : t < 0.62
          ? 0.036 - ((t - 0.18) / 0.44) * 0.008
          : 0.028 * Math.max(0.38, 1 - (t - 0.62) * 1.45);
    const endCap =
      i === 0 || i === tubularSegments ? 0.12 : 1.0;

    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const theta = u * Math.PI * 2;
      const rx = profile * 1.08 * endCap;
      const rz = profile * 0.84 * endCap;
      const p = center
        .clone()
        .addScaledVector(N, Math.cos(theta) * rx)
        .addScaledVector(B, Math.sin(theta) * rz);
      positions.push(p.x, p.y, p.z);
      uvs.push(u, t * 4);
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
 * Generates a realistic bean-shaped kidney with concave medial hilum indentation.
 */
function createBeanKidneyGeometry(sideSign: -1 | 1): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.026, 22, 18);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) * 0.72;
    const y = pos.getY(i) * 1.38;
    const z = pos.getZ(i) * 0.56;
    // Indent medial side facing spine (opposite of sideSign) and curve poles inward
    const medialDir = -sideSign;
    const normY = y / (0.026 * 1.38);
    if (x * medialDir > 0) {
      const hilumIndent = Math.exp(-normY * normY * 3.2) * 0.0085;
      x -= medialDir * hilumIndent;
    } else {
      x += sideSign * (1 - normY * normY) * 0.003;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the continuous translucent Fresnel outer body silhouette matching the GLB metric frame (Y = 0.008..1.707m).
 */
export function buildTranslucentBodyShell(
  targetGroup: THREE.Group,
  entries: RegisteredAtlasMesh[],
  disposables: Array<{ dispose: () => void }>
): THREE.MeshPhysicalMaterial {
  const shellMat = new THREE.MeshPhysicalMaterial({
    color: 0xc8d8ea,
    emissive: 0x3b4d63,
    emissiveIntensity: 0.35,
    roughness: 0.28,
    metalness: 0.02,
    clearcoat: 0.72,
    clearcoatRoughness: 0.18,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: THREE.FrontSide,
  });

  // Subtle Fresnel edge-alpha shader so center remains crystal clear while edges glow like glass
  shellMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <dithering_fragment>",
      `
      float fresnelTerm = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.2);
      gl_FragColor.a = clamp(gl_FragColor.a * (0.08 + fresnelTerm * 2.5), 0.0, 0.42);
      #include <dithering_fragment>
      `
    );
  };
  disposables.push(shellMat);

  const registerShell = (geo: THREE.BufferGeometry, pos: [number, number, number] = [0, 0, 0]) => {
    const mesh = new THREE.Mesh(geo, shellMat);
    mesh.position.set(...pos);
    mesh.renderOrder = 5;
    targetGroup.add(mesh);
    disposables.push(geo);
    entries.push({
      mesh,
      material: shellMat,
      category: "skin_shell",
      organId: "skin",
      label: "Skin & Dermal Silhouette",
      meshName: "skin_shell",
      muscleCatalogLabel: null,
      defaultColor: 0xd9e2ec,
      baseEmissive: 0x000000,
      baseEmissiveIntensity: 0,
      baseRoughness: 0.25,
      baseOpacity: 0.14,
    });
  };

  // Torso + Neck Lathe matched precisely to Z-Anatomy GLB (Y=0.82..1.52)
  const torsoPts: THREE.Vector2[] = [
    new THREE.Vector2(0.02, 0.78),
    new THREE.Vector2(0.165, 0.85),
    new THREE.Vector2(0.175, 0.94),
    new THREE.Vector2(0.145, 1.07),
    new THREE.Vector2(0.168, 1.24),
    new THREE.Vector2(0.202, 1.38),
    new THREE.Vector2(0.165, 1.44),
    new THREE.Vector2(0.064, 1.48),
    new THREE.Vector2(0.056, 1.56),
    new THREE.Vector2(0.01, 1.58),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 32);
  const tPos = torsoGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const y = tPos.getY(i);
    let z = tPos.getZ(i);
    z *= y < 1.05 ? 0.65 : y < 1.45 ? 0.6 : 0.84;
    if (y > 1.15 && y < 1.42 && z > 0) z *= 1.12;
    tPos.setXYZ(i, x, y, z);
  }
  torsoGeo.computeVertexNormals();
  registerShell(torsoGeo);

  // Sculpted Head Envelope (Y=1.50..1.72)
  const headGeo = new THREE.SphereGeometry(0.098, 24, 20);
  const hPos = headGeo.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    let x = hPos.getX(i) * 0.84;
    const y = hPos.getY(i) * 1.18;
    let z = hPos.getZ(i);
    if (y < -0.02) x *= Math.max(0.54, 1 + y * 2.8);
    if (z < 0 && y > 0) z *= 1.12;
    hPos.setXYZ(i, x, y, z);
  }
  headGeo.computeVertexNormals();
  registerShell(headGeo, [0, 1.615, -0.002]);

  // Arms & Legs aligned to GLB limb coordinates
  for (const dir of [-1, 1] as const) {
    // Upper arm + Forearm + Hand
    registerShell(
      createSpindleMuscleGeometry(
        [
          new THREE.Vector3(dir * 0.185, 1.38, -0.015),
          new THREE.Vector3(dir * 0.222, 1.24, -0.022),
          new THREE.Vector3(dir * 0.242, 1.09, -0.015),
        ],
        0.056,
        0.054,
        14,
        12
      )
    );
    registerShell(
      createSpindleMuscleGeometry(
        [
          new THREE.Vector3(dir * 0.242, 1.09, -0.015),
          new THREE.Vector3(dir * 0.258, 0.96, 0.002),
          new THREE.Vector3(dir * 0.272, 0.82, 0.022),
        ],
        0.044,
        0.042,
        14,
        12
      )
    );
    registerShell(createOrganicPadGeometry(0.022, 0.068, 0.036), [
      dir * 0.278,
      0.755,
      0.024,
    ]);

    // Thigh + Calf + Foot
    registerShell(
      createSpindleMuscleGeometry(
        [
          new THREE.Vector3(dir * 0.098, 0.86, -0.01),
          new THREE.Vector3(dir * 0.094, 0.65, -0.012),
          new THREE.Vector3(dir * 0.088, 0.445, -0.015),
        ],
        0.086,
        0.086,
        14,
        12
      )
    );
    registerShell(
      createSpindleMuscleGeometry(
        [
          new THREE.Vector3(dir * 0.086, 0.44, -0.015),
          new THREE.Vector3(dir * 0.082, 0.26, -0.026),
          new THREE.Vector3(dir * 0.078, 0.06, -0.026),
        ],
        0.058,
        0.06,
        14,
        12
      )
    );
    registerShell(createOrganicPadGeometry(0.042, 0.028, 0.098), [
      dir * 0.08,
      0.032,
      0.022,
    ]);
  }

  return shellMat;
}

/**
 * Builds detailed thoracic & abdominal internal organs + branching crimson/cyan vascular network
 * nestled accurately inside the Z-Anatomy GLB skeleton (Y = 0.008..1.707m).
 */
export function buildVisceraAndVessels(
  targetGroup: THREE.Group,
  entries: RegisteredAtlasMesh[],
  disposables: Array<{ dispose: () => void }>,
  options: { includeOrgans: boolean; includeVessels: boolean }
): {
  heartMesh: THREE.Mesh | null;
  arteryMat: THREE.MeshPhysicalMaterial;
  veinMat: THREE.MeshPhysicalMaterial;
  nerveMat: THREE.MeshPhysicalMaterial;
  tracerCurves: Record<
    "brain" | "heart" | "bones" | "muscles" | "digestive",
    THREE.CatmullRomCurve3[]
  >;
} {
  const { albedoMap: brainMap, bumpMap: brainBump } = createBrainCortexTextures();
  const organBump = createOrganBumpTexture();
  disposables.push(brainMap, brainBump, organBump);

  let heartMesh: THREE.Mesh | null = null;

  const addOrganMesh = (
    organId: OrganId,
    label: string,
    geo: THREE.BufferGeometry,
    pos: [number, number, number],
    scale: [number, number, number],
    rot: [number, number, number],
    colorHex: number,
    opts?: {
      roughness?: number;
      clearcoat?: number;
      albedo?: THREE.Texture;
      bump?: THREE.Texture;
      isLungOrDiaphragm?: boolean;
    }
  ) => {
    const roughness = opts?.roughness ?? 0.36;
    const mat = new THREE.MeshPhysicalMaterial({
      color: colorHex,
      map: opts?.albedo ?? null,
      bumpMap: opts?.bump ?? organBump,
      bumpScale: 0.009,
      roughness,
      metalness: 0.02,
      clearcoat: opts?.clearcoat ?? 0.42,
      clearcoatRoughness: 0.22,
      transparent: true,
      opacity: 0.98,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.scale.set(...scale);
    mesh.rotation.set(...rot);
    mesh.renderOrder = 2;
    targetGroup.add(mesh);
    disposables.push(geo, mat);
    entries.push({
      mesh,
      material: mat,
      category: "organs",
      organId,
      label,
      meshName: label,
      muscleCatalogLabel: null,
      defaultColor: colorHex,
      baseEmissive: 0x160707,
      baseEmissiveIntensity: 0.06,
      baseRoughness: roughness,
      baseOpacity: 0.98,
      isLungOrDiaphragm: opts?.isLungOrDiaphragm,
    });
    return mesh;
  };

  if (options.includeOrgans) {
    // 1. Cerebral Cortex Hemispheres inside GLB Cranium (Y=1.60..1.69)
    addOrganMesh(
      "brain",
      "Organ: Brain & Nervous System",
      new THREE.SphereGeometry(0.056, 22, 18),
      [-0.02, 1.64, -0.022],
      [0.72, 0.84, 1.06],
      [0, 0, 0],
      0xffffff,
      { roughness: 0.44, clearcoat: 0.35, albedo: brainMap, bump: brainBump }
    );
    addOrganMesh(
      "brain",
      "Organ: Brain & Nervous System",
      new THREE.SphereGeometry(0.056, 22, 18),
      [0.02, 1.64, -0.022],
      [0.72, 0.84, 1.06],
      [0, 0, 0],
      0xffffff,
      { roughness: 0.44, clearcoat: 0.35, albedo: brainMap, bump: brainBump }
    );
    // Cerebellum & Brainstem (tucked inferiorly beneath occipital lobes)
    addOrganMesh(
      "brain",
      "Organ: Brain & Nervous System",
      createOrganicPadGeometry(0.044, 0.022, 0.028),
      [0, 1.588, -0.048],
      [1, 1, 1],
      [-0.18, 0, 0],
      0xd9c2b8,
      { roughness: 0.48, clearcoat: 0.28, bump: brainBump }
    );
    addOrganMesh(
      "brain",
      "Organ: Brain & Nervous System",
      new THREE.CylinderGeometry(0.011, 0.0085, 0.058, 12),
      [0, 1.565, -0.026],
      [1, 1, 0.9],
      [0.14, 0, 0],
      0xe7d6ce,
      { roughness: 0.5, clearcoat: 0.25 }
    );

    // 2. Cartilage-Ringed Trachea & Bronchi (Y=1.35..1.53)
    const tracheaGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.16, 14);
    addOrganMesh(
      "heart",
      "Trachea & Airway",
      tracheaGeo,
      [0, 1.445, 0.018],
      [1, 1, 0.88],
      [0.08, 0, 0],
      0xd8c8aa,
      { roughness: 0.52, clearcoat: 0.25 }
    );
    for (let r = 0; r < 9; r++) {
      addOrganMesh(
        "heart",
        "Trachea & Airway",
        new THREE.TorusGeometry(0.0118, 0.0022, 6, 16),
        [0, 1.505 - r * 0.015, 0.02 - r * 0.001],
        [1, 1, 0.9],
        [Math.PI / 2, 0, 0],
        0xe5d7be,
        { roughness: 0.46, clearcoat: 0.3 }
      );
    }

    // 3. Soft Matte Peach-Rose Lungs inside GLB Ribcage (Y=1.20..1.42)
    addOrganMesh(
      "heart",
      "Thoracic Cavity & Lungs",
      createOrganicPadGeometry(0.054, 0.112, 0.062, (nx, ny) => [
        ny > 0.3 ? -nx * 0.014 : 0,
        0,
        ny < -0.5 ? -0.01 : 0,
      ]),
      [-0.064, 1.31, 0.004],
      [1, 1, 1],
      [0.04, 0.08, 0.12],
      0xe28e7d,
      { roughness: 0.64, clearcoat: 0.14, isLungOrDiaphragm: true }
    );
    addOrganMesh(
      "heart",
      "Thoracic Cavity & Lungs",
      createOrganicPadGeometry(0.05, 0.108, 0.06, (nx, ny) => [
        ny > 0.3 ? -nx * 0.014 : 0,
        0,
        ny < -0.5 ? -0.01 : 0,
      ]),
      [0.068, 1.31, 0.002],
      [1, 1, 1],
      [0.04, -0.08, -0.12],
      0xe28e7d,
      { roughness: 0.64, clearcoat: 0.14, isLungOrDiaphragm: true }
    );

    // 4. Curved Muscular Dome Diaphragm (Y=1.17..1.23)
    addOrganMesh(
      "heart",
      "Thoracic Diaphragm",
      createOrganicPadGeometry(0.115, 0.032, 0.062, (_nx, ny) => [
        0,
        ny < 0 ? 0.015 : 0,
        0,
      ]),
      [0, 1.195, 0.005],
      [1, 1, 1],
      [0.06, 0, 0],
      0xc9685d,
      { roughness: 0.56, clearcoat: 0.2, isLungOrDiaphragm: true }
    );

    // 5. Sculpted Anatomical Heart (tapered apex pointing left-inferiorly) + Aortic Arch Crown
    heartMesh = addOrganMesh(
      "heart",
      "Organ: Heart & Cardiovascular",
      createOrganicPadGeometry(0.044, 0.056, 0.04, (nx, ny) => [
        ny < 0 ? Math.abs(ny) * 0.012 : 0,
        0,
        ny < -0.2 ? -nx * 0.004 : 0,
      ]),
      [0.022, 1.288, 0.028],
      [1, 1, 1],
      [0.16, 0.2, -0.38],
      0xb82230,
      { roughness: 0.26, clearcoat: 0.78 }
    );
    const aorticArchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.012, 1.325, 0.026),
      new THREE.Vector3(0.006, 1.372, 0.018),
      new THREE.Vector3(-0.014, 1.378, -0.006),
      new THREE.Vector3(-0.014, 1.32, -0.032),
    ]);
    addOrganMesh(
      "heart",
      "Organ: Heart & Cardiovascular",
      new THREE.TubeGeometry(aorticArchCurve, 22, 0.0125, 10, false),
      [0, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
      0xc42834,
      { roughness: 0.3, clearcoat: 0.68 }
    );

    // 6. Sculpted Bi-Lobed Liver + Vivid Olive-Green Gallbladder + Retro-Gastric Pancreas
    addOrganMesh(
      "liver",
      "Organ: Liver",
      createOrganicPadGeometry(0.078, 0.052, 0.054, (nx, ny) => [
        0,
        nx > 0.15 ? -nx * 0.026 : nx < -0.2 ? 0.005 : 0,
        ny < -0.25 ? -0.01 : 0,
      ]),
      [-0.042, 1.148, 0.026],
      [1, 1, 1],
      [0.08, 0.14, 0.18],
      0x7c2920,
      { roughness: 0.3, clearcoat: 0.6 }
    );
    addOrganMesh(
      "liver",
      "Organ: Gallbladder & Bile",
      new THREE.CapsuleGeometry(0.009, 0.02, 8, 12),
      [-0.048, 1.09, 0.056],
      [1, 1, 1],
      [0.35, 0, -0.35],
      0x6b8e23,
      { roughness: 0.32, clearcoat: 0.65 }
    );
    // Pancreas nestled cleanly across upper abdomen for metabolic/insulin telemetry
    addOrganMesh(
      "liver",
      "Organ: Liver & Metabolic Pancreas",
      createOrganicPadGeometry(0.052, 0.015, 0.016, (nx) => [
        0,
        nx * 0.01,
        0,
      ]),
      [0.022, 1.112, 0.012],
      [1, 1, 1],
      [0.05, 0.12, 0.18],
      0xe6b576,
      { roughness: 0.42, clearcoat: 0.36 }
    );

    // 7. Esophageal Entry & Anatomical J-Shaped Stomach (Y=1.08..1.32)
    addOrganMesh(
      "stomach",
      "Organ: Stomach",
      new THREE.CylinderGeometry(0.009, 0.01, 0.14, 12),
      [0.008, 1.258, 0.006],
      [1, 1, 0.85],
      [0.1, 0, -0.05],
      0xd98476,
      { roughness: 0.42, clearcoat: 0.4 }
    );
    addOrganMesh(
      "stomach",
      "Organ: Stomach",
      createStomachGeometry(),
      [0, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
      0xe08f80,
      { roughness: 0.34, clearcoat: 0.56 }
    );

    // 8. Haustrated Colon & Tightly Coiled Small Intestine (Y=0.89..1.08)
    const colonPoints = [
      new THREE.Vector3(-0.072, 0.92, 0.026),
      new THREE.Vector3(-0.078, 1.045, 0.038),
      new THREE.Vector3(-0.01, 1.062, 0.052),
      new THREE.Vector3(0.074, 1.048, 0.038),
      new THREE.Vector3(0.072, 0.92, 0.028),
      new THREE.Vector3(0.02, 0.895, 0.018),
      new THREE.Vector3(0.0, 0.865, 0.008),
    ];
    addOrganMesh(
      "intestines",
      "Organ: Intestines & Gut Microbiome",
      createHaustratedColonGeometry(colonPoints),
      [0, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
      0xc97b6e,
      { roughness: 0.4, clearcoat: 0.42 }
    );

    const smallBowelPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      const y = 1.032 - t * 0.125;
      const x = Math.sin(t * Math.PI * 7.5) * 0.044;
      const z = 0.038 + Math.cos(t * Math.PI * 11) * 0.016;
      smallBowelPts.push(new THREE.Vector3(x, y, z));
    }
    addOrganMesh(
      "intestines",
      "Organ: Intestines & Gut Microbiome",
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(smallBowelPts), 120, 0.0115, 9, false),
      [0, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
      0xdda092,
      { roughness: 0.36, clearcoat: 0.48 }
    );

    // 9. Bilateral Bean-Shaped Retroperitoneal Kidneys (Right slightly lower below liver)
    addOrganMesh(
      "kidneys",
      "Organs: Kidneys",
      createBeanKidneyGeometry(-1),
      [-0.05, 1.086, -0.034],
      [1, 1, 1],
      [0.04, -0.15, 0.16],
      0x963230,
      { roughness: 0.32, clearcoat: 0.6 }
    );
    addOrganMesh(
      "kidneys",
      "Organs: Kidneys",
      createBeanKidneyGeometry(1),
      [0.05, 1.104, -0.034],
      [1, 1, 1],
      [0.04, 0.15, -0.16],
      0x963230,
      { roughness: 0.32, clearcoat: 0.6 }
    );
  }

  // Materials for Vessels (Deep Arterial Crimson + Medical Cyan-Teal Veins + Gold Nerve Pathways)
  const arteryMat = new THREE.MeshPhysicalMaterial({
    color: 0xc9332b,
    roughness: 0.32,
    metalness: 0.04,
    clearcoat: 0.55,
    emissive: 0x450a0a,
    emissiveIntensity: 0.16,
    transparent: true,
    opacity: 0.96,
  });
  const veinMat = new THREE.MeshPhysicalMaterial({
    color: 0x1ca8b8,
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.52,
    emissive: 0x093a42,
    emissiveIntensity: 0.16,
    transparent: true,
    opacity: 0.94,
  });
  const nerveMat = new THREE.MeshPhysicalMaterial({
    color: 0xe5b869,
    roughness: 0.42,
    metalness: 0.04,
    emissive: 0x5c4212,
    emissiveIntensity: 0.18,
    transparent: true,
    opacity: 0.92,
  });
  disposables.push(arteryMat, veinMat, nerveMat);

  if (options.includeVessels) {
    const addVesselTube = (
      kind: "artery" | "vein" | "nerve",
      points: THREE.Vector3[],
      radius: number,
      label: string
    ) => {
      const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, radius, 7, false);
      const mat = kind === "artery" ? arteryMat : kind === "vein" ? veinMat : nerveMat;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = 3;
      targetGroup.add(mesh);
      disposables.push(geo);
      entries.push({
        mesh,
        material: mat,
        category: "vessels",
        organId: kind === "nerve" ? "brain" : "heart",
        label,
        meshName: label,
        muscleCatalogLabel: null,
        defaultColor: kind === "artery" ? 0xc9332b : kind === "vein" ? 0x1ca8b8 : 0xe5b869,
        baseEmissive: kind === "artery" ? 0x450a0a : kind === "vein" ? 0x093a42 : 0x5c4212,
        baseEmissiveIntensity: 0.16,
        baseRoughness: 0.34,
        baseOpacity: 0.95,
        vesselKind: kind,
      });
    };

    // Systemic Aorta & Vena Cava (Y=0.90..1.38)
    addVesselTube(
      "artery",
      [
        new THREE.Vector3(0.015, 1.31, 0.02),
        new THREE.Vector3(0.008, 1.365, 0.016),
        new THREE.Vector3(-0.015, 1.372, -0.014),
        new THREE.Vector3(-0.01, 1.24, -0.038),
        new THREE.Vector3(-0.008, 0.93, -0.03),
      ],
      0.0095,
      "Aorta & Systemic Arterial Trunk"
    );
    addVesselTube(
      "vein",
      [
        new THREE.Vector3(-0.018, 1.405, 0.016),
        new THREE.Vector3(-0.014, 1.33, 0.018),
        new THREE.Vector3(-0.006, 1.29, 0.016),
      ],
      0.009,
      "Superior Vena Cava"
    );
    addVesselTube(
      "vein",
      [
        new THREE.Vector3(0.012, 1.27, 0.005),
        new THREE.Vector3(0.012, 1.11, -0.025),
        new THREE.Vector3(0.012, 0.92, -0.026),
      ],
      0.0095,
      "Inferior Vena Cava"
    );

    // Bilateral Carotid/Jugular, Subclavian/Brachial Arms, Renal, & Iliac/Femoral Legs
    for (const dir of [-1, 1] as const) {
      addVesselTube(
        "artery",
        [
          new THREE.Vector3(-0.008, 1.37, 0.008),
          new THREE.Vector3(dir * 0.024, 1.46, 0.006),
          new THREE.Vector3(dir * 0.028, 1.59, 0.002),
        ],
        0.0044,
        "Carotid Arteries (Cerebral Supply)"
      );
      addVesselTube(
        "vein",
        [
          new THREE.Vector3(-0.016, 1.4, 0.014),
          new THREE.Vector3(dir * 0.032, 1.47, 0.01),
          new THREE.Vector3(dir * 0.038, 1.58, 0.004),
        ],
        0.0044,
        "Internal Jugular Veins"
      );

      // Arms matched cleanly to GLB Humerus/Radius/Metacarpal coords
      addVesselTube(
        "artery",
        [
          new THREE.Vector3(-0.008, 1.365, 0.008),
          new THREE.Vector3(dir * 0.125, 1.39, 0.004),
          new THREE.Vector3(dir * 0.195, 1.35, -0.018),
          new THREE.Vector3(dir * 0.236, 1.1, -0.014),
          new THREE.Vector3(dir * 0.264, 0.84, 0.016),
        ],
        0.0042,
        "Subclavian & Brachial Arteries"
      );
      addVesselTube(
        "vein",
        [
          new THREE.Vector3(-0.014, 1.395, 0.014),
          new THREE.Vector3(dir * 0.13, 1.38, 0.012),
          new THREE.Vector3(dir * 0.208, 1.335, -0.008),
          new THREE.Vector3(dir * 0.248, 1.095, -0.006),
          new THREE.Vector3(dir * 0.274, 0.835, 0.022),
        ],
        0.0042,
        "Subclavian & Basilic Veins"
      );

      // Renal vessels
      addVesselTube(
        "artery",
        [new THREE.Vector3(-0.008, 1.1, -0.034), new THREE.Vector3(dir * 0.045, 1.095, -0.035)],
        0.0036,
        "Renal Arteries"
      );
      addVesselTube(
        "vein",
        [new THREE.Vector3(0.012, 1.095, -0.024), new THREE.Vector3(dir * 0.045, 1.09, -0.032)],
        0.0038,
        "Renal Veins"
      );

      // Legs matched cleanly to GLB Femur/Tibia coords
      addVesselTube(
        "artery",
        [
          new THREE.Vector3(-0.008, 0.93, -0.028),
          new THREE.Vector3(dir * 0.075, 0.85, 0.006),
          new THREE.Vector3(dir * 0.088, 0.65, 0.01),
          new THREE.Vector3(dir * 0.084, 0.44, -0.015),
          new THREE.Vector3(dir * 0.08, 0.09, -0.012),
        ],
        0.0052,
        "Iliac & Femoral Arteries"
      );
      addVesselTube(
        "vein",
        [
          new THREE.Vector3(0.012, 0.92, -0.024),
          new THREE.Vector3(dir * 0.084, 0.845, 0.012),
          new THREE.Vector3(dir * 0.078, 0.64, 0.018),
          new THREE.Vector3(dir * 0.076, 0.44, -0.006),
          new THREE.Vector3(dir * 0.072, 0.09, -0.004),
        ],
        0.005,
        "Femoral & Saphenous Veins"
      );

      // Sciatic & Brachial Nerve Pathways (highlighted for B12)
      addVesselTube(
        "nerve",
        [
          new THREE.Vector3(0, 1.48, -0.028),
          new THREE.Vector3(dir * 0.06, 1.41, -0.028),
          new THREE.Vector3(dir * 0.2, 1.33, -0.026),
          new THREE.Vector3(dir * 0.242, 1.09, -0.022),
        ],
        0.0022,
        "Brachial Plexus Nerves"
      );
      addVesselTube(
        "nerve",
        [
          new THREE.Vector3(dir * 0.022, 0.94, -0.045),
          new THREE.Vector3(dir * 0.082, 0.82, -0.036),
          new THREE.Vector3(dir * 0.092, 0.56, -0.028),
          new THREE.Vector3(dir * 0.086, 0.22, -0.032),
        ],
        0.0024,
        "Sciatic & Peripheral Nerves"
      );
    }
  }

  // Animated Flow Tracer Pathways in native GLB metric coordinates (Y=0.008..1.707m)
  const tracerCurves = {
    brain: [
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.018, 1.285, 0.025),
        new THREE.Vector3(-0.008, 1.37, 0.008),
        new THREE.Vector3(-0.024, 1.47, 0.006),
        new THREE.Vector3(-0.024, 1.635, -0.015),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.018, 1.285, 0.025),
        new THREE.Vector3(0.006, 1.37, 0.01),
        new THREE.Vector3(0.026, 1.47, 0.006),
        new THREE.Vector3(0.024, 1.635, -0.015),
      ]),
    ],
    heart: [
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.02, 1.285, 0.028),
        new THREE.Vector3(-0.01, 1.365, 0.01),
        new THREE.Vector3(-0.14, 1.385, 0.002),
        new THREE.Vector3(-0.255, 0.92, 0.01),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.02, 1.285, 0.028),
        new THREE.Vector3(-0.008, 1.1, -0.032),
        new THREE.Vector3(0.08, 0.85, 0.006),
        new THREE.Vector3(0.084, 0.44, -0.015),
      ]),
    ],
    bones: [
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 1.36, 0.075),
        new THREE.Vector3(-0.11, 1.4, 0.02),
        new THREE.Vector3(-0.2, 1.36, -0.02),
        new THREE.Vector3(-0.255, 0.92, -0.01),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 1.08, -0.05),
        new THREE.Vector3(0.085, 0.88, -0.02),
        new THREE.Vector3(0.09, 0.62, -0.01),
        new THREE.Vector3(0.082, 0.22, -0.02),
      ]),
    ],
    muscles: [
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.01, 1.35, 0.01),
        new THREE.Vector3(-0.14, 1.38, -0.01),
        new THREE.Vector3(-0.225, 1.18, -0.01),
        new THREE.Vector3(-0.265, 0.9, 0.015),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.008, 0.93, -0.02),
        new THREE.Vector3(0.09, 0.82, 0.01),
        new THREE.Vector3(0.092, 0.6, 0.012),
        new THREE.Vector3(0.086, 0.24, 0.008),
      ]),
    ],
    digestive: [
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.045, 1.12, 0.04),
        new THREE.Vector3(-0.042, 1.14, 0.028),
        new THREE.Vector3(-0.01, 1.24, -0.02),
        new THREE.Vector3(0.02, 1.29, 0.028),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, 0.98, 0.04),
        new THREE.Vector3(-0.045, 1.09, -0.03),
        new THREE.Vector3(-0.01, 1.24, -0.03),
        new THREE.Vector3(0.018, 1.32, 0.02),
      ]),
    ],
  };

  return {
    heartMesh,
    arteryMat,
    veinMat,
    nerveMat,
    tracerCurves,
  };
}
