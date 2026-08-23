/**
 * CineMatch Avatar Catalog & Utilities
 * Provides rich cinematic/anime/superhero vector avatar presets and persistence.
 */

const AVATAR_STORAGE_KEY = "cinematch_user_avatar";

export const BUILT_IN_AVATARS = [
  {
    id: "web-hero",
    name: "Web Slinger",
    category: "Superhero",
    badge: "Marvel Vibe",
    accentColor: "#e50914",
    bgGradient: "linear-gradient(135deg, #e50914 0%, #1e1b4b 100%)",
    svg: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="sp-bg" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
          <stop stop-color="#b91c1c" />
          <stop offset="1" stop-color="#1e1b4b" />
        </linearGradient>
        <linearGradient id="sp-mask" x1="20" y1="20" x2="80" y2="80" gradientUnits="userSpaceOnUse">
          <stop stop-color="#ef4444" />
          <stop offset="1" stop-color="#991b1b" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="48" fill="url(#sp-bg)"/>
      <ellipse cx="50" cy="52" rx="28" ry="34" fill="url(#sp-mask)" stroke="#7f1d1d" stroke-width="2"/>
      <path d="M50 18 V86" stroke="#450a0a" stroke-width="1.5" stroke-dasharray="2 3"/>
      <path d="M22 52 H78" stroke="#450a0a" stroke-width="1.5" stroke-dasharray="2 3"/>
      <path d="M30 30 Q50 42 70 30" stroke="#450a0a" stroke-width="1.5" fill="none"/>
      <path d="M26 68 Q50 56 74 68" stroke="#450a0a" stroke-width="1.5" fill="none"/>
      <path d="M32 44 C34 40 44 43 47 48 C45 54 36 57 32 54 C30 52 30 47 32 44 Z" fill="#000000" stroke="#ffffff" stroke-width="2.5"/>
      <path d="M34 46 C36 43 42 45 44 48 C43 52 37 54 35 52 C33 50 33 48 34 46 Z" fill="#ffffff"/>
      <path d="M68 44 C66 40 56 43 53 48 C55 54 64 57 68 54 C70 52 70 47 68 44 Z" fill="#000000" stroke="#ffffff" stroke-width="2.5"/>
      <path d="M66 46 C64 43 58 45 56 48 C57 52 63 54 65 52 C67 50 67 48 66 46 Z" fill="#ffffff"/>
    </svg>`,
  },
  {
    id: "dark-vigilante",
    name: "Dark Knight",
    category: "Superhero",
    badge: "DC Vibe",
    accentColor: "#fbbf24",
    bgGradient: "linear-gradient(135deg, #090a0f 0%, #1e293b 100%)",
    svg: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="48" fill="#0b0d14"/>
      <path d="M26 22 L36 44 L28 48 Z" fill="#1e293b"/>
      <path d="M74 22 L64 44 L72 48 Z" fill="#1e293b"/>
      <path d="M28 46 C28 32 38 28 50 28 C62 28 72 32 72 46 C72 64 68 76 50 82 C32 76 28 64 28 46 Z" fill="#111827" stroke="#334155" stroke-width="2"/>
      <path d="M38 58 Q50 62 62 58 L60 72 Q50 78 40 72 Z" fill="#fbcfe8" stroke="#334155" stroke-width="1.5"/>
      <path d="M34 47 L44 50 L36 53 Z" fill="#38bdf8"/>
      <path d="M66 47 L56 50 L64 53 Z" fill="#38bdf8"/>
      <path d="M42 86 Q50 84 58 86 Q54 90 50 88 Q46 90 42 86 Z" fill="#fbbf24"/>
    </svg>`,
  },
  {
    id: "iron-hero",
    name: "Iron Avenger",
    category: "Superhero",
    badge: "Tech Armor",
    accentColor: "#f59e0b",
    bgGradient: "linear-gradient(135deg, #7f1d1d 0%, #b45309 100%)",
    svg: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="48" fill="#450a0a"/>
      <path d="M28 40 C28 24 38 20 50 20 C62 20 72 24 72 40 C72 66 66 84 50 86 C34 84 28 66 28 40 Z" fill="#991b1b" stroke="#f59e0b" stroke-width="2.5"/>
      <path d="M34 38 C34 30 42 26 50 26 C58 26 66 30 66 38 L63 68 L50 80 L37 68 Z" fill="#fbbf24" stroke="#d97706" stroke-width="1.5"/>
      <polygon points="37,48 47,50 46,54 38,53" fill="#67e8f9"/>
      <polygon points="63,48 53,50 54,54 62,53" fill="#67e8f9"/>
      <line x1="44" y1="72" x2="56" y2="72" stroke="#78350f" stroke-width="2" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: "pirate-captain",
    name: "Pirate King",
    category: "Anime",
    badge: "Anime Icon",
    accentColor: "#eab308",
    bgGradient: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
    svg: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="48" fill="#075985"/>
      <ellipse cx="50" cy="38" rx="42" ry="12" fill="#facc15" stroke="#ca8a04" stroke-width="2"/>
      <path d="M28 32 C28 22 38 18 50 18 C62 18 72 22 72 32 Z" fill="#dc2626"/>
      <path d="M30 29 C30 20 38 16 50 16 C62 16 70 20 70 29 Z" fill="#facc15"/>
      <path d="M33 42 Q50 44 67 42 L64 70 Q50 82 36 70 Z" fill="#fed7aa" stroke="#ea580c" stroke-width="1.5"/>
      <path d="M30 40 L34 50 L38 42 L42 52 L50 44 L58 52 L62 42 L66 50 L70 40 Z" fill="#18181b"/>
      <path d="M38 56 L42 62" stroke="#dc2626" stroke-width="2" stroke-linecap="round"/>
      <circle cx="41" cy="52" r="3" fill="#18181b"/>
      <circle cx="59" cy="52" r="3" fill="#18181b"/>
      <path d="M42 64 Q50 72 58 64 Z" fill="#ffffff" stroke="#18181b" stroke-width="1.5"/>
    </svg>`,
  },
  {
    id: "cyber-ninja",
    name: "Cyber Shinobi",
    category: "Anime",
    badge: "Stealth",
    accentColor: "#10b981",
    bgGradient: "linear-gradient(135deg, #064e3b 0%, #022c22 100%)",
    svg: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="48" fill="#022c22"/>
      <path d="M24 45 C24 22 36 18 50 18 C64 18 76 22 76 45 C76 74 66 84 50 86 C34 84 24 74 24 45 Z" fill="#0f172a" stroke="#10b981" stroke-width="2"/>
      <path d="M26 36 Q50 32 74 36 L75 44 Q50 40 25 44 Z" fill="#334155"/>
      <rect x="42" y="35" width="16" height="8" rx="2" fill="#94a3b8"/>
      <path d="M30 52 Q50 56 70 52 L65 78 Q50 84 35 78 Z" fill="#1e293b"/>
      <line x1="33" y1="48" x2="67" y2="48" stroke="#10b981" stroke-width="4" stroke-linecap="round"/>
      <circle cx="42" cy="48" r="3" fill="#a7f3d0"/>
      <circle cx="58" cy="48" r="3" fill="#a7f3d0"/>
    </svg>`,
  },
  {
    id: "space-hunter",
    name: "Space Hunter",
    category: "Sci-Fi",
    badge: "Bounty Hunter",
    accentColor: "#38bdf8",
    bgGradient: "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)",
    svg: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="48" fill="#0f172a"/>
      <path d="M28 36 C28 20 38 18 50 18 C62 18 72 20 72 36 C72 68 66 84 50 86 C34 84 28 68 28 36 Z" fill="#475569" stroke="#94a3b8" stroke-width="2.5"/>
      <polygon points="32,48 42,50 38,76 30,68" fill="#334155"/>
      <polygon points="68,48 58,50 62,76 70,68" fill="#334155"/>
      <path d="M35 44 H65 V52 H54 V76 H46 V52 H35 Z" fill="#020617" stroke="#38bdf8" stroke-width="1.5"/>
      <line x1="38" y1="47" x2="62" y2="47" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: "cyberpunk-agent",
    name: "Neon Operative",
    category: "Sci-Fi",
    badge: "Cyberpunk",
    accentColor: "#ec4899",
    bgGradient: "linear-gradient(135deg, #831843 0%, #312e81 100%)",
    svg: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="48" fill="#1e1b4b"/>
      <path d="M24 44 C22 24 34 16 50 16 C66 16 78 24 76 44 L80 60 L72 50 L68 62 L60 48 L40 48 L32 62 L28 50 Z" fill="#ec4899"/>
      <path d="M32 42 Q50 44 68 42 L64 74 Q50 84 36 74 Z" fill="#fce7f3"/>
      <path d="M28 46 L72 44 L70 56 L52 58 L50 54 L48 58 L30 56 Z" fill="#06b6d4" stroke="#a5f3fc" stroke-width="1.5"/>
      <path d="M38 66 L44 72" stroke="#ec4899" stroke-width="2" stroke-linecap="round"/>
      <circle cx="44" cy="72" r="1.5" fill="#ec4899"/>
    </svg>`,
  },
  {
    id: "galactic-sorcerer",
    name: "Mystic Sorcerer",
    category: "Fantasy",
    badge: "Magic Arts",
    accentColor: "#a855f7",
    bgGradient: "linear-gradient(135deg, #581c87 0%, #1e1b4b 100%)",
    svg: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="48" fill="#1e1b4b"/>
      <path d="M22 68 L26 28 L40 44 L50 36 L60 44 L74 28 L78 68 Z" fill="#b91c1c"/>
      <path d="M32 44 C32 28 40 22 50 22 C60 22 68 28 68 44 L66 84 L34 84 Z" fill="#1e3a8a"/>
      <path d="M36 40 Q50 42 64 40 L62 66 Q50 76 38 66 Z" fill="#ffedd5"/>
      <path d="M34 36 C34 26 42 22 50 22 C58 22 66 26 66 36 L64 46 L60 38 L40 38 L36 46 Z" fill="#1e293b"/>
      <ellipse cx="50" cy="80" rx="9" ry="6" fill="#ca8a04" stroke="#a855f7" stroke-width="2"/>
      <circle cx="50" cy="80" r="3" fill="#22c55e"/>
    </svg>`,
  },
  {
    id: "shadow-assassin",
    name: "Shadow Assassin",
    category: "Action",
    badge: "Stealth Hero",
    accentColor: "#f43f5e",
    bgGradient: "linear-gradient(135deg, #18181b 0%, #4c0519 100%)",
    svg: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="48" fill="#09090b"/>
      <path d="M22 50 C22 20 34 16 50 16 C66 16 78 20 78 50 C78 78 68 86 50 88 C32 86 22 78 22 50 Z" fill="#18181b" stroke="#f43f5e" stroke-width="2"/>
      <path d="M28 48 C28 26 38 22 50 22 C62 22 72 26 72 48 C72 70 64 78 50 80 C36 78 28 70 28 48 Z" fill="#09090b"/>
      <ellipse cx="40" cy="46" rx="6" ry="2.5" fill="#f43f5e" transform="rotate(-6 40 46)"/>
      <ellipse cx="60" cy="46" rx="6" ry="2.5" fill="#f43f5e" transform="rotate(6 60 46)"/>
      <circle cx="40" cy="46" r="2" fill="#fff"/>
      <circle cx="60" cy="46" r="2" fill="#fff"/>
      <path d="M34 56 Q50 62 66 56 L62 76 Q50 82 38 76 Z" fill="#27272a"/>
    </svg>`,
  },
  {
    id: "anime-alchemist",
    name: "Golden Alchemist",
    category: "Anime",
    badge: "Alchemy",
    accentColor: "#eab308",
    bgGradient: "linear-gradient(135deg, #991b1b 0%, #854d0e 100%)",
    svg: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="48" fill="#450a0a"/>
      <path d="M24 70 L34 46 L50 56 L66 46 L76 70 Z" fill="#dc2626" stroke="#991b1b" stroke-width="2"/>
      <path d="M50 14 Q46 22 50 26 Q54 22 50 14 Z" fill="#facc15"/>
      <path d="M28 40 C28 24 38 20 50 20 C62 20 72 24 72 40 L70 54 L64 42 L58 52 L50 40 L42 52 L36 42 L30 54 Z" fill="#facc15"/>
      <path d="M34 42 Q50 44 66 42 L62 70 Q50 80 38 70 Z" fill="#fed7aa"/>
      <circle cx="42" cy="50" r="3.5" fill="#ca8a04"/>
      <circle cx="58" cy="50" r="3.5" fill="#ca8a04"/>
      <line x1="38" y1="45" x2="46" y2="47" stroke="#854d0e" stroke-width="2"/>
      <line x1="62" y1="45" x2="54" y2="47" stroke="#854d0e" stroke-width="2"/>
    </svg>`,
  },
  {
    id: "cosmic-guardian",
    name: "Cosmic Star Lord",
    category: "Sci-Fi",
    badge: "Space Hero",
    accentColor: "#ef4444",
    bgGradient: "linear-gradient(135deg, #3f3f46 0%, #18181b 100%)",
    svg: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="48" fill="#18181b"/>
      <path d="M30 40 C30 26 38 20 50 20 C62 20 70 26 70 40 L68 76 L32 76 Z" fill="#3f3f46" stroke="#71717a" stroke-width="2"/>
      <path d="M34 26 C34 16 42 14 50 14 C58 14 66 16 66 26 Z" fill="#78350f"/>
      <circle cx="40" cy="46" r="8" fill="#18181b" stroke="#dc2626" stroke-width="3"/>
      <circle cx="40" cy="46" r="4" fill="#ef4444"/>
      <circle cx="60" cy="46" r="8" fill="#18181b" stroke="#dc2626" stroke-width="3"/>
      <circle cx="60" cy="46" r="4" fill="#ef4444"/>
      <rect x="36" y="62" width="8" height="14" rx="3" fill="#a1a1aa"/>
      <rect x="56" y="62" width="8" height="14" rx="3" fill="#a1a1aa"/>
      <line x1="44" y1="68" x2="56" y2="68" stroke="#ef4444" stroke-width="2"/>
    </svg>`,
  },
  {
    id: "valorous-knight",
    name: "Thunder Knight",
    category: "Fantasy",
    badge: "Warrior",
    accentColor: "#60a5fa",
    bgGradient: "linear-gradient(135deg, #1e3a8a 0%, #0f172a 100%)",
    svg: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="48" fill="#0f172a"/>
      <path d="M22 28 L34 40 L24 46 Z" fill="#93c5fd"/>
      <path d="M78 28 L66 40 L76 46 Z" fill="#93c5fd"/>
      <path d="M28 40 C28 24 38 20 50 20 C62 20 72 24 72 40 L68 76 Q50 86 32 76 Z" fill="#64748b" stroke="#cbd5e1" stroke-width="2.5"/>
      <path d="M36 44 H64 V56 H36 Z" fill="#090d16"/>
      <ellipse cx="43" cy="50" rx="4" ry="2" fill="#60a5fa"/>
      <ellipse cx="57" cy="50" rx="4" ry="2" fill="#60a5fa"/>
      <path d="M38 58 H62 L58 76 Q50 82 42 76 Z" fill="#475569"/>
      <line x1="50" y1="58" x2="50" y2="78" stroke="#94a3b8" stroke-width="2"/>
    </svg>`,
  },
];

export const DEFAULT_AVATAR = {
  type: "preset",
  id: "web-hero",
  name: "Web Slinger",
  accentColor: "#e50914",
  bgGradient: "linear-gradient(135deg, #e50914 0%, #1e1b4b 100%)",
  svg: BUILT_IN_AVATARS[0].svg,
};

/**
 * Get current user profile avatar from storage
 */
export function getUserAvatar() {
  try {
    const raw = localStorage.getItem(AVATAR_STORAGE_KEY);
    if (!raw) return DEFAULT_AVATAR;
    const parsed = JSON.parse(raw);
    if (parsed.type === "custom" && parsed.dataUrl) {
      return parsed;
    }
    if (parsed.type === "preset" && parsed.id) {
      const match = BUILT_IN_AVATARS.find((a) => a.id === parsed.id);
      if (match) {
        return {
          type: "preset",
          id: match.id,
          name: match.name,
          accentColor: match.accentColor,
          bgGradient: match.bgGradient,
          svg: match.svg,
        };
      }
    }
    return DEFAULT_AVATAR;
  } catch {
    return DEFAULT_AVATAR;
  }
}

/**
 * Save user profile avatar to storage & broadcast event
 */
export function setUserAvatar(avatarData) {
  try {
    localStorage.setItem(AVATAR_STORAGE_KEY, JSON.stringify(avatarData));
    window.dispatchEvent(
      new CustomEvent("cinematch_avatar_changed", {
        detail: avatarData,
      })
    );
  } catch (err) {
    console.error("Failed to save avatar:", err);
  }
}
