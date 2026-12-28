"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  Activity,
  Box,
  Compass,
  Layers,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
} from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import type { OrganId } from "@/types/nutrition";
import {
  classifyAnatomyMesh,
  isCartilageMeshName,
  isCutawayHiddenMuscleName,
  isMeshNutrientTarget,
  mapAnatomyMeshToRegion,
} from "@/components/anatomy/anatomy-classifier";
import {
  buildTranslucentBodyShell,
  buildVisceraAndVessels,
  type RegisteredAtlasMesh,
} from "@/components/anatomy/anatomy-atlas-builder";
import {
  createAnatomicalMuscleTextures,
  createBoneTextures,
  createStudioShadowTexture,
} from "@/components/anatomy/anatomy-geometry";

export type AnatomyViewPreset = "front" | "three_quarter" | "back" | "side";
export type AnatomyLayerMode =
  | "combined"
  | "muscles"
  | "skeleton"
  | "vascular"
  | "organs";
export type AnatomyIsolateMode = "impact" | "benefit" | "risk" | "full";

export interface MuscleCatalogItem {
  id: string;
  label: string;
  shortLabel: string;
  side: "front" | "back";
}

export const ANATOMY_MUSCLE_CATALOG: MuscleCatalogItem[] = [
  { id: "neck-scm", label: "Neck & Sternocleidomastoid", shortLabel: "Neck / SCM", side: "front" },
  { id: "deltoids-front", label: "Anterior Deltoids (Shoulders)", shortLabel: "Front Delts", side: "front" },
  { id: "pectorals", label: "Pectoralis Major (Chest)", shortLabel: "Pectorals", side: "front" },
  { id: "serratus", label: "Serratus Anterior (Ribs)", shortLabel: "Serratus", side: "front" },
  { id: "biceps", label: "Biceps Brachii", shortLabel: "Biceps", side: "front" },
  { id: "forearms-front", label: "Forearm Flexors", shortLabel: "Forearm Flexors", side: "front" },
  { id: "abs", label: "Rectus Abdominis (Core / Abs)", shortLabel: "Rectus Abs", side: "front" },
  { id: "obliques", label: "External Obliques", shortLabel: "Obliques", side: "front" },
  { id: "quadriceps", label: "Quadriceps (Thighs)", shortLabel: "Quadriceps", side: "front" },
  { id: "tibialis", label: "Tibialis Anterior (Shins)", shortLabel: "Tibialis", side: "front" },
  { id: "trapezius", label: "Trapezius (Upper Back)", shortLabel: "Trapezius", side: "back" },
  { id: "deltoids-back", label: "Posterior Deltoids", shortLabel: "Rear Delts", side: "back" },
  { id: "lats", label: "Latissimus Dorsi (Lats)", shortLabel: "Lats", side: "back" },
  { id: "triceps", label: "Triceps Brachii", shortLabel: "Triceps", side: "back" },
  { id: "forearms-back", label: "Forearm Extensors", shortLabel: "Forearm Ext.", side: "back" },
  { id: "lower-back", label: "Erector Spinae (Lower Back)", shortLabel: "Lower Back", side: "back" },
  { id: "glutes", label: "Gluteus Maximus (Glutes)", shortLabel: "Glutes", side: "back" },
  { id: "hamstrings", label: "Hamstrings", shortLabel: "Hamstrings", side: "back" },
  { id: "calves-back", label: "Gastrocnemius (Calves)", shortLabel: "Calves", side: "back" },
];

export interface Anatomy3DViewerProps {
  view: "front" | "back";
  layerMode: AnatomyLayerMode;
  selectedOrgan: OrganId;
  focusedMuscleLabel: string | null;
  muscleTone: "risk" | "benefit" | "neutral";
  organTones: Record<OrganId, "risk" | "benefit" | "neutral">;
  onSelectOrgan: (id: OrganId, muscleLabel?: string | null) => void;
  onChangeView: (view: "front" | "back") => void;
  onChangeLayerMode?: (mode: AnatomyLayerMode) => void;
  studioStage?: boolean;
  journeyFocus?: "full" | "digestive" | "muscles" | "exploded" | null;
  explodeLayers?: boolean;
  onToggleExplode?: (exploded: boolean) => void;
}

const LAYER_MODES: Array<{ id: AnatomyLayerMode; label: string }> = [
  { id: "combined", label: "Cutaway" },
  { id: "muscles", label: "Muscles" },
  { id: "skeleton", label: "Skeleton" },
  { id: "vascular", label: "Vessels & Organs" },
];

const GLB_MODEL_URL = "/models/human-anatomy.glb";

export function Anatomy3DViewer({
  view,
  layerMode,
  selectedOrgan,
  focusedMuscleLabel,
  muscleTone,
  organTones,
  onSelectOrgan,
  onChangeView,
  onChangeLayerMode,
  studioStage = false,
  journeyFocus = null,
  explodeLayers,
  onToggleExplode,
}: Anatomy3DViewerProps) {
  const { copy } = useLanguage();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({
    layerMode,
    selectedOrgan,
    focusedMuscleLabel,
    muscleTone,
    organTones,
    onSelectOrgan,
  });

  const cameraTargetAzimuthRef = useRef<number>(0.24);
  const cameraTargetDistRef = useRef<number | null>(null);
  const cameraTargetLookYRef = useRef<number>(-0.02);
  const animateCameraRef = useRef<boolean>(false);
  const requestRenderRef = useRef<() => void>(() => {});

  const [localExplode, setLocalExplode] = useState(false);
  const isExploded = explodeLayers ?? localExplode;
  const targetExplodeRef = useRef(0);
  const currentExplodeRef = useRef(0);
  const handleExplodeToggle = () => {
    const next = !isExploded;
    setLocalExplode(next);
    onToggleExplode?.(next);
  };

  const [autoSpin, setAutoSpin] = useState(false);
  const autoSpinRef = useRef(false);
  const [flowActive, setFlowActive] = useState(true);
  const flowActiveRef = useRef(true);
  const [tourActive, setTourActive] = useState(false);
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [cameraPreset, setCameraPreset] = useState<AnatomyViewPreset>("three_quarter");
  const [modelLoaded, setModelLoaded] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const organTonesSignature = `${organTones.heart}-${organTones.liver}-${organTones.stomach}-${organTones.intestines}-${organTones.kidneys}-${organTones.bones}-${organTones.muscles}-${organTones.brain}-${organTones.skin}-${muscleTone}`;

  const [isolateState, setIsolateState] = useState<{
    signature: string;
    mode: AnatomyIsolateMode;
  }>(() => ({ signature: organTonesSignature, mode: "impact" }));

  const isolateMode: AnatomyIsolateMode =
    isolateState.signature === organTonesSignature ? isolateState.mode : "impact";

  const setIsolateMode = (mode: AnatomyIsolateMode) => {
    setIsolateState({ signature: organTonesSignature, mode });
  };

  const isolateModeRef = useRef<AnatomyIsolateMode>("impact");

  useEffect(() => {
    isolateModeRef.current = isolateMode;
    requestRenderRef.current();
  }, [isolateMode]);

  useEffect(() => {
    propsRef.current = {
      layerMode,
      selectedOrgan,
      focusedMuscleLabel,
      muscleTone,
      organTones,
      onSelectOrgan,
    };
    requestRenderRef.current();
  }, [layerMode, selectedOrgan, focusedMuscleLabel, muscleTone, organTones, onSelectOrgan]);

  // Sync Exploded Layers animation target & wider studio camera framing
  useEffect(() => {
    targetExplodeRef.current = isExploded ? 1 : 0;
    if (isExploded) {
      cameraTargetAzimuthRef.current = 0.08;
      cameraTargetDistRef.current = studioStage ? 4.35 : 4.05;
      cameraTargetLookYRef.current = 0.0;
      animateCameraRef.current = true;
    } else if (!journeyFocus || journeyFocus === "full") {
      cameraTargetDistRef.current = studioStage ? 3.72 : 3.45;
      cameraTargetLookYRef.current = -0.02;
      animateCameraRef.current = true;
    }
    requestRenderRef.current();
  }, [isExploded, studioStage, journeyFocus]);

  // Smoothly auto-orbit & zoom cinematically when user selects a specific organ
  useEffect(() => {
    if (isExploded) return;
    if (selectedOrgan === "brain") {
      cameraTargetAzimuthRef.current = 0.22;
      cameraTargetDistRef.current = 1.65;
      cameraTargetLookYRef.current = 0.72;
      animateCameraRef.current = true;
    } else if (selectedOrgan === "heart") {
      cameraTargetAzimuthRef.current = 0.16;
      cameraTargetDistRef.current = 2.05;
      cameraTargetLookYRef.current = 0.26;
      animateCameraRef.current = true;
    } else if (
      selectedOrgan === "stomach" ||
      selectedOrgan === "liver" ||
      selectedOrgan === "intestines"
    ) {
      cameraTargetAzimuthRef.current = 0.14;
      cameraTargetDistRef.current = 2.05;
      cameraTargetLookYRef.current = 0.04;
      animateCameraRef.current = true;
    } else if (selectedOrgan === "kidneys") {
      cameraTargetAzimuthRef.current = Math.PI - 0.12;
      cameraTargetDistRef.current = 2.15;
      cameraTargetLookYRef.current = 0.08;
      animateCameraRef.current = true;
      queueMicrotask(() => setCameraPreset("back"));
    }
    requestRenderRef.current();
  }, [selectedOrgan, isExploded]);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
    if (autoSpin) requestRenderRef.current();
  }, [autoSpin]);

  useEffect(() => {
    flowActiveRef.current = flowActive;
    if (flowActive) requestRenderRef.current();
  }, [flowActive]);

  // P2 Guided Animation Tour: steps smoothly through impacted Good & Harmful organs
  useEffect(() => {
    if (!tourActive) return;
    const impacted = (Object.keys(organTones) as OrganId[]).filter(
      (id) => organTones[id] !== "neutral"
    );
    const cycleList: OrganId[] =
      impacted.length > 0 ? impacted : ["muscles", "heart", "stomach", "liver", "bones"];
    let cursor = Math.max(0, cycleList.indexOf(selectedOrgan));
    const timer = setInterval(() => {
      cursor = (cursor + 1) % cycleList.length;
      const nextOrg = cycleList[cursor];
      onSelectOrgan(nextOrg, null);
      cameraTargetAzimuthRef.current =
        nextOrg === "kidneys" ? Math.PI - 0.14 : cursor % 2 === 0 ? 0.24 : -0.24;
      animateCameraRef.current = true;
      requestRenderRef.current();
    }, 2800);
    return () => clearInterval(timer);
  }, [tourActive, organTones, selectedOrgan, onSelectOrgan]);

  useEffect(() => {
    const nextPreset: AnatomyViewPreset = view === "back" ? "back" : "three_quarter";
    cameraTargetAzimuthRef.current = view === "back" ? Math.PI - 0.1 : 0.24;
    animateCameraRef.current = true;
    requestRenderRef.current();
    queueMicrotask(() => setCameraPreset(nextPreset));
  }, [view]);

  // Smoothly pan/zoom 3D camera during Guided Meal Journey stages
  useEffect(() => {
    if (!journeyFocus) return;
    if (journeyFocus === "exploded") {
      cameraTargetAzimuthRef.current = 0.08;
      cameraTargetDistRef.current = studioStage ? 4.35 : 4.05;
      cameraTargetLookYRef.current = 0.0;
    } else if (journeyFocus === "digestive") {
      cameraTargetAzimuthRef.current = 0.14;
      cameraTargetDistRef.current = 2.05;
      cameraTargetLookYRef.current = 0.04;
    } else if (journeyFocus === "muscles") {
      cameraTargetAzimuthRef.current = 0.28;
      cameraTargetDistRef.current = 2.85;
      cameraTargetLookYRef.current = 0.12;
    } else {
      cameraTargetAzimuthRef.current = 0.24;
      cameraTargetDistRef.current = studioStage ? 3.72 : 3.45;
      cameraTargetLookYRef.current = -0.02;
    }
    animateCameraRef.current = true;
    requestRenderRef.current();
  }, [journeyFocus, studioStage]);

  const jumpPreset = (preset: AnatomyViewPreset) => {
    setCameraPreset(preset);
    setAutoSpin(false);
    cameraTargetDistRef.current = isExploded
      ? studioStage
        ? 4.35
        : 4.05
      : studioStage
        ? 3.72
        : 3.45;
    cameraTargetLookYRef.current = -0.02;
    if (preset === "front") {
      cameraTargetAzimuthRef.current = 0.02;
      onChangeView("front");
    } else if (preset === "three_quarter") {
      cameraTargetAzimuthRef.current = 0.3;
      onChangeView("front");
    } else if (preset === "side") {
      cameraTargetAzimuthRef.current = Math.PI / 2;
    } else {
      cameraTargetAzimuthRef.current = Math.PI - 0.06;
      onChangeView("back");
    }
    animateCameraRef.current = true;
    requestRenderRef.current();
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      queueMicrotask(() => setWebglError(true));
      return;
    }

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 480;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.62;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 30);
    camera.position.set(0.55, 0.06, studioStage ? 3.72 : 3.45);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.12;
    controls.enablePan = false;
    controls.minDistance = 1.15;
    controls.maxDistance = 4.9;
    controls.minPolarAngle = Math.PI * 0.15;
    controls.maxPolarAngle = Math.PI * 0.85;
    controls.target.set(0, -0.02, 0);
    controls.update();

    // 3-Point Medical-Lab Studio Lighting (crisp specular separation on obsidian backdrop)
    const hemi = new THREE.HemisphereLight(0xeef6f3, 0x0b1214, 0.65);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.58);
    keyLight.position.set(2.2, 3.4, 3.1);
    scene.add(keyLight);

    const coolRimLight = new THREE.DirectionalLight(0x9be7d8, 1.38);
    coolRimLight.position.set(-2.3, 2.2, -2.8);
    scene.add(coolRimLight);

    const underFillLight = new THREE.DirectionalLight(0xd9ece6, 0.5);
    underFillLight.position.set(-1.4, -1.8, 2.0);
    scene.add(underFillLight);

    const { bumpMap: muscleBump } = createAnatomicalMuscleTextures();
    const { albedoMap: boneMap, bumpMap: boneBump } = createBoneTextures();
    const shadowTex = createStudioShadowTexture();
    const disposables: Array<{ dispose: () => void }> = [
      envTarget.texture,
      muscleBump,
      boneMap,
      boneBump,
      shadowTex,
    ];

    // Normalized studio stage group holding studio floor shadow & metric-aligned anatomy
    const stageRoot = new THREE.Group();
    scene.add(stageRoot);

    const shadowGeo = new THREE.PlaneGeometry(0.95, 0.95);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.945;
    stageRoot.add(shadowPlane);
    disposables.push(shadowGeo, shadowMat);

    const ringGeo = new THREE.RingGeometry(0.42, 0.445, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.42,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.942;
    stageRoot.add(ring);
    disposables.push(ringGeo, ringMat);

    const outerRingGeo = new THREE.RingGeometry(0.52, 0.528, 64);
    const outerRingMat = new THREE.MeshBasicMaterial({
      color: 0xf3ca7a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.22,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = -0.944;
    stageRoot.add(outerRing);
    disposables.push(outerRingGeo, outerRingMat);

    // GLB + Atlas metric container (normalized so height = 1.84m, feet at y = -0.935)
    const anatomyMetricRoot = new THREE.Group();
    stageRoot.add(anatomyMetricRoot);

    const registeredMeshes: RegisteredAtlasMesh[] = [];
    const glbCounts = {
      skin: 0,
      organs: 0,
      vessels: 0,
    };

    let heartMesh: THREE.Mesh | null = null;
    let arteryMat: THREE.MeshPhysicalMaterial | null = null;
    let veinMat: THREE.MeshPhysicalMaterial | null = null;
    let nerveMat: THREE.MeshPhysicalMaterial | null = null;
    let tracerCurves: Record<
      "brain" | "heart" | "bones" | "muscles" | "digestive",
      THREE.CatmullRomCurve3[]
    > | null = null;

    const tracerGeo = new THREE.SphereGeometry(0.011, 10, 8);
    const tracerMat = new THREE.MeshBasicMaterial({
      color: 0xffd98a,
      transparent: true,
      opacity: 0.95,
    });
    const tracers = Array.from({ length: 6 }, (_, i) => {
      const m = new THREE.Mesh(tracerGeo, tracerMat);
      m.renderOrder = 6;
      anatomyMetricRoot.add(m);
      return { mesh: m, phase: i / 6, branchIdx: i % 2 };
    });
    disposables.push(tracerGeo, tracerMat);

    const normalizeMetricRoot = () => {
      anatomyMetricRoot.scale.set(1, 1, 1);
      anatomyMetricRoot.position.set(0, 0, 0);
      anatomyMetricRoot.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(anatomyMetricRoot);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      if (size.y > 0.1) {
        const scale = 1.82 / size.y;
        anatomyMetricRoot.scale.setScalar(scale);
        anatomyMetricRoot.position.set(
          -center.x * scale,
          -0.935 - box.min.y * scale,
          -center.z * scale
        );
      }
    };

    // Initial baseline shell/organs/vessels in GLB metric space while GLB streams in
    const populateAugmentations = () => {
      if (glbCounts.skin === 0) {
        buildTranslucentBodyShell(anatomyMetricRoot, registeredMeshes, disposables);
      }
      const viscera = buildVisceraAndVessels(
        anatomyMetricRoot,
        registeredMeshes,
        disposables,
        {
          includeOrgans: glbCounts.organs < 4,
          includeVessels: glbCounts.vessels < 4,
        }
      );
      heartMesh = viscera.heartMesh;
      arteryMat = viscera.arteryMat;
      veinMat = viscera.veinMat;
      nerveMat = viscera.nerveMat;
      tracerCurves = viscera.tracerCurves;
      normalizeMetricRoot();
    };

    let disposed = false;

    // On slow mobile data or Save-Data mode, skip the 8.25 MB GLB download & render instant procedural 3D
    const navConn = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    const isConstrainedNetwork = Boolean(
      navConn?.saveData ||
        navConn?.effectiveType === "2g" ||
        navConn?.effectiveType === "slow-2g"
    );

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath("/draco/");
    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);

    if (isConstrainedNetwork) {
      populateAugmentations();
      queueMicrotask(() => setModelLoaded(true));
    } else {
      gltfLoader.load(
      GLB_MODEL_URL,
      (gltf) => {
        if (disposed) return;

        // Deduplicated shared PBR materials by anatomical role
        const muscleMat = new THREE.MeshPhysicalMaterial({
          color: 0xc45b56,
          bumpMap: muscleBump,
          bumpScale: 0.008,
          roughness: 0.62,
          metalness: 0.02,
          sheen: 0.25,
          sheenRoughness: 0.65,
          sheenColor: new THREE.Color(0xf2b5ac),
          transparent: true,
          opacity: 0.99,
        });
        const boneMat = new THREE.MeshPhysicalMaterial({
          color: 0xe2d7bd,
          map: boneMap,
          bumpMap: boneBump,
          bumpScale: 0.006,
          roughness: 0.48,
          metalness: 0.02,
          clearcoat: 0.14,
          clearcoatRoughness: 0.45,
          transparent: true,
          opacity: 0.99,
        });
        const cartilageMat = new THREE.MeshPhysicalMaterial({
          color: 0xd8dce0,
          roughness: 0.42,
          metalness: 0.02,
          clearcoat: 0.24,
          clearcoatRoughness: 0.35,
          transparent: true,
          opacity: 0.98,
        });
        disposables.push(muscleMat, boneMat, cartilageMat);

        gltf.scene.traverse((obj) => {
          if (!(obj instanceof THREE.Mesh)) return;
          const meshName = obj.name || obj.parent?.name || "Anatomical Mesh";
          const category = classifyAnatomyMesh(meshName);
          const mapped = mapAnatomyMeshToRegion(meshName, category);

          if (category === "skin_shell") glbCounts.skin += 1;
          if (category === "organs") glbCounts.organs += 1;
          if (category === "vessels") glbCounts.vessels += 1;

          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }

          const isCartilage = category === "skeleton" && isCartilageMeshName(meshName);
          const templateMat =
            category === "skeleton"
              ? isCartilage
                ? cartilageMat
                : boneMat
              : muscleMat;

          // Clone material per anatomical highlight bucket? No—cloning per mesh allows individual
          // gold/dimming highlight without touching 826 GPU shaders unnecessarily:
          // Actually create lightweight shared materials by default and swap dynamically on highlight!
          const clonedMat = templateMat.clone();
          disposables.push(clonedMat);
          disposables.push(obj.geometry);
          obj.material = clonedMat;

          registeredMeshes.push({
            mesh: obj,
            material: clonedMat,
            category,
            organId: mapped.organId,
            label: mapped.label,
            meshName,
            muscleCatalogLabel: mapped.muscleCatalogLabel,
            defaultColor:
              category === "skeleton" ? (isCartilage ? 0xd8dce0 : 0xe2d7bd) : 0xc45b56,
            baseEmissive: 0x000000,
            baseEmissiveIntensity: 0,
            baseRoughness: clonedMat.roughness,
            baseOpacity: clonedMat.opacity,
            cutawayHide:
              category === "muscles" && isCutawayHiddenMuscleName(meshName),
            isCartilage,
          });
        });

        anatomyMetricRoot.add(gltf.scene);
        populateAugmentations();
        setModelLoaded(true);
        requestRenderRef.current();
      },
      undefined,
      () => {
        if (disposed) return;
        // Graceful offline/missing GLB augmentation fallback
        populateAugmentations();
        setModelLoaded(true);
        requestRenderRef.current();
      }
    );
    }

    // Throttled Pointer Raycasting (excludes translucent skin_shell so clicks pierce cleanly!)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let currentHoverKey: string | null = null;
    const hoveredLabelRef = { current: null as string | null };
    let lastHoverTime = 0;

    const getHitMeta = (clientX: number, clientY: number): RegisteredAtlasMesh | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const candidates = registeredMeshes
        .filter((e) => e.mesh.visible && e.category !== "skin_shell")
        .map((e) => e.mesh);
      const hits = raycaster.intersectObjects(candidates, false);
      if (hits.length > 0) {
        const hitObj = hits[0].object;
        return registeredMeshes.find((e) => e.mesh === hitObj) ?? null;
      }
      return null;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTime < 65) return;
      lastHoverTime = now;

      const hit = getHitMeta(e.clientX, e.clientY);
      const nextKey = hit ? `${hit.organId}:${hit.label}` : null;
      if (nextKey !== currentHoverKey) {
        currentHoverKey = nextKey;
        hoveredLabelRef.current = hit?.label ?? null;
        setHoveredLabel(hit?.label ?? null);
        renderer.domElement.style.cursor = hit ? "pointer" : "grab";
        requestRender();
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      animateCameraRef.current = false;
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return;
      const hit = getHitMeta(e.clientX, e.clientY);
      if (hit) {
        propsRef.current.onSelectOrgan(
          hit.organId,
          hit.category === "muscles"
            ? hit.muscleCatalogLabel ?? hit.label
            : hit.category === "skeleton"
              ? hit.label
              : null
        );
      }
    };

    renderer.domElement.addEventListener("pointermove", handlePointerMove);
    renderer.domElement.addEventListener("pointerdown", handlePointerDown);
    renderer.domElement.addEventListener("pointerup", handlePointerUp);

    let resizeTimer: number | null = null;
    const resizeObserver = new ResizeObserver((entries) => {
      if (resizeTimer) window.cancelAnimationFrame(resizeTimer);
      resizeTimer = window.requestAnimationFrame(() => {
        for (const entry of entries) {
          const w = Math.max(240, Math.round(entry.contentRect.width));
          const h = Math.max(340, Math.round(entry.contentRect.height));
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
          requestRender();
        }
      });
    });
    resizeObserver.observe(container);

    let rafId: number | null = null;
    let isInViewport = true;
    const clock = new THREE.Clock();

    const GOOD_GREEN = new THREE.Color(0x22c55e);
    const GOOD_BONE_SAGE = new THREE.Color(0x6ee7b7);
    const MODERATION_AMBER = new THREE.Color(0xf59e0b);
    const SCRATCH_COLOR = new THREE.Color();
    const basePositionsMap = new WeakMap<THREE.Object3D, THREE.Vector3>();

    const applyVisualState = (t: number) => {
      const {
        layerMode: lmRaw,
        selectedOrgan: selOrg,
        focusedMuscleLabel: focusM,
        muscleTone: mTone,
        organTones: oTones,
      } = propsRef.current;

      const curExplode = currentExplodeRef.current;
      const exploding = curExplode > 0.02;
      const rootScale = Math.max(0.001, anatomyMetricRoot.scale.x);
      const lm = exploding ? "combined" : lmRaw === "organs" ? "vascular" : lmRaw;
      const iso = isolateModeRef.current;
      const hasAnyImpact =
        mTone !== "neutral" || Object.values(oTones).some((tone) => tone !== "neutral");
      const effectiveIso: AnatomyIsolateMode =
        iso === "impact" && !hasAnyImpact ? "full" : iso;
      const isIsolated = effectiveIso !== "full";
      const hasBenefit =
        mTone === "benefit" || Object.values(oTones).some((t) => t === "benefit");
      const hasRisk =
        mTone === "risk" || Object.values(oTones).some((t) => t === "risk");
      const hasImpactedVisceralOrgan =
        oTones.heart !== "neutral" ||
        oTones.liver !== "neutral" ||
        oTones.stomach !== "neutral" ||
        oTones.intestines !== "neutral" ||
        oTones.kidneys !== "neutral" ||
        oTones.brain !== "neutral";

      const flowPulse = flowActiveRef.current ? 0.5 + 0.5 * Math.sin(t * 3.6) : 0;

      // Color studio ring calmly (emerald support or warm moderation amber — never alarmist red)
      ringMat.color.setHex(
        effectiveIso === "risk" || (hasRisk && !hasBenefit)
          ? 0xf59e0b
          : hasBenefit
            ? 0x10b981
            : 0x34d399
      );

      for (const entry of registeredMeshes) {
        const { mesh, material, category, cutawayHide } = entry;
        const entryTone: "risk" | "benefit" | "neutral" =
          entry.organId === "muscles" && mTone !== "neutral"
            ? mTone
            : oTones[entry.organId];

        const isTarget = isMeshNutrientTarget(
          selOrg,
          focusM,
          category,
          entry.organId,
          entry.muscleCatalogLabel,
          entry.meshName
        );
        const isHovered =
          hoveredLabelRef.current !== null && hoveredLabelRef.current === entry.label;

        // 0. Smooth Exploded Anatomy layer displacement (Muscles Left | Skeleton Center | Organs/Vessels Right)
        if (!basePositionsMap.has(mesh)) {
          basePositionsMap.set(mesh, mesh.position.clone());
        }
        const basePos = basePositionsMap.get(mesh)!;
        if (exploding) {
          let xWorldShift = 0;
          let zWorldShift = 0;
          if (category === "muscles") {
            xWorldShift = -0.34 * curExplode;
            zWorldShift = 0.04 * curExplode;
          } else if (category === "organs" || category === "vessels") {
            xWorldShift = 0.34 * curExplode;
            zWorldShift = 0.14 * curExplode;
          }
          mesh.position.set(
            basePos.x + xWorldShift / rootScale,
            basePos.y,
            basePos.z + zWorldShift / rootScale
          );
        } else if (!mesh.position.equals(basePos)) {
          mesh.position.copy(basePos);
        }

        // 1. Visibility per layer & Isolation engine
        if (exploding) {
          mesh.visible = category === "skin_shell" ? true : !(category === "organs" && entry.isLungOrDiaphragm && isIsolated);
        } else if (category === "skin_shell") {
          // Subtle ghost hologram outline stays on so highlighted organs anchor clearly to human body
          mesh.visible = true;
        } else if (isIsolated && lm === "combined") {
          const forceSelectedMuscle =
            selOrg === "muscles" &&
            Boolean(focusM) &&
            entry.muscleCatalogLabel === focusM;
          const forceSelectedBone = selOrg === "bones" && category === "skeleton";
          const matchesToneFilter =
            effectiveIso === "benefit"
              ? entryTone === "benefit"
              : effectiveIso === "risk"
                ? entryTone === "risk"
                : entryTone !== "neutral";

          if (category === "organs") {
            if (entry.isLungOrDiaphragm) {
              // Hide neutral lungs/diaphragm in isolated mode so heart/liver/stomach shine clearly
              mesh.visible = false;
            } else {
              mesh.visible = matchesToneFilter || isTarget;
            }
          } else if (category === "vessels") {
            // Keep minimal subtle vessels only when heart or brain is the isolated highlight
            mesh.visible =
              matchesToneFilter &&
              (entry.organId === "heart" || entry.organId === "brain") &&
              entry.vesselKind !== undefined;
          } else if (category === "skeleton") {
            mesh.visible = matchesToneFilter || forceSelectedBone;
          } else {
            // Muscles: keep chest/abs open if internal organs are highlighted, or isolate toned muscles when chosen
            mesh.visible =
              forceSelectedMuscle ||
              (matchesToneFilter &&
                !cutawayHide &&
                (!hasImpactedVisceralOrgan || isTarget));
          }
        } else if (category === "muscles") {
          if (lm === "muscles") {
            mesh.visible = isIsolated
              ? entryTone !== "neutral" || isTarget
              : true;
          } else if (lm === "combined") {
            const forceFocus =
              selOrg === "muscles" &&
              Boolean(focusM) &&
              entry.muscleCatalogLabel === focusM;
            mesh.visible = !cutawayHide || forceFocus;
          } else {
            mesh.visible = false;
          }
        } else if (category === "skeleton") {
          if (lm === "skeleton") {
            mesh.visible = isIsolated ? entryTone !== "neutral" || selOrg === "bones" : true;
          } else {
            mesh.visible = lm === "combined";
          }
        } else if (category === "organs") {
          mesh.visible =
            (lm === "combined" || lm === "vascular") &&
            (!isIsolated || !entry.isLungOrDiaphragm) &&
            (!isIsolated ||
              (effectiveIso === "benefit"
                ? entryTone === "benefit"
                : effectiveIso === "risk"
                  ? entryTone === "risk"
                  : entryTone !== "neutral") ||
              isTarget);
        } else if (category === "vessels") {
          mesh.visible = lm === "vascular" || lm === "combined";
        }

        if (!mesh.visible) continue;

        if (category === "skin_shell") {
          const skinTone = oTones.skin;
          if (isIsolated) {
            material.opacity = selOrg === "skin" ? 0.24 : 0.085;
            material.color.setHex(
              effectiveIso === "risk" || (hasRisk && !hasBenefit)
                ? 0xfde68a
                : hasBenefit
                  ? 0x6ee7b7
                  : 0x94a3b8
            );
            material.emissive.setHex(
              effectiveIso === "risk" || (hasRisk && !hasBenefit)
                ? 0x78350f
                : hasBenefit
                  ? 0x064e3b
                  : 0x1e293b
            );
            material.emissiveIntensity = 0.26;
          } else {
            material.opacity =
              selOrg === "skin"
                ? 0.28
                : lm === "skeleton"
                  ? 0.1
                  : lm === "vascular"
                    ? 0.15
                    : 0.13;
            material.color.setHex(
              selOrg === "skin"
                ? skinTone === "risk"
                  ? 0xfbbf24
                  : skinTone === "benefit"
                    ? 0x4ade80
                    : 0xe5b869
                : 0xc8d8ea
            );
            material.emissive.setHex(
              selOrg === "skin"
                ? skinTone === "risk"
                  ? 0x92400e
                  : skinTone === "benefit"
                    ? 0x166534
                    : 0x614410
                : 0x3b4d63
            );
            material.emissiveIntensity = selOrg === "skin" ? 0.36 : 0.32;
          }
          continue;
        }

        if (category === "vessels") {
          const vTone = oTones.heart;
          material.color.setHex(entry.defaultColor);
          if (vTone === "risk") {
            material.emissive.setHex(0xd97706);
            material.emissiveIntensity =
              isHovered || isTarget
                ? 0.42 + flowPulse * 0.22
                : (isIsolated ? 0.26 : 0.18) + flowPulse * 0.15;
          } else if (vTone === "benefit") {
            material.emissive.setHex(0x16a34a);
            material.emissiveIntensity =
              isHovered || isTarget
                ? 0.44 + flowPulse * 0.24
                : (isIsolated ? 0.28 : 0.18) + flowPulse * 0.15;
          } else {
            material.emissive.setHex(isHovered || isTarget ? 0xe5b869 : entry.baseEmissive);
            material.emissiveIntensity =
              isHovered || isTarget
                ? 0.28 + flowPulse * 0.24
                : flowActiveRef.current
                  ? entry.baseEmissiveIntensity + flowPulse * 0.2
                  : entry.baseEmissiveIntensity;
          }
          material.opacity = isIsolated ? 0.65 : 0.98;
          continue;
        }

        if (category === "organs") {
          const orgActive = isHovered || isTarget;
          if (entryTone === "risk") {
            SCRATCH_COLOR.setHex(entry.defaultColor).lerp(
              MODERATION_AMBER,
              entry.isLungOrDiaphragm ? 0.18 : isIsolated ? 0.56 : 0.44
            );
            material.color.copy(SCRATCH_COLOR);
            material.emissive.setHex(0xd97706);
            material.emissiveIntensity = entry.isLungOrDiaphragm
              ? 0.1
              : (orgActive ? 0.54 : isIsolated ? 0.38 : 0.24) + flowPulse * 0.16;
          } else if (entryTone === "benefit") {
            SCRATCH_COLOR.setHex(entry.defaultColor).lerp(
              GOOD_GREEN,
              entry.isLungOrDiaphragm ? 0.18 : isIsolated ? 0.72 : 0.54
            );
            material.color.copy(SCRATCH_COLOR);
            material.emissive.setHex(0x10b981);
            material.emissiveIntensity = entry.isLungOrDiaphragm
              ? 0.1
              : (orgActive ? 0.68 : isIsolated ? 0.48 : 0.28) + flowPulse * 0.18;
          } else if (orgActive) {
            material.color.setHex(entry.defaultColor);
            material.emissive.setHex(entry.isLungOrDiaphragm ? 0x3b1512 : 0x7c5812);
            material.emissiveIntensity = entry.isLungOrDiaphragm ? 0.08 : 0.28 + flowPulse * 0.14;
          } else {
            material.color.setHex(entry.defaultColor);
            material.emissive.setHex(entry.baseEmissive);
            material.emissiveIntensity = entry.baseEmissiveIntensity;
          }
          material.opacity = 1.0;
          continue;
        }

        if (category === "skeleton") {
          const boneActive = isHovered || selOrg === "bones";
          if (entryTone === "risk") {
            SCRATCH_COLOR.setHex(entry.defaultColor).lerp(MODERATION_AMBER, boneActive ? 0.46 : 0.28);
            material.color.copy(SCRATCH_COLOR);
            material.emissive.setHex(0xb45309);
            material.emissiveIntensity = boneActive ? 0.36 : 0.2;
          } else if (entryTone === "benefit") {
            SCRATCH_COLOR.setHex(entry.defaultColor).lerp(
              GOOD_BONE_SAGE,
              boneActive ? 0.54 : 0.36
            );
            material.color.copy(SCRATCH_COLOR);
            material.emissive.setHex(0x15803d);
            material.emissiveIntensity = boneActive ? 0.38 : 0.22;
          } else if (boneActive) {
            material.color.setHex(0xedd293);
            material.emissive.setHex(0x8a6116);
            material.emissiveIntensity = 0.22;
          } else {
            material.color.setHex(entry.defaultColor);
            material.emissive.setHex(0x000000);
            material.emissiveIntensity = 0;
          }

          if (
            isIsolated &&
            hasImpactedVisceralOrgan &&
            /frontal|parietal|sternum|rib|costal/i.test(entry.meshName)
          ) {
            material.opacity = 0.18;
          } else if (
            lm === "combined" &&
            (hasImpactedVisceralOrgan ||
              selOrg === "brain" ||
              selOrg === "heart" ||
              selOrg === "liver" ||
              selOrg === "stomach" ||
              selOrg === "intestines") &&
            /frontal|parietal|sternum|rib|costal/i.test(entry.meshName)
          ) {
            material.opacity =
              selOrg === "brain" && /frontal|parietal/i.test(entry.meshName)
                ? 0.42
                : hasImpactedVisceralOrgan && /sternum|rib|costal/i.test(entry.meshName)
                  ? 0.48
                  : 0.86;
          } else {
            material.opacity = entry.baseOpacity;
          }
          continue;
        }

        // Muscles
        const strongMuscleFocus =
          isHovered || (selOrg === "muscles" && Boolean(focusM) && isTarget);
        const dimOtherMuscles = selOrg === "muscles" && Boolean(focusM) && !isTarget && !isHovered;

        if (entryTone === "risk") {
          SCRATCH_COLOR.setHex(entry.defaultColor).lerp(
            MODERATION_AMBER,
            strongMuscleFocus ? 0.52 : 0.36
          );
          material.color.copy(SCRATCH_COLOR);
          material.emissive.setHex(0xb45309);
          material.emissiveIntensity = strongMuscleFocus ? 0.38 : 0.22;
        } else if (entryTone === "benefit") {
          SCRATCH_COLOR.setHex(entry.defaultColor).lerp(
            GOOD_GREEN,
            strongMuscleFocus ? 0.64 : 0.46
          );
          material.color.copy(SCRATCH_COLOR);
          material.emissive.setHex(0x10b981);
          material.emissiveIntensity = strongMuscleFocus ? 0.48 : 0.28;
        } else if (strongMuscleFocus) {
          material.color.setHex(isHovered ? 0xe5a496 : 0xd46b63);
          material.emissive.setHex(0xe5b869);
          material.emissiveIntensity = 0.24;
        } else {
          material.color.setHex(entry.defaultColor);
          material.emissive.setHex(entry.baseEmissive);
          material.emissiveIntensity = entry.baseEmissiveIntensity;
        }
        material.opacity = dimOtherMuscles ? 0.34 : entry.baseOpacity;
      }

      // Gentle heartbeat & dynamic nutrient tracer tint
      if (heartMesh) {
        const beat = flowActiveRef.current ? 1 + Math.sin(t * 4.4) * 0.048 : 1;
        heartMesh.scale.setScalar(beat);
      }

      const activeOrgTone = oTones[selOrg];
      tracerMat.color.setHex(
        activeOrgTone === "risk"
          ? 0xfbbf24
          : activeOrgTone === "benefit"
            ? 0x34d399
            : 0xffd98a
      );

      if (arteryMat && veinMat && nerveMat) {
        const vPulse = flowActiveRef.current ? 0.16 + flowPulse * 0.24 : 0.14;
        arteryMat.emissiveIntensity = vPulse;
        veinMat.emissiveIntensity = vPulse;
        nerveMat.emissiveIntensity = selOrg === "brain" ? 0.35 + flowPulse * 0.25 : 0.16;
      }

      const flowOn = flowActiveRef.current && lm !== "skeleton" && Boolean(tracerCurves);
      if (tracerCurves) {
        const pathKey =
          selOrg === "brain"
            ? "brain"
            : selOrg === "heart"
              ? "heart"
              : selOrg === "bones"
                ? "bones"
                : selOrg === "liver" ||
                    selOrg === "stomach" ||
                    selOrg === "intestines" ||
                    selOrg === "kidneys"
                  ? "digestive"
                  : "muscles";
        const activeCurves = tracerCurves[pathKey];
        for (const tr of tracers) {
          tr.mesh.visible = flowOn;
          if (!flowOn) continue;
          const curve = activeCurves[tr.branchIdx % activeCurves.length];
          const progress = (t * 0.32 + tr.phase) % 1;
          tr.mesh.position.copy(curve.getPointAt(progress));
        }
      }
    };

    const drawFrame = () => {
      rafId = null;
      if (!isInViewport) return;

      const t = clock.getElapsedTime();

      if (autoSpinRef.current) {
        controls.autoRotate = true;
        controls.autoRotateSpeed = 1.4;
      } else {
        controls.autoRotate = false;
      }

      const explodeDelta = Math.abs(targetExplodeRef.current - currentExplodeRef.current);
      if (explodeDelta > 0.004) {
        currentExplodeRef.current = THREE.MathUtils.lerp(
          currentExplodeRef.current,
          targetExplodeRef.current,
          0.16
        );
      } else {
        currentExplodeRef.current = targetExplodeRef.current;
      }

      if (animateCameraRef.current) {
        controls.target.y = THREE.MathUtils.lerp(
          controls.target.y,
          cameraTargetLookYRef.current,
          0.18
        );
        const offset = camera.position.clone().sub(controls.target);
        const curRadius = offset.length();
        const targetRadius = cameraTargetDistRef.current ?? curRadius;
        const radius = THREE.MathUtils.lerp(curRadius, targetRadius, 0.16);
        const curPhi = Math.acos(THREE.MathUtils.clamp(offset.y / curRadius, -1, 1));
        const curTheta = Math.atan2(offset.x, offset.z);
        const targetTheta = cameraTargetAzimuthRef.current;

        let delta = ((targetTheta - curTheta + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        if (
          Math.abs(delta) < 0.015 &&
          Math.abs(curPhi - 1.5) < 0.015 &&
          Math.abs(curRadius - targetRadius) < 0.03
        ) {
          animateCameraRef.current = false;
        } else {
          delta *= 0.22;
          const nextTheta = curTheta + delta;
          const nextPhi = THREE.MathUtils.lerp(curPhi, 1.5, 0.2);
          camera.position.set(
            controls.target.x + radius * Math.sin(nextPhi) * Math.sin(nextTheta),
            controls.target.y + radius * Math.cos(nextPhi),
            controls.target.z + radius * Math.sin(nextPhi) * Math.cos(nextTheta)
          );
        }
      }

      const controlsMoved = controls.update();
      applyVisualState(t);
      renderer.render(scene, camera);

      if (
        autoSpinRef.current ||
        animateCameraRef.current ||
        controlsMoved ||
        flowActiveRef.current ||
        Math.abs(targetExplodeRef.current - currentExplodeRef.current) > 0.004
      ) {
        requestRender();
      }
    };

    function requestRender() {
      if (rafId === null && isInViewport) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    }

    requestRenderRef.current = requestRender;

    const handleControlsChange = () => requestRender();
    controls.addEventListener("change", handleControlsChange);

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        isInViewport = entries[0]?.isIntersecting ?? true;
        if (isInViewport) requestRender();
      },
      { threshold: 0.05 }
    );
    visibilityObserver.observe(container);

    requestRender();

    return () => {
      disposed = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (resizeTimer) window.cancelAnimationFrame(resizeTimer);
      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      controls.removeEventListener("change", handleControlsChange);
      renderer.domElement.removeEventListener("pointermove", handlePointerMove);
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      renderer.domElement.removeEventListener("pointerup", handlePointerUp);
      controls.dispose();
      dracoLoader.dispose();
      for (const d of disposables) d.dispose();
      renderer.dispose();
    };
  }, [onChangeView, studioStage]);

  const effectiveLayerMode: AnatomyLayerMode =
    layerMode === "organs" ? "vascular" : layerMode;

  if (webglError) {
    return (
      <div className="flex h-[450px] w-full flex-col items-center justify-center rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] p-6 text-center text-xs text-[var(--nv-ink-muted)]">
        3D WebGL viewport is unavailable in this browser context. Use the Muscle &amp; Organ chips on the right to inspect every region.
      </div>
    );
  }

  if (studioStage) {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-[#1E2A26] bg-[radial-gradient(ellipse_at_50%_40%,#132620_0%,#090e10_62%,#050709_100%)]">
        {/* Floating Top Layer + Isolation Focus Strip */}
        <div className="pointer-events-auto absolute top-3 right-3 left-3 z-10 flex flex-wrap items-center justify-center gap-1.5">
          {/* Body Impact Isolation Switcher */}
          <div className="inline-flex flex-wrap items-center justify-center gap-1 rounded-full border border-[#1E2A26] bg-[#0B1113]/92 p-1 text-[11px] backdrop-blur-md">
            {(
              [
                { id: "impact", label: copy.overview.isoImpact },
                { id: "benefit", label: copy.overview.isoGreen },
                { id: "risk", label: copy.overview.isoRed },
                { id: "full", label: copy.overview.isoFull },
              ] as const
            ).map((opt) => {
              const active = isolateMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setIsolateMode(opt.id)}
                  className={`rounded-full px-2.5 py-1 font-semibold transition-colors ${
                    active
                      ? opt.id === "risk"
                        ? "bg-[#F59E0B] text-[#0B0B0D]"
                        : opt.id === "benefit"
                          ? "bg-[#10B981] text-[#04140E]"
                          : opt.id === "impact"
                            ? "bg-[#34D399] text-[#04140E]"
                            : "bg-[#F3CA7A] text-[#0B0B0D]"
                      : "text-[#8B9A94] hover:text-white"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {onChangeLayerMode && isolateMode === "full" && (
            <div className="inline-flex flex-wrap items-center justify-center gap-1 rounded-full border border-[#1E2A26] bg-[#0B1113]/92 p-1 text-[11px] backdrop-blur-md">
              {LAYER_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeLayerMode(m.id)}
                  className={`rounded-full px-2.5 py-1 font-semibold transition-colors ${
                    effectiveLayerMode === m.id
                      ? "bg-[#F3CA7A] text-[#0B0B0D]"
                      : "text-[#8B9A94] hover:text-white"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div
          ref={containerRef}
          className="h-[550px] w-full cursor-grab active:cursor-grabbing"
          aria-label="Interactive 3D anatomical muscle, skeleton, organ, and vascular model"
        />

        {!modelLoaded && (
          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#0B0B0D]/60 text-xs font-medium text-[#E5B869]">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>Loading Medical-Atlas 3D Body…</span>
          </div>
        )}

        {/* Active Region HUD Callout + Good vs Harmful Color Legend */}
        <div className="pointer-events-none absolute bottom-14 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex max-w-[65%] items-center gap-2 truncate rounded-xl border border-[#1E2A26] bg-[#0B1113]/92 px-3 py-1.5 text-[11px] font-semibold text-[#F4F7F5] backdrop-blur-md sm:max-w-none sm:text-[11.5px]">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                organTones[selectedOrgan] === "risk"
                  ? "bg-[#F59E0B]"
                  : organTones[selectedOrgan] === "benefit"
                    ? "bg-[#22C55E]"
                    : flowActive
                      ? "animate-pulse bg-[#F3CA7A]"
                      : "bg-[#8B9A94]"
              }`}
            />
            <span className="truncate">
              {hoveredLabel ??
                focusedMuscleLabel ??
                (selectedOrgan === "brain"
                  ? "Brain & Nerve Pathway"
                  : selectedOrgan === "bones"
                    ? "Bones & Skeleton"
                    : selectedOrgan === "heart"
                      ? "Heart & Circulation"
                      : selectedOrgan === "stomach"
                        ? "Stomach"
                        : selectedOrgan === "intestines"
                          ? "Gut & Intestines"
                          : selectedOrgan === "liver"
                            ? "Liver & Metabolism"
                            : selectedOrgan === "kidneys"
                              ? "Kidneys & Fluid Balance"
                              : selectedOrgan === "muscles"
                                ? "Muscles"
                                : "Skin")}
            </span>
            {organTones[selectedOrgan] === "risk" && (
              <span className="shrink-0 rounded-full bg-[#F59E0B]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#F3CA7A]">
                {copy.overview.harmfulTag}
              </span>
            )}
            {organTones[selectedOrgan] === "benefit" && (
              <span className="shrink-0 rounded-full bg-[#10B981]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#6EE7B7]">
                {copy.overview.goodTag}
              </span>
            )}
          </div>

          <div className="inline-flex items-center gap-2.5 rounded-xl border border-[#1E2A26] bg-[#0B1113]/92 px-2.5 py-1.5 text-[10.5px] font-semibold text-[#F4F7F5] backdrop-blur-md sm:gap-3 sm:px-3 sm:text-[11px]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#22C55E]" />
              <span className="text-[#86EFAC]">Supports</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" />
              <span className="text-[#F3CA7A]">Moderation</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#94A3B8]" />
              <span className="text-[#CBD5E1]">Uncertain</span>
            </span>
          </div>
        </div>

        {/* Floating Bottom Camera Presets + Nutrient Flow + Spin + Reset */}
        <div className="pointer-events-auto absolute right-3 bottom-3 left-3 z-10 flex justify-center">
          <div className="inline-flex flex-wrap items-center justify-center gap-1 rounded-xl border border-[#1E2A26] bg-[#0B1113]/92 p-1 text-xs backdrop-blur-md">
            {(
              [
                { id: "front", label: "Front" },
                { id: "three_quarter", label: "3/4 3D" },
                { id: "side", label: "Side" },
                { id: "back", label: "Back" },
              ] as const
            ).map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => jumpPreset(preset.id)}
                className={`rounded-lg px-2.5 py-1 font-medium transition-colors ${
                  cameraPreset === preset.id
                    ? "border border-[#34D399]/40 bg-[#0F281F] text-[#34D399]"
                    : "text-[#8B9A94] hover:text-[#F4F7F5]"
                }`}
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setTourActive((t) => !t)}
              aria-label={tourActive ? "Stop guided organ tour" : "Start guided organ tour"}
              className={`ml-0.5 inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium transition-colors ${
                tourActive
                  ? "border border-[#34D399]/40 bg-[#0F281F] text-[#34D399]"
                  : "text-[#8B9A94] hover:text-[#F4F7F5]"
              }`}
              title="Guided tour across Good & Harmful body targets"
            >
              <Compass className="h-3 w-3" />
              <span>Tour</span>
            </button>
            <button
              type="button"
              onClick={handleExplodeToggle}
              aria-label={isExploded ? "Combine anatomy layers" : "Separate exploded anatomy layers"}
              className={`ml-0.5 inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium transition-colors ${
                isExploded
                  ? "border border-[#E5B869]/50 bg-[#241E14] text-[#E5B869]"
                  : "text-[#8B9A94] hover:text-[#F4F7F5]"
              }`}
              title="Exploded Anatomy: separate muscles, skeleton & organs"
            >
              <Layers className="h-3 w-3" />
              <span>Explode</span>
            </button>
            <button
              type="button"
              onClick={() => setFlowActive((f) => !f)}
              aria-label={flowActive ? "Pause nutrient flow" : "Show nutrient flow"}
              className={`ml-0.5 inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium transition-colors ${
                flowActive
                  ? "border border-[#F3CA7A]/40 bg-[#261E10] text-[#F3CA7A]"
                  : "text-[#8B9A94] hover:text-[#F4F7F5]"
              }`}
              title={flowActive ? "Pause nutrient delivery flow" : "Show nutrient delivery flow"}
            >
              <Activity className="h-3 w-3" />
              <span>Flow</span>
            </button>
            <button
              type="button"
              onClick={() => setAutoSpin((s) => !s)}
              aria-label={autoSpin ? "Pause rotation" : "Auto rotate"}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium transition-colors ${
                autoSpin ? "bg-[#10B981] text-[#04140E]" : "text-[#8B9A94] hover:text-[#F4F7F5]"
              }`}
              title={autoSpin ? "Pause rotation" : "Spin"}
            >
              {autoSpin ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            </button>
            <button
              type="button"
              onClick={() => jumpPreset("three_quarter")}
              aria-label="Reset 3D angle"
              title="Reset 3D view"
              className="inline-flex items-center rounded-lg px-2 py-1 text-[#8B9A94] hover:text-[#F4F7F5]"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-[#1E2A26] bg-[radial-gradient(ellipse_at_50%_40%,#132620_0%,#090e10_62%,#050709_100%)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#26262B] bg-[#151518] px-3 py-2 text-[10px]">
        <div className="flex items-center gap-1">
          {(
            [
              { id: "front", label: "Front" },
              { id: "three_quarter", label: "3/4 3D" },
              { id: "side", label: "Side" },
              { id: "back", label: "Back" },
            ] as const
          ).map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => jumpPreset(preset.id)}
              className={`rounded-md px-2 py-1 font-bold transition-colors ${
                cameraPreset === preset.id
                  ? "bg-[#E5B869] text-[#0B0B0D]"
                  : "border border-[#26262B] bg-[#111114] text-[#8E8C86] hover:text-[#F6F4EE]"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFlowActive((f) => !f)}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-bold transition-colors ${
              flowActive
                ? "border-[#E5B869]/40 bg-[#241E14] text-[#E5B869]"
                : "border-[#26262B] bg-[#111114] text-[#8E8C86]"
            }`}
          >
            <Activity className="h-3 w-3" />
            Flow
          </button>
          <button
            type="button"
            onClick={() => setAutoSpin((s) => !s)}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-bold transition-colors ${
              autoSpin
                ? "border-[#E5B869] bg-[#E5B869] text-[#0B0B0D]"
                : "border-[#26262B] bg-[#111114] text-[#8E8C86] hover:text-[#F6F4EE]"
            }`}
          >
            {autoSpin ? (
              <>
                <Pause className="h-3 w-3" />
                Spinning
              </>
            ) : (
              <>
                <Play className="h-3 w-3" />
                Spin
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => jumpPreset("three_quarter")}
            title="Reset 3D angle"
            className="inline-flex items-center gap-1 rounded-md border border-[#26262B] bg-[#111114] px-2 py-1 font-bold text-[#8E8C86] hover:text-[#F6F4EE]"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        className="h-[460px] w-full cursor-grab active:cursor-grabbing"
        aria-label="Interactive 3D human anatomy model"
      />

      {!modelLoaded && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#0B0B0D]/60 text-xs font-medium text-[#E5B869]">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Loading Medical-Atlas 3D Body…</span>
        </div>
      )}

      <div className="pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 text-[10px]">
        <span className="inline-flex items-center gap-1 rounded-full border border-[#26262B] bg-[#151518]/90 px-2.5 py-1 font-semibold text-[#F6F4EE]">
          <Box className="h-3 w-3 text-[#E5B869]" />
          {hoveredLabel ??
            (focusedMuscleLabel && selectedOrgan === "muscles"
              ? focusedMuscleLabel
              : "Drag to orbit • Scroll to zoom")}
        </span>
        <span className="hidden items-center gap-1 rounded-full border border-[#26262B] bg-[#151518]/90 px-2.5 py-1 font-medium text-[#8E8C86] sm:inline-flex">
          <RotateCw className="h-2.5 w-2.5" />
          360° 3D Atlas
        </span>
      </div>
    </div>
  );
}
