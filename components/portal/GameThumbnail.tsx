"use client";

import React, { useState } from "react";
import Image, { type StaticImageData } from "next/image";
import { Gamepad2 } from "lucide-react";
import mathChallengeImg from "@/src/assets/images/thumb_math_challenge_1796111282969.jpg";
import brainPuzzleImg from "@/src/assets/images/thumb_brain_puzzle_1796111282766.jpg";
import wordMasterImg from "@/src/assets/images/thumb_word_master_1796111282833.jpg";
import memoryMatchImg from "@/src/assets/images/thumb_memory_match_1796111282968.jpg";
import scienceExplorerImg from "@/src/assets/images/thumb_science_explorer_1796111284455.jpg";
import type { Game } from "@/types/portal";

export const GENERATED_THUMBNAILS: Record<
  NonNullable<Game["imageKey"]>,
  StaticImageData
> = {
  "math-challenge": mathChallengeImg,
  "brain-puzzle": brainPuzzleImg,
  "word-master": wordMasterImg,
  "memory-match": memoryMatchImg,
  "science-explorer": scienceExplorerImg,
};

interface GameThumbnailProps {
  game: Game;
  priority?: boolean;
  className?: string;
}

export function GameThumbnail({
  game,
  priority = false,
  className = "",
}: GameThumbnailProps) {
  const [imgError, setImgError] = useState(false);

  if (game.imageKey && !imgError) {
    const src = GENERATED_THUMBNAILS[game.imageKey];
    return (
      <div
        className={`relative w-full h-full overflow-hidden bg-soft ${className}`}
      >
        <Image
          src={src}
          alt={`${game.title} game illustration`}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          priority={priority}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
        />
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden ${className}`}>
      <VectorGameCover game={game} />
    </div>
  );
}

function VectorGameCover({ game }: { game: Game }) {
  const theme = game.illustrationTheme;

  switch (theme) {
    case "color-sort":
      return (
        <svg
          viewBox="0 0 400 225"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          aria-label={`${game.title} cover art`}
        >
          <defs>
            <linearGradient id="cs-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E0F2FE" />
              <stop offset="100%" stopColor="#BAE6FD" />
            </linearGradient>
          </defs>
          <rect width="400" height="225" fill="url(#cs-bg)" />
          <circle cx="52" cy="45" r="24" fill="#FFD54F" opacity="0.45" />
          <circle cx="355" cy="185" r="36" fill="#55C8F5" opacity="0.35" />
          {/* 4 sorting tubes */}
          {[80, 150, 220, 290].map((x, idx) => (
            <g key={x} transform={`translate(${x}, 42)`}>
              <rect
                x="0"
                y="0"
                width="38"
                height="142"
                rx="19"
                fill="#FFFFFF"
                fillOpacity="0.88"
                stroke="#3563E9"
                strokeWidth="3"
              />
              <circle
                cx="19"
                cy="118"
                r="13"
                fill={["#3563E9", "#FFD54F", "#48C78E", "#55C8F5"][idx % 4]}
              />
              <circle
                cx="19"
                cy="90"
                r="13"
                fill={["#48C78E", "#3563E9", "#FFD54F", "#3563E9"][idx % 4]}
              />
              <circle
                cx="19"
                cy="62"
                r="13"
                fill={["#FFD54F", "#48C78E", "#55C8F5", "#48C78E"][idx % 4]}
              />
              <circle cx="14" cy="58" r="3.5" fill="#FFFFFF" opacity="0.65" />
              <circle cx="14" cy="86" r="3.5" fill="#FFFFFF" opacity="0.65" />
              <circle cx="14" cy="114" r="3.5" fill="#FFFFFF" opacity="0.65" />
            </g>
          ))}
          <circle
            cx="239"
            cy="24"
            r="12"
            fill="#FFD54F"
            stroke="#172554"
            strokeWidth="2"
          />
        </svg>
      );

    case "fraction-factory":
      return (
        <svg
          viewBox="0 0 400 225"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          aria-label={`${game.title} cover art`}
        >
          <rect width="400" height="225" fill="#FFF8E1" />
          <rect
            x="0"
            y="170"
            width="400"
            height="55"
            fill="#FFD54F"
            opacity="0.35"
          />
          {/* Fraction Pie 1 */}
          <g transform="translate(125, 108)">
            <circle r="54" fill="#FFFFFF" stroke="#172554" strokeWidth="3" />
            <path
              d="M0,0 L0,-54 A54,54 0 0,1 54,0 Z"
              fill="#3563E9"
              stroke="#172554"
              strokeWidth="2.5"
            />
            <path
              d="M0,0 L54,0 A54,54 0 0,1 0,54 Z"
              fill="#55C8F5"
              stroke="#172554"
              strokeWidth="2.5"
            />
            <path
              d="M0,0 L0,54 A54,54 0 0,1 -54,0 Z"
              fill="#48C78E"
              stroke="#172554"
              strokeWidth="2.5"
            />
            <path
              d="M0,0 L-54,0 A54,54 0 0,1 0,-54 Z"
              fill="#FFD54F"
              stroke="#172554"
              strokeWidth="2.5"
            />
          </g>
          {/* Floating Slice & Fraction Tiles */}
          <g transform="translate(275, 112)">
            <path
              d="M0,0 L-10,-52 A52,52 0 0,1 46,-24 Z"
              fill="#3563E9"
              stroke="#172554"
              strokeWidth="3"
            />
            <rect
              x="-42"
              y="12"
              width="84"
              height="44"
              rx="10"
              fill="#FFFFFF"
              stroke="#3563E9"
              strokeWidth="2.5"
            />
            <text
              x="0"
              y="40"
              textAnchor="middle"
              fill="#172554"
              fontSize="22"
              fontWeight="700"
            >
              3 / 4
            </text>
          </g>
        </svg>
      );

    case "logic-maze":
      return (
        <svg
          viewBox="0 0 400 225"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          aria-label={`${game.title} cover art`}
        >
          <rect width="400" height="225" fill="#172554" />
          {/* Grid */}
          {[0, 1, 2, 3, 4].map((row) =>
            [0, 1, 2, 3, 4, 5, 6].map((col) => (
              <rect
                key={`${row}-${col}`}
                x={58 + col * 42}
                y={28 + row * 34}
                width="36"
                height="28"
                rx="6"
                fill={
                  (row === 2 && col >= 1 && col <= 4) ||
                  (col === 4 && row >= 1 && row <= 2)
                    ? "#3563E9"
                    : "#233876"
                }
              />
            )),
          )}
          {/* Rover */}
          <rect
            x="104"
            y="96"
            width="28"
            height="28"
            rx="8"
            fill="#55C8F5"
            stroke="#FFFFFF"
            strokeWidth="2.5"
          />
          <circle cx="114" cy="108" r="3" fill="#172554" />
          <circle cx="123" cy="108" r="3" fill="#172554" />
          {/* Target Star Flag */}
          <circle cx="244" cy="76" r="13" fill="#FFD54F" />
          <path
            d="M244 67 L247 73 L253 74 L248 78 L249 84 L244 81 L239 84 L240 78 L235 74 L241 73 Z"
            fill="#172554"
          />
          {/* Arrow Blocks */}
          <rect x="64" y="176" width="38" height="24" rx="6" fill="#48C78E" />
          <rect x="110" y="176" width="38" height="24" rx="6" fill="#FFD54F" />
          <rect x="156" y="176" width="38" height="24" rx="6" fill="#55C8F5" />
        </svg>
      );

    case "planet-orbit":
      return (
        <svg
          viewBox="0 0 400 225"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          aria-label={`${game.title} cover art`}
        >
          <rect width="400" height="225" fill="#0F1D47" />
          <circle cx="52" cy="38" r="2" fill="#FFFFFF" />
          <circle cx="340" cy="45" r="2.5" fill="#FFD54F" />
          <circle cx="310" cy="180" r="2" fill="#FFFFFF" />
          <circle cx="70" cy="175" r="2.5" fill="#55C8F5" />
          {/* Orbits */}
          <ellipse
            cx="200"
            cy="112"
            rx="74"
            ry="42"
            fill="none"
            stroke="#55C8F5"
            strokeWidth="1.5"
            strokeDasharray="5 5"
            opacity="0.6"
          />
          <ellipse
            cx="200"
            cy="112"
            rx="135"
            ry="74"
            fill="none"
            stroke="#3563E9"
            strokeWidth="2"
            opacity="0.8"
          />
          {/* Sun */}
          <circle cx="200" cy="112" r="28" fill="#FFD54F" />
          <circle cx="200" cy="112" r="36" fill="#FFD54F" opacity="0.22" />
          {/* Planets */}
          <circle cx="128" cy="104" r="12" fill="#55C8F5" />
          <circle cx="298" cy="64" r="18" fill="#48C78E" />
          <ellipse
            cx="298"
            cy="64"
            rx="28"
            ry="8"
            fill="none"
            stroke="#FFD54F"
            strokeWidth="3"
            transform="rotate(-18 298 64)"
          />
          <circle
            cx="96"
            cy="164"
            r="14"
            fill="#3563E9"
            stroke="#55C8F5"
            strokeWidth="2"
          />
        </svg>
      );

    case "spelling-safari":
      return (
        <svg
          viewBox="0 0 400 225"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          aria-label={`${game.title} cover art`}
        >
          <rect width="400" height="225" fill="#DCFCE7" />
          <path
            d="M0,155 Q120,125 240,152 T400,145 L400,225 L0,225 Z"
            fill="#48C78E"
          />
          <circle cx="330" cy="50" r="26" fill="#FFD54F" />
          {/* Letter signposts */}
          {["Z", "E", "B", "R", "A"].map((char, idx) => (
            <g
              key={char}
              transform={`translate(${54 + idx * 60}, ${idx % 2 === 0 ? 74 : 84})`}
            >
              <rect x="18" y="42" width="8" height="44" fill="#92400E" />
              <rect
                x="0"
                y="0"
                width="44"
                height="48"
                rx="10"
                fill={idx === 2 ? "#FFD54F" : "#FFFFFF"}
                stroke="#172554"
                strokeWidth="2.5"
              />
              <text
                x="22"
                y="32"
                textAnchor="middle"
                fill="#172554"
                fontSize="24"
                fontWeight="800"
              >
                {char}
              </text>
            </g>
          ))}
        </svg>
      );

    case "sky-helicopter":
      return (
        <svg
          viewBox="0 0 400 225"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          aria-label={`${game.title} cover art`}
        >
          <defs>
            <linearGradient id="hc-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#BAE6FD" />
              <stop offset="100%" stopColor="#E0F2FE" />
            </linearGradient>
          </defs>
          <rect width="400" height="225" fill="url(#hc-bg)" />
          <circle cx="345" cy="46" r="24" fill="#FFD54F" opacity="0.85" />

          {/* Clouds */}
          <g fill="#FFFFFF" opacity="0.9">
            <ellipse cx="70" cy="62" rx="34" ry="12" />
            <ellipse cx="92" cy="54" rx="22" ry="12" />
            <ellipse cx="300" cy="100" rx="30" ry="10" />
            <ellipse cx="318" cy="93" rx="18" ry="10" />
          </g>

          {/* Obstacles */}
          <g fill="#3563E9" stroke="#172554" strokeWidth="3">
            <rect x="252" y="-6" width="46" height="70" rx="8" />
            <rect x="252" y="152" width="46" height="80" rx="8" />
            <rect x="342" y="-6" width="46" height="42" rx="8" />
            <rect x="342" y="174" width="46" height="58" rx="8" />
          </g>

          {/* Helicopter (facing right) */}
          <g
            transform="translate(110, 86)"
            stroke="#172554"
            strokeWidth="2.5"
            strokeLinejoin="round"
          >
            {/* Speed lines */}
            <g
              stroke="#55C8F5"
              strokeWidth="3"
              strokeLinecap="round"
              opacity="0.8"
            >
              <line x1="-30" y1="22" x2="-8" y2="22" />
              <line x1="-24" y1="34" x2="-4" y2="34" />
            </g>
            {/* Main rotor */}
            <ellipse
              cx="70"
              cy="-3"
              rx="56"
              ry="5"
              fill="#55C8F5"
              opacity="0.3"
              stroke="none"
            />
            <rect x="20" y="-6" width="100" height="6" rx="3" fill="#172554" />
            <rect x="66" y="0" width="8" height="8" fill="#172554" />
            {/* Tail */}
            <rect x="8" y="22" width="46" height="8" rx="4" fill="#FFD54F" />
            <path d="M12 26 L4 6 L14 8 L24 24 Z" fill="#3563E9" />
            {/* Body */}
            <ellipse cx="70" cy="26" rx="34" ry="22" fill="#FFD54F" />
            <ellipse cx="82" cy="22" rx="14" ry="11" fill="#E0F2FE" />
            {/* Skids */}
            <line x1="60" y1="46" x2="58" y2="58" strokeLinecap="round" />
            <line x1="84" y1="46" x2="86" y2="58" strokeLinecap="round" />
            <line
              x1="46"
              y1="58"
              x2="102"
              y2="58"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </g>

          {/* Level badge */}
          <rect x="16" y="14" width="96" height="26" rx="13" fill="#172554" />
          <text
            x="64"
            y="32"
            textAnchor="middle"
            fill="#FFD54F"
            fontSize="13"
            fontWeight="800"
          >
            LEVEL 1
          </text>
        </svg>
      );

    case "number-connect":
      return (
        <svg
          viewBox="0 0 400 225"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          aria-label={`${game.title} cover art`}
        >
          <rect width="400" height="225" fill="#1E1145" />
          {/* Connection path */}
          <polyline
            points="120,140 165,70 235,70 280,140"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.7"
          />
          {[
            { x: 120, y: 140, num: "2", bg: "#FF4D8D" },
            { x: 165, y: 70, num: "2", bg: "#FF4D8D" },
            { x: 235, y: 70, num: "4", bg: "#9B5CFF" },
            { x: 280, y: 140, num: "8", bg: "#FF9F1C" },
          ].map((bubble) => (
            <g key={bubble.x} transform={`translate(${bubble.x}, ${bubble.y})`}>
              <circle r="28" fill={bubble.bg} stroke="#FFFFFF" strokeWidth="3" />
              <text
                y="9"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="26"
                fontWeight="800"
              >
                {bubble.num}
              </text>
            </g>
          ))}
          {/* Merge result */}
          <circle cx="200" cy="170" r="28" fill="#17C964" />
          <text
            x="200"
            y="179"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="26"
            fontWeight="800"
          >
            16
          </text>
        </svg>
      );

    case "block-blaster":
      return (
        <svg
          viewBox="0 0 400 225"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          aria-label={`${game.title} cover art`}
        >
          <rect width="400" height="225" fill="#2B1D3A" />
          {/* Board with placed blocks */}
          <g transform="translate(116, 28)">
            <rect x="-8" y="-8" width="184" height="184" rx="14" fill="#1C1228" />
            {[
              "....",
              "P..Y",
              "PP.Y",
              "CCGG",
            ].map((row, r) =>
              [...row].map((cell, c) => (
                <rect
                  key={`${r}-${c}`}
                  x={c * 43}
                  y={r * 43}
                  width="39"
                  height="39"
                  rx="7"
                  fill={
                    { P: "#8B4FE0", Y: "#FFBE1F", C: "#12D6E0", G: "#7ED636", ".": "#3A2A4D" }[cell]
                  }
                />
              )),
            )}
            {/* Falling piece */}
            <g fill="#F4528F" stroke="#FFFFFF" strokeWidth="2.5">
              <rect x="43" y="14" width="39" height="39" rx="7" />
              <rect x="86" y="14" width="39" height="39" rx="7" />
              <rect x="86" y="57" width="39" height="39" rx="7" />
            </g>
          </g>
        </svg>
      );

    case "bangladesh-highway":
      return (
        <svg
          viewBox="0 0 400 225"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          aria-label={`${game.title} cover art`}
        >
          <rect width="400" height="225" fill="#38BDF8" />
          <circle cx="320" cy="42" r="22" fill="#FFD54F" />
          {/* Fields and road */}
          <rect y="88" width="400" height="137" fill="#2F9E5B" />
          <polygon points="176,88 224,88 360,225 40,225" fill="#374151" />
          <g stroke="#FFFFFF" strokeLinecap="round">
            <line x1="192" y1="96" x2="184" y2="112" strokeWidth="2" />
            <line x1="174" y1="132" x2="158" y2="162" strokeWidth="4" />
            <line x1="141" y1="190" x2="124" y2="220" strokeWidth="6" />
            <line x1="208" y1="96" x2="216" y2="112" strokeWidth="2" />
            <line x1="226" y1="132" x2="242" y2="162" strokeWidth="4" />
            <line x1="259" y1="190" x2="276" y2="220" strokeWidth="6" />
          </g>
          {/* Traffic ahead */}
          <rect x="160" y="104" width="24" height="16" rx="4" fill="#FFBE1F" />
          {/* Player car (rear view) */}
          <g transform="translate(200, 178)">
            <rect x="-42" y="8" width="18" height="24" rx="5" fill="#111827" />
            <rect x="24" y="8" width="18" height="24" rx="5" fill="#111827" />
            <path d="M-28,-8 L-18,-30 L18,-30 L28,-8 Z" fill="#B91C1C" />
            <path d="M-20,-9 L-13,-25 L13,-25 L20,-9 Z" fill="#BAE6FD" />
            <rect x="-40" y="-10" width="80" height="32" rx="9" fill="#EF4444" />
            <rect x="-33" y="-1" width="16" height="8" rx="3" fill="#FFD54F" />
            <rect x="17" y="-1" width="16" height="8" rx="3" fill="#FFD54F" />
          </g>
        </svg>
      );

    case "bike-racing":
      return (
        <svg
          viewBox="0 0 400 225"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          aria-label={`${game.title} cover art`}
        >
          <rect width="400" height="225" fill="#7DD3FC" />
          {/* Mountains */}
          <polygon points="0,92 60,34 128,92" fill="#64748B" />
          <polygon points="268,92 338,28 400,86 400,92" fill="#64748B" />
          {/* Grass and road */}
          <rect y="88" width="400" height="137" fill="#4ADE80" />
          <polygon points="178,88 222,88 372,225 28,225" fill="#374151" />
          <g stroke="#FFFFFF" strokeLinecap="round">
            <line x1="189" y1="100" x2="178" y2="116" strokeWidth="2" />
            <line x1="160" y1="142" x2="136" y2="176" strokeWidth="4" />
            <line x1="211" y1="100" x2="222" y2="116" strokeWidth="2" />
            <line x1="240" y1="142" x2="264" y2="176" strokeWidth="4" />
          </g>
          {/* Traffic ahead */}
          <rect x="170" y="100" width="18" height="13" rx="3" fill="#FFBE1F" />
          {/* Player bike (rear view) */}
          <g transform="translate(200, 150)">
            <rect x="-9" y="30" width="18" height="40" rx="9" fill="#111827" />
            <rect x="-17" y="18" width="34" height="22" rx="7" fill="#EF4444" />
            <rect x="-31" y="6" width="62" height="6" rx="3" fill="#111827" />
            <rect x="-17" y="-24" width="34" height="44" rx="12" fill="#2563EB" />
            <circle cy="-36" r="16" fill="#FFD54F" />
            <rect x="-7" y="24" width="14" height="6" rx="3" fill="#FCA5A5" />
          </g>
        </svg>
      );

    case "word-game":
      return (
        <svg
          viewBox="0 0 400 225"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          aria-label={`${game.title} cover art`}
        >
          <rect width="400" height="225" fill="#3B1F7A" />
          <circle cx="52" cy="40" r="60" fill="#4C1D95" />
          <circle cx="356" cy="196" r="78" fill="#4C1D95" />
          {/* Empty answer slots */}
          <g fill="none" stroke="#C4B5FD" strokeWidth="3" strokeDasharray="7 6">
            <rect x="98" y="46" width="60" height="62" rx="12" />
            <rect x="170" y="46" width="60" height="62" rx="12" />
            <rect x="242" y="46" width="60" height="62" rx="12" />
          </g>
          {/* Jumbled letter tiles */}
          <g fontSize="34" fontWeight="700" textAnchor="middle" fill="#1E1B4B">
            <g transform="translate(128, 160) rotate(-9)">
              <rect x="-30" y="-31" width="60" height="62" rx="12" fill="#FBBF24" />
              <text y="12">ক</text>
            </g>
            <g transform="translate(200, 152) rotate(6)">
              <rect x="-30" y="-31" width="60" height="62" rx="12" fill="#FBBF24" />
              <text y="12">A</text>
            </g>
            <g transform="translate(272, 163) rotate(-4)">
              <rect x="-30" y="-31" width="60" height="62" rx="12" fill="#FBBF24" />
              <text y="12">ম</text>
            </g>
          </g>
        </svg>
      );

    case "junior-chess":
      return (
        <svg
          viewBox="0 0 400 225"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          aria-label={`${game.title} cover art`}
        >
          <rect width="400" height="225" fill="#EEF3FC" />
          {/* Chessboard */}
          <g transform="translate(88, 28)">
            {[0, 1, 2, 3].map((r) =>
              [0, 1, 2, 3, 4, 5].map((c) => (
                <rect
                  key={`${r}-${c}`}
                  x={c * 37}
                  y={r * 42}
                  width="37"
                  height="42"
                  fill={(r + c) % 2 === 0 ? "#FFFFFF" : "#3563E9"}
                  stroke="#CBD5E1"
                  strokeWidth="1"
                />
              )),
            )}
            {/* Crown King & Rook Silhouettes */}
            <circle
              cx="92"
              cy="105"
              r="14"
              fill="#FFD54F"
              stroke="#172554"
              strokeWidth="2.5"
            />
            <path
              d="M79 116 L105 116 L100 98 L92 106 L84 98 Z"
              fill="#FFD54F"
              stroke="#172554"
              strokeWidth="2"
            />
            <rect
              x="155"
              y="48"
              width="24"
              height="32"
              rx="4"
              fill="#48C78E"
              stroke="#172554"
              strokeWidth="2.5"
            />
          </g>
        </svg>
      );

    case "pattern-studio":
      return (
        <svg
          viewBox="0 0 400 225"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          aria-label={`${game.title} cover art`}
        >
          <rect width="400" height="225" fill="#F5F8FF" />
          <g transform="translate(65, 30)">
            {[0, 1, 2].map((r) =>
              [0, 1, 2, 3, 4].map((c) => {
                const colors = [
                  "#3563E9",
                  "#55C8F5",
                  "#FFD54F",
                  "#48C78E",
                  "#3563E9",
                ];
                return (
                  <g
                    key={`${r}-${c}`}
                    transform={`translate(${c * 56}, ${r * 56})`}
                  >
                    <rect
                      width="48"
                      height="48"
                      rx="10"
                      fill={colors[(r + c) % colors.length]}
                    />
                    <circle
                      cx="24"
                      cy="24"
                      r="11"
                      fill="#FFFFFF"
                      fillOpacity="0.45"
                    />
                  </g>
                );
              }),
            )}
          </g>
        </svg>
      );

    case "eco-guardians":
      return (
        <svg
          viewBox="0 0 400 225"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          aria-label={`${game.title} cover art`}
        >
          <rect width="400" height="225" fill="#E0F7FA" />
          <path
            d="M0,155 Q110,115 220,150 T400,138 L400,225 L0,225 Z"
            fill="#48C78E"
          />
          <path
            d="M0,188 Q160,166 260,194 T400,182 L400,225 L0,225 Z"
            fill="#55C8F5"
          />
          <circle cx="318" cy="54" r="24" fill="#FFD54F" />
          {/* Trees */}
          <rect x="90" y="102" width="12" height="44" rx="4" fill="#78350F" />
          <circle cx="96" cy="92" r="28" fill="#16A34A" />
          <rect x="164" y="114" width="10" height="36" rx="4" fill="#78350F" />
          <circle cx="169" cy="105" r="22" fill="#22C55E" />
          {/* Windmill */}
          <rect
            x="260"
            y="78"
            width="8"
            height="72"
            fill="#FFFFFF"
            stroke="#172554"
            strokeWidth="2"
          />
          <circle cx="264" cy="78" r="6" fill="#3563E9" />
          <path
            d="M264 78 L264 40 M264 78 L296 96 M264 78 L232 96"
            stroke="#3563E9"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </svg>
      );

    case "number-ninja":
      return (
        <svg
          viewBox="0 0 400 225"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          aria-label={`${game.title} cover art`}
        >
          <rect width="400" height="225" fill="#EFF6FF" />
          <rect x="55" y="34" width="290" height="44" rx="12" fill="#172554" />
          <text
            x="200"
            y="63"
            textAnchor="middle"
            fill="#FFD54F"
            fontSize="20"
            fontWeight="700"
          >
            MULTIPLES OF 6
          </text>
          {[
            { x: 95, y: 144, num: "12", bg: "#3563E9", text: "#FFFFFF" },
            { x: 200, y: 132, num: "18", bg: "#48C78E", text: "#FFFFFF" },
            { x: 305, y: 146, num: "24", bg: "#FFD54F", text: "#172554" },
          ].map((lantern) => (
            <g
              key={lantern.num}
              transform={`translate(${lantern.x}, ${lantern.y})`}
            >
              <circle
                r="34"
                fill={lantern.bg}
                stroke="#172554"
                strokeWidth="2.5"
              />
              <text
                x="0"
                y="8"
                textAnchor="middle"
                fill={lantern.text}
                fontSize="22"
                fontWeight="800"
              >
                {lantern.num}
              </text>
            </g>
          ))}
        </svg>
      );

    case "story-forge":
      return (
        <svg
          viewBox="0 0 400 225"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          aria-label={`${game.title} cover art`}
        >
          <rect width="400" height="225" fill="#FEF9C3" />
          <path
            d="M70 50 Q200 32 200 62 L200 182 Q135 164 70 176 Z"
            fill="#FFFFFF"
            stroke="#172554"
            strokeWidth="3"
          />
          <path
            d="M330 50 Q200 32 200 62 L200 182 Q265 164 330 176 Z"
            fill="#FFFFFF"
            stroke="#172554"
            strokeWidth="3"
          />
          <circle cx="135" cy="108" r="24" fill="#55C8F5" />
          <path
            d="M123 108 L135 90 L147 108 L135 126 Z"
            fill="#FFD54F"
            stroke="#172554"
            strokeWidth="2"
          />
          <rect x="224" y="86" width="80" height="10" rx="5" fill="#3563E9" />
          <rect x="224" y="108" width="64" height="10" rx="5" fill="#48C78E" />
          <rect x="224" y="130" width="72" height="10" rx="5" fill="#CBD5E1" />
        </svg>
      );

    case "pixel-painter":
      return (
        <svg
          viewBox="0 0 400 225"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          aria-label={`${game.title} cover art`}
        >
          <rect width="400" height="225" fill="#E0F2FE" />
          <rect
            x="115"
            y="24"
            width="170"
            height="170"
            rx="14"
            fill="#FFFFFF"
            stroke="#3563E9"
            strokeWidth="3"
          />
          {[0, 1, 2, 3, 4].map((r) =>
            [0, 1, 2, 3, 4].map((c) => {
              const isHeart =
                (r === 1 && (c === 1 || c === 3)) ||
                (r === 2 && c >= 0 && c <= 4) ||
                (r === 3 && c >= 1 && c <= 3) ||
                (r === 4 && c === 2);
              return (
                <rect
                  key={`${r}-${c}`}
                  x={130 + c * 28}
                  y={39 + r * 28}
                  width="24"
                  height="24"
                  rx="4"
                  fill={isHeart ? (c === 2 ? "#FFD54F" : "#3563E9") : "#EEF3FC"}
                />
              );
            }),
          )}
        </svg>
      );

    case "mind-vault":
      return (
        <svg
          viewBox="0 0 400 225"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          aria-label={`${game.title} cover art`}
        >
          <rect width="400" height="225" fill="#1E3A8A" />
          <rect
            x="95"
            y="34"
            width="210"
            height="156"
            rx="18"
            fill="#3563E9"
            stroke="#55C8F5"
            strokeWidth="3"
          />
          {[0, 1, 2].map((idx) => (
            <g key={idx} transform={`translate(${122 + idx * 58}, 74)`}>
              <rect width="42" height="72" rx="10" fill="#FFFFFF" />
              <text
                x="21"
                y="45"
                textAnchor="middle"
                fill="#172554"
                fontSize="28"
                fontWeight="800"
              >
                {["7", "3", "9"][idx]}
              </text>
            </g>
          ))}
          <circle cx="200" cy="48" r="8" fill="#FFD54F" />
        </svg>
      );

    case "sky-quest":
      return (
        <svg
          viewBox="0 0 400 225"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          aria-label={`${game.title} cover art`}
        >
          <rect width="400" height="225" fill="#DBEAFE" />
          <path
            d="M105 112 L210 74 L305 130"
            stroke="#172554"
            strokeWidth="4"
            strokeDasharray="7 5"
            fill="none"
          />
          <ellipse
            cx="105"
            cy="122"
            rx="46"
            ry="22"
            fill="#48C78E"
            stroke="#172554"
            strokeWidth="2.5"
          />
          <ellipse
            cx="210"
            cy="82"
            rx="42"
            ry="20"
            fill="#FFD54F"
            stroke="#172554"
            strokeWidth="2.5"
          />
          <ellipse
            cx="305"
            cy="138"
            rx="48"
            ry="22"
            fill="#55C8F5"
            stroke="#172554"
            strokeWidth="2.5"
          />
          <rect x="198" y="46" width="24" height="24" rx="6" fill="#3563E9" />
        </svg>
      );

    default:
      return (
        <div className="w-full h-full bg-gradient-to-br from-[#3563E9] via-[#55C8F5] to-[#48C78E] flex flex-col items-center justify-center text-ink p-4">
          <Gamepad2 className="w-10 h-10 mb-2 opacity-90" />
          <span className="font-heading font-semibold text-sm text-center">
            {game.title}
          </span>
        </div>
      );
  }
}
