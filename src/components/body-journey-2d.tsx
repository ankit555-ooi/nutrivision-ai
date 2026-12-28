"use client";

import type { OrganId } from "@/types/nutrition";

export interface BodyJourney2DProps {
  selectedOrgan: OrganId;
  organTones: Record<OrganId, "risk" | "benefit" | "neutral">;
  journeyFocus?: "full" | "digestive" | "muscles" | "exploded" | null;
  explodeLayers?: boolean;
  onToggleExplode?: (exploded: boolean) => void;
  caption?: string | null;
  onSelectOrgan: (organ: OrganId, muscleLabel?: string | null) => void;
}

function getToneColors(
  tone: "risk" | "benefit" | "neutral",
  isSelected: boolean
): { fill: string; stroke: string; opacity: number } {
  if (tone === "benefit") {
    return {
      fill: "#10B981",
      stroke: isSelected ? "#F3CA7A" : "#34D399",
      opacity: isSelected ? 0.92 : 0.72,
    };
  }
  if (tone === "risk") {
    return {
      fill: "#F59E0B",
      stroke: isSelected ? "#FDE68A" : "#FBBF24",
      opacity: isSelected ? 0.92 : 0.72,
    };
  }
  return {
    fill: isSelected ? "#E5B869" : "#475569",
    stroke: isSelected ? "#F3CA7A" : "#94A3B8",
    opacity: isSelected ? 0.85 : 0.52,
  };
}

export function BodyJourney2D({
  selectedOrgan,
  organTones,
  journeyFocus = "full",
  explodeLayers = false,
  onToggleExplode,
  caption,
  onSelectOrgan,
}: BodyJourney2DProps) {
  const brainC = getToneColors(organTones.brain, selectedOrgan === "brain");
  const heartC = getToneColors(organTones.heart, selectedOrgan === "heart");
  const liverC = getToneColors(organTones.liver, selectedOrgan === "liver");
  const stomachC = getToneColors(organTones.stomach, selectedOrgan === "stomach");
  const gutC = getToneColors(organTones.intestines, selectedOrgan === "intestines");
  const kidneyC = getToneColors(organTones.kidneys, selectedOrgan === "kidneys");
  const boneC = getToneColors(organTones.bones, selectedOrgan === "bones");
  const muscleC = getToneColors(organTones.muscles, selectedOrgan === "muscles");
  const isExploded = Boolean(explodeLayers || journeyFocus === "exploded");

  const zoomClass = isExploded
    ? "scale-[0.98]"
    : journeyFocus === "digestive"
      ? "scale-[1.45] -translate-y-4"
      : journeyFocus === "muscles"
        ? "scale-[1.16] translate-y-2"
        : "scale-100";

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#1E2A26] bg-[radial-gradient(ellipse_at_50%_40%,#132620_0%,#090e10_65%,#050709_100%)] p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 text-[11px]">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#34D399]/35 bg-[#0F281F] px-2.5 py-0.5 font-semibold text-[#6EE7B7]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
          Lightweight 2D Body Journey (0 MB Download)
        </span>
        <div className="flex items-center gap-2">
          {onToggleExplode && (
            <button
              type="button"
              onClick={() => onToggleExplode(!explodeLayers)}
              className={`rounded-full border px-2.5 py-0.5 font-semibold transition-colors ${
                isExploded
                  ? "border-[#E5B869] bg-[#2B2212] text-[#F3CA7A]"
                  : "border-[#2B3A35] bg-[#101815] text-[#C8D1CC] hover:text-white"
              }`}
            >
              {isExploded ? "Layers Exploded" : "Explode Layers"}
            </button>
          )}
          <span className="hidden font-mono text-[10px] text-[#8B9A94] sm:inline">
            Tap any organ or muscle
          </span>
        </div>
      </div>

      <div className="relative flex h-[430px] items-center justify-center overflow-hidden sm:h-[470px]">
        <svg
          viewBox="0 0 320 420"
          role="img"
          aria-label="Interactive 2D human digestive and nutrition journey map"
          className={`h-full w-full max-w-[360px] transition-transform duration-700 ease-out ${zoomClass}`}
        >
          <defs>
            <radialGradient id="stageGlow" cx="50%" cy="46%" r="50%">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#090e10" stopOpacity="0" />
            </radialGradient>
            <filter id="softGlow" x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect x="0" y="0" width="320" height="420" fill="url(#stageGlow)" />
          <g transform="translate(30, 0)">

          {/* Body Outer Contour Silhouette */}
          <path
            d="M130 16 C112 16 102 29 103 47 C104 60 113 70 116 74 L115 84 C94 87 68 95 62 115 L45 198 C42 208 55 214 60 202 L77 132 L82 134 L76 238 L78 398 C78 408 98 408 100 398 L112 276 C116 254 123 246 130 246 C137 246 144 254 148 276 L160 398 C162 408 182 408 182 398 L184 238 L178 134 L183 132 L200 202 C205 214 218 208 215 198 L198 115 C192 95 166 87 145 84 L144 74 C147 70 156 60 157 47 C158 29 148 16 130 16 Z"
            fill="#141E22"
            stroke="#334155"
            strokeWidth="1.6"
          />

          {/* Skeleton / Spine & Clavicle / Ribs (Clickable) */}
          <g
            onClick={() => onSelectOrgan("bones")}
            className="cursor-pointer transition-opacity hover:opacity-100"
            opacity={boneC.opacity}
          >
            <line
              x1="130"
              y1="78"
              x2="130"
              y2="225"
              stroke={boneC.stroke}
              strokeWidth="4"
              strokeDasharray="4 2"
            />
            <path
              d="M90 96 Q130 104 170 96"
              fill="none"
              stroke={boneC.stroke}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            {[112, 124, 136, 148].map((y, idx) => (
              <path
                key={idx}
                d={`M93 ${y} Q130 ${y + 9} 167 ${y}`}
                fill="none"
                stroke={boneC.stroke}
                strokeWidth="2"
                opacity="0.7"
              />
            ))}
          </g>

          {/* Left/Right Shoulder, Arm & Thigh Muscle Groups (Clickable, separates left when Exploded) */}
          <g
            onClick={() => onSelectOrgan("muscles", "Quadriceps & Arms")}
            className="cursor-pointer"
            style={{
              transform: isExploded ? "translateX(-46px)" : "translateX(0px)",
              transition: "transform 500ms ease-out",
            }}
            filter={selectedOrgan === "muscles" ? "url(#softGlow)" : undefined}
          >
            {/* Shoulders & Biceps */}
            <path
              d="M84 96 C70 99 63 114 66 128 L76 128 L85 104 Z"
              fill={muscleC.fill}
              stroke={muscleC.stroke}
              strokeWidth="1.3"
              opacity={muscleC.opacity}
            />
            <path
              d="M176 96 C190 99 197 114 194 128 L184 128 L175 104 Z"
              fill={muscleC.fill}
              stroke={muscleC.stroke}
              strokeWidth="1.3"
              opacity={muscleC.opacity}
            />
            {/* Quadriceps */}
            <path
              d="M83 255 Q95 292 92 332 L108 332 Q112 288 106 255 Z"
              fill={muscleC.fill}
              stroke={muscleC.stroke}
              strokeWidth="1.4"
              opacity={muscleC.opacity}
            />
            <path
              d="M154 255 Q148 288 152 332 L168 332 Q165 292 177 255 Z"
              fill={muscleC.fill}
              stroke={muscleC.stroke}
              strokeWidth="1.4"
              opacity={muscleC.opacity}
            />
          </g>

          {/* Internal Organ & Digestive Layer (separates right when Exploded) */}
          <g
            style={{
              transform: isExploded ? "translateX(46px)" : "translateX(0px)",
              transition: "transform 500ms ease-out",
            }}
          >
          {/* Esophagus & Digestive Absorption Flow Pathway */}
          <path
            d="M130 62 L130 144 C130 156 144 156 144 170 C144 185 112 182 114 202 C116 218 145 215 142 232"
            fill="none"
            stroke="#34D399"
            strokeWidth="2.4"
            strokeDasharray="4 4"
            opacity={journeyFocus === "digestive" ? 0.95 : 0.45}
          >
            <animate
              attributeName="stroke-dashoffset"
              from="16"
              to="0"
              dur="1.4s"
              repeatCount="indefinite"
            />
          </path>

          {/* Brain (Clickable) */}
          <g
            onClick={() => onSelectOrgan("brain")}
            className="cursor-pointer"
            filter={selectedOrgan === "brain" ? "url(#softGlow)" : undefined}
          >
            <ellipse
              cx="130"
              cy="36"
              rx="18"
              ry="14"
              fill={brainC.fill}
              stroke={brainC.stroke}
              strokeWidth="1.6"
              opacity={brainC.opacity}
            />
            <text
              x="166"
              y="39"
              fill="#CBD5E1"
              fontSize="8.5"
              fontWeight="600"
            >
              Brain
            </text>
          </g>

          {/* Heart (Clickable — NEVER scary crimson red from a single meal) */}
          <g
            onClick={() => onSelectOrgan("heart")}
            className="cursor-pointer"
            filter={selectedOrgan === "heart" ? "url(#softGlow)" : undefined}
          >
            <path
              d="M133 118 C126 110 116 116 121 127 C125 135 135 141 138 143 C141 141 149 134 151 125 C154 115 141 109 133 118 Z"
              fill={heartC.fill}
              stroke={heartC.stroke}
              strokeWidth="1.6"
              opacity={heartC.opacity}
            />
            <text
              x="164"
              y="129"
              fill="#CBD5E1"
              fontSize="8.5"
              fontWeight="600"
            >
              Heart
            </text>
          </g>

          {/* Kidneys (Clickable posterior backdrop) */}
          <g
            onClick={() => onSelectOrgan("kidneys")}
            className="cursor-pointer"
            filter={selectedOrgan === "kidneys" ? "url(#softGlow)" : undefined}
          >
            <ellipse
              cx="106"
              cy="176"
              rx="7"
              ry="11"
              fill={kidneyC.fill}
              stroke={kidneyC.stroke}
              strokeWidth="1.3"
              opacity={kidneyC.opacity}
            />
            <ellipse
              cx="154"
              cy="176"
              rx="7"
              ry="11"
              fill={kidneyC.fill}
              stroke={kidneyC.stroke}
              strokeWidth="1.3"
              opacity={kidneyC.opacity}
            />
          </g>

          {/* Liver (Clickable) */}
          <g
            onClick={() => onSelectOrgan("liver")}
            className="cursor-pointer"
            filter={selectedOrgan === "liver" ? "url(#softGlow)" : undefined}
          >
            <path
              d="M95 148 Q126 142 132 155 Q118 172 95 168 Z"
              fill={liverC.fill}
              stroke={liverC.stroke}
              strokeWidth="1.5"
              opacity={liverC.opacity}
            />
            <text
              x="54"
              y="159"
              fill="#CBD5E1"
              fontSize="8.5"
              fontWeight="600"
            >
              Liver
            </text>
          </g>

          {/* Stomach (Clickable — Highlighted in Digestion Stage!) */}
          <g
            onClick={() => onSelectOrgan("stomach")}
            className="cursor-pointer"
            filter={
              selectedOrgan === "stomach" || journeyFocus === "digestive"
                ? "url(#softGlow)"
                : undefined
            }
          >
            <path
              d="M132 146 C149 144 159 156 154 170 C149 182 132 183 125 174 C121 169 124 153 132 146 Z"
              fill={stomachC.fill}
              stroke={journeyFocus === "digestive" ? "#F3CA7A" : stomachC.stroke}
              strokeWidth={journeyFocus === "digestive" ? "2.4" : "1.6"}
              opacity={journeyFocus === "digestive" ? 0.96 : stomachC.opacity}
            />
            <text
              x="164"
              y="167"
              fill="#F3CA7A"
              fontSize="8.5"
              fontWeight="700"
            >
              Stomach
            </text>
          </g>

          {/* Small & Large Intestines (Clickable — Coiled Gut) */}
          <g
            onClick={() => onSelectOrgan("intestines")}
            className="cursor-pointer"
            filter={
              selectedOrgan === "intestines" || journeyFocus === "digestive"
                ? "url(#softGlow)"
                : undefined
            }
          >
            <rect
              x="104"
              y="186"
              width="52"
              height="44"
              rx="14"
              fill={gutC.fill}
              stroke={journeyFocus === "digestive" ? "#F3CA7A" : gutC.stroke}
              strokeWidth={journeyFocus === "digestive" ? "2.2" : "1.5"}
              opacity={journeyFocus === "digestive" ? 0.92 : gutC.opacity}
            />
            <path
              d="M114 198 Q130 193 146 198 Q114 208 146 213 Q130 220 115 218"
              fill="none"
              stroke="#090e10"
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.55"
            />
            <text
              x="164"
              y="212"
              fill="#CBD5E1"
              fontSize="8.5"
              fontWeight="600"
            >
              Gut
            </text>
          </g>
          </g>
          </g>
        </svg>

        {caption && (
          <div className="pointer-events-none absolute bottom-2 left-2 right-2 rounded-xl border border-[#34D399]/35 bg-[#0B1113]/92 px-3.5 py-2.5 text-center text-xs font-medium text-[#F4F7F5] shadow-lg backdrop-blur-md">
            {caption}
          </div>
        )}
      </div>

      {/* Educational Legend */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-3 border-t border-[#1E2A26] pt-2 text-[10.5px]">
        <span className="inline-flex items-center gap-1.5 text-[#86EFAC]">
          <span className="h-2 w-2 rounded-full bg-[#10B981]" />
          Supports Function
        </span>
        <span className="inline-flex items-center gap-1.5 text-[#F3CA7A]">
          <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
          Moderation Watch (Diet Context)
        </span>
        <span className="inline-flex items-center gap-1.5 text-[#CBD5E1]">
          <span className="h-2 w-2 rounded-full bg-[#64748B]" />
          Baseline Physiology
        </span>
      </div>
    </div>
  );
}
