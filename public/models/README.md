# NutriVision 3D Anatomy Model Assets

This directory hosts the multi-mesh GLTF/GLB human anatomy model loaded by `Anatomy3DViewer` (`src/components/anatomy-3d-viewer.tsx`) via Three.js `GLTFLoader` + self-hosted `DRACOLoader` (`/draco/`).

## Active Bundled Model
- **File:** `/public/models/human-anatomy.glb`
- **Source:** Z-Anatomy / BodyParts3D (`hpfrei/body-anatomy-3d-viewer`, Draco-compressed GLB)
- **License:** [Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)](https://creativecommons.org/licenses/by-sa/4.0/)
- **Attribution:** Anatomical geometry derived from [Z-Anatomy](https://www.z-anatomy.com/) and DBCLS BodyParts3D.

## Swapping or Upgrading the Model
Drop any multi-mesh `.glb` (Draco or uncompressed) at `public/models/human-anatomy.glb`. `classifyAnatomyMesh(meshName)` in `src/components/anatomy/anatomy-classifier.ts` automatically maps nodes into:
- `skin_shell` (outer translucent silhouette)
- `muscles` (anterior/posterior muscles, tendons, fascia)
- `skeleton` (cranium, spine, ribs, costal cartilage, sternum, pelvis, limbs)
- `organs` (brain, lungs, diaphragm, heart, liver, gallbladder, stomach, intestines, kidneys)
- `vessels` (arteries, veins, nerves)

When a GLB provides bones and muscles without viscera/vessels/shell (as with the bundled Z-Anatomy skeletal-muscular `.glb`), NutriVision automatically augments it in exact metric alignment with the medical-atlas viscera, crimson/cyan vascular network, and Fresnel outer body shell.
