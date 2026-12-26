import type { OrganId } from "@/types/nutrition";

export type AnatomyMeshCategory =
  | "skin_shell"
  | "muscles"
  | "skeleton"
  | "organs"
  | "vessels";

const SKIN_RE =
  /\b(skin|dermal|epiderm\w*|silhouette|body_shell|skin_shell|body_surface|outer_body|integument)\b/i;

const NON_VESSEL_OR_ORGAN_GUARD_RE =
  /digastric|muscle|muscles|bursa|tendon|sheath|aponeurosis|fascia|canal for|groove for|sulcus|foramen|notch/i;

const VESSEL_RE =
  /\b(artery|arteries|aorta|carotid|subclavian artery|brachial artery|brachial vein|radial artery|ulnar artery|femoral artery|femoral vein|iliac artery|iliac vein|renal artery|renal vein|mesenteric|vein|veins|vena cava|jugular|basilic|cephalic|saphenous|vascular|vessel|vessels|capillary|nerve|nerves|brachial plexus|sciatic nerve|vagus)\b/i;

const ORGAN_RE =
  /\b(brain|cerebr\w*|cortex|trachea|bronch\w*|lung|lungs|thoracic diaphragm|heart|myocard\w*|pericard\w*|liver|hepat\w*|gallbladder|bile|stomach|gastric|colon|intestin\w*|bowel|duoden\w*|kidney|kidneys|spleen|pancreas|esophag\w*|bladder|viscera)\b/i;

const SKELETON_RE =
  /bone|skull|cranium|neurocranium|viscerocranium|frontal bone|parietal|occipital|temporal bone|sphenoid|ethmoid|maxilla|mandible|zygomatic|nasal bone|nasal cartilage|nasal septal|lacrimal|palatine|vomer|hyoid|ossicle|malleus|incus|stapes|tooth|teeth|incisor|canine|premolar|molar|vertebra|atlas|axis|sacrum|coccyx|spine|vertebral|rib|ribs|sternum|manubrium|xiphoid|costal|cartilage|clavicle|scapula|pelvis|pelvic|ilium|ischium|pubis|hip bone|humerus|radius|ulna|carpal|metacarpal|phalanx|phalanges|femur|patella|tibia|fibula|tarsal|metatarsal|calcaneus|talus|cuboid|navicular|cuneiform/i;

const CARTILAGE_RE = /costal|cartilage|xiphoid/i;

const CUTAWAY_HIDE_MUSCLE_RE =
  /pectoralis|intercostal|transversus thoracis|subclavius|diaphragm|rectus abdominis|pyramidalis|oblique|transversus abdominis|serratus anterior|sternalis|linea alba|rectus sheath|aponeurosis|pectoral fascia|orbicularis|frontalis|occipitalis|nasalis|zygomaticus|mentalis|platysma|buccinator|bucinator|risorius|depressor|levator|procerus|corrugator|temporoparietalis|epicranial|masseter|temporalis|auricular|tarsus|palpebrae|lateral rectus|medial rectus|superior rectus|inferior rectus|superior oblique|inferior oblique|trochlea|common tendinous ring/i;

function normalizeName(meshName: string): string {
  return meshName.replace(/[_-]+/g, " ").trim();
}

/**
 * Maps GLB mesh/node names into Nutrivision anatomical layer buckets.
 */
export function classifyAnatomyMesh(meshName: string): AnatomyMeshCategory {
  const n = normalizeName(meshName);
  if (SKIN_RE.test(n)) return "skin_shell";
  if (!NON_VESSEL_OR_ORGAN_GUARD_RE.test(n)) {
    if (VESSEL_RE.test(n)) return "vessels";
    if (ORGAN_RE.test(n)) return "organs";
  }
  if (SKELETON_RE.test(n)) return "skeleton";
  return "muscles";
}

export function isCartilageMeshName(meshName: string): boolean {
  return CARTILAGE_RE.test(normalizeName(meshName));
}

export function isCutawayHiddenMuscleName(meshName: string): boolean {
  return CUTAWAY_HIDE_MUSCLE_RE.test(normalizeName(meshName));
}

export interface MappedMeshInfo {
  organId: OrganId;
  label: string;
  muscleCatalogLabel: string | null;
}

/**
 * Translates raw anatomical node names into human-readable Nutrivision region labels
 * and binds muscles directly to ANATOMY_MUSCLE_CATALOG entries when clicked.
 */
export function mapAnatomyMeshToRegion(
  meshName: string,
  category: AnatomyMeshCategory
): MappedMeshInfo {
  const normalized = normalizeName(meshName);
  const lower = normalized.toLowerCase();

  if (category === "skin_shell") {
    return { organId: "skin", label: "Skin & Dermal Silhouette", muscleCatalogLabel: null };
  }

  if (category === "vessels") {
    if (/carotid|jugular|cerebr|nerve|vagus/i.test(lower)) {
      return {
        organId: /nerve/i.test(lower) ? "brain" : "heart",
        label: cleanNodeLabel(meshName),
        muscleCatalogLabel: null,
      };
    }
    return { organId: "heart", label: cleanNodeLabel(meshName), muscleCatalogLabel: null };
  }

  if (category === "organs") {
    if (/brain|cerebr|cortex/i.test(lower)) {
      return { organId: "brain", label: "Organ: Brain & Nervous System", muscleCatalogLabel: null };
    }
    if (/liver|hepat|gallbladder|bile/i.test(lower)) {
      return {
        organId: "liver",
        label: /gallbladder|bile/i.test(lower) ? "Organ: Gallbladder & Bile" : "Organ: Liver",
        muscleCatalogLabel: null,
      };
    }
    if (/stomach|gastric|esophag/i.test(lower)) {
      return { organId: "stomach", label: "Organ: Stomach", muscleCatalogLabel: null };
    }
    if (/colon|intestin|bowel|duoden/i.test(lower)) {
      return {
        organId: "intestines",
        label: "Organ: Intestines & Gut Microbiome",
        muscleCatalogLabel: null,
      };
    }
    if (/kidney|renal/i.test(lower)) {
      return { organId: "kidneys", label: "Organs: Kidneys", muscleCatalogLabel: null };
    }
    return {
      organId: "heart",
      label: /lung|trachea|diaphragm|bronch/i.test(lower)
        ? "Thoracic Cavity & Lungs"
        : "Organ: Heart & Cardiovascular",
      muscleCatalogLabel: null,
    };
  }

  if (category === "skeleton") {
    return {
      organId: "bones",
      label: `Bone: ${cleanNodeLabel(meshName)}`,
      muscleCatalogLabel: null,
    };
  }

  // Muscles -> match catalog items for interactive click highlighting
  if (/sternocleidomastoid|platysma|scalene/i.test(lower)) {
    return {
      organId: "muscles",
      label: "Neck & Sternocleidomastoid",
      muscleCatalogLabel: "Neck & Sternocleidomastoid",
    };
  }
  if (/deltoid/i.test(lower)) {
    return {
      organId: "muscles",
      label: "Anterior Deltoids (Shoulders)",
      muscleCatalogLabel: "Anterior Deltoids (Shoulders)",
    };
  }
  if (/pectoralis/i.test(lower)) {
    return {
      organId: "muscles",
      label: "Pectoralis Major (Chest)",
      muscleCatalogLabel: "Pectoralis Major (Chest)",
    };
  }
  if (/serratus anterior/i.test(lower)) {
    return {
      organId: "muscles",
      label: "Serratus Anterior (Ribs)",
      muscleCatalogLabel: "Serratus Anterior (Ribs)",
    };
  }
  if (/biceps brachii|brachialis|coracobrachialis/i.test(lower)) {
    return {
      organId: "muscles",
      label: "Biceps Brachii",
      muscleCatalogLabel: "Biceps Brachii",
    };
  }
  if (/triceps brachii|anconeus/i.test(lower)) {
    return {
      organId: "muscles",
      label: "Triceps Brachii",
      muscleCatalogLabel: "Triceps Brachii",
    };
  }
  if (/brachioradialis|flexor carpi|flexor digitorum|palmaris|pronator/i.test(lower)) {
    return {
      organId: "muscles",
      label: "Forearm Flexors",
      muscleCatalogLabel: "Forearm Flexors",
    };
  }
  if (/extensor carpi|extensor digitorum|extensor pollicis|supinator/i.test(lower)) {
    return {
      organId: "muscles",
      label: "Forearm Extensors",
      muscleCatalogLabel: "Forearm Extensors",
    };
  }
  if (/rectus abdominis|pyramidalis/i.test(lower)) {
    return {
      organId: "muscles",
      label: "Rectus Abdominis (Core / Abs)",
      muscleCatalogLabel: "Rectus Abdominis (Core / Abs)",
    };
  }
  if (/oblique|transversus abdominis/i.test(lower)) {
    return {
      organId: "muscles",
      label: "External Obliques",
      muscleCatalogLabel: "External Obliques",
    };
  }
  if (/trapezius/i.test(lower)) {
    return {
      organId: "muscles",
      label: "Trapezius (Upper Back)",
      muscleCatalogLabel: "Trapezius (Upper Back)",
    };
  }
  if (/latissimus/i.test(lower)) {
    return {
      organId: "muscles",
      label: "Latissimus Dorsi (Lats)",
      muscleCatalogLabel: "Latissimus Dorsi (Lats)",
    };
  }
  if (/erector spinae|iliocostalis|longissimus|spinalis|multifidus|quadratus lumborum/i.test(lower)) {
    return {
      organId: "muscles",
      label: "Erector Spinae (Lower Back)",
      muscleCatalogLabel: "Erector Spinae (Lower Back)",
    };
  }
  if (/gluteus/i.test(lower)) {
    return {
      organId: "muscles",
      label: "Gluteus Maximus (Glutes)",
      muscleCatalogLabel: "Gluteus Maximus (Glutes)",
    };
  }
  if (/rectus femoris|vastus|sartorius|quadricep/i.test(lower)) {
    return {
      organId: "muscles",
      label: "Quadriceps (Thighs)",
      muscleCatalogLabel: "Quadriceps (Thighs)",
    };
  }
  if (/biceps femoris|semitendinosus|semimembranosus|hamstring/i.test(lower)) {
    return {
      organId: "muscles",
      label: "Hamstrings",
      muscleCatalogLabel: "Hamstrings",
    };
  }
  if (/tibialis anterior|extensor hallucis|extensor digitorum longus|fibularis/i.test(lower)) {
    return {
      organId: "muscles",
      label: "Tibialis Anterior (Shins)",
      muscleCatalogLabel: "Tibialis Anterior (Shins)",
    };
  }
  if (/gastrocnemius|soleus|tibialis posterior/i.test(lower)) {
    return {
      organId: "muscles",
      label: "Gastrocnemius (Calves)",
      muscleCatalogLabel: "Gastrocnemius (Calves)",
    };
  }

  return {
    organId: "muscles",
    label: cleanNodeLabel(meshName),
    muscleCatalogLabel: null,
  };
}

function cleanNodeLabel(raw: string): string {
  return raw.replace(/\.\d+$/, "").replace(/_/g, " ").trim() || "Anatomical Region";
}

/**
 * Determines whether a given mesh should glow gold when a specific nutrient target is active.
 */
export function isMeshNutrientTarget(
  selectedOrgan: OrganId,
  focusedMuscleLabel: string | null,
  category: AnatomyMeshCategory,
  mappedOrgan: OrganId,
  muscleCatalogLabel: string | null,
  meshName: string
): boolean {
  const norm = normalizeName(meshName);
  if (selectedOrgan === "bones") {
    return category === "skeleton";
  }
  if (selectedOrgan === "skin") {
    return category === "skin_shell";
  }
  if (selectedOrgan === "muscles") {
    if (focusedMuscleLabel) {
      return category === "muscles" && muscleCatalogLabel === focusedMuscleLabel;
    }
    return category === "muscles";
  }
  if (selectedOrgan === "brain") {
    return (
      mappedOrgan === "brain" ||
      (category === "vessels" && /carotid|jugular|cerebr/i.test(norm))
    );
  }
  if (selectedOrgan === "heart") {
    return mappedOrgan === "heart" || category === "vessels";
  }
  return category === "organs" && mappedOrgan === selectedOrgan;
}
