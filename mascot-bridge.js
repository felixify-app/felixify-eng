// mascot-bridge.js
import {
  loadMascotState,
  saveMascotState,
  spinMascotGacha,
  exchangeDustToTicket
} from './mascot-gacha.js'; // đổi thành './mascot-gacha_2.js' nếu bạn giữ tên đó

const CONTAINER_ID = 'fx-mascot-widget';
const WARDROBE_KEY = 'felixify_wardrobe_v9';
const CLAIMED_KEY = 'felixify_claimed_lessons_v1';

const PETS = [
  { id: 'sheep', name: 'Cừu Felix', icon: '🐑' },
  { id: 'frog', name: 'Ếch xanh', icon: '🐸' },
  { id: 'cat', name: 'Mèo mun', icon: '🐱' },
  { id: 'dog', name: 'Chó Shiba', icon: '🐶' },
  { id: 'deer', name: 'Hươu sao', icon: '🦌' },
  { id: 'rabbit', name: 'Thỏ ngọc', icon: '🐰' },
  { id: 'fox', name: 'Cáo lửa', icon: '🦊' },
  { id: 'skunk', name: 'Chồn hôi', icon: '🦨' },
  { id: 'horse', name: 'Ngựa con', icon: '🐴' }
];

const MASCOT_SECRETS = [
  { id: 'ms-phoenix', name: 'Phượng Hoàng Băng Tinh', icon: '❄️', desc: 'Băng tinh huyền ảo' },
  { id: 'ms-qilin', name: 'Kỳ Lân Nguyệt Quang', icon: '🌙', desc: 'Sừng ánh kim ngân hà' },
  { id: 'ms-fox', name: 'Hồ Ly Tinh Tú', icon: '✨', desc: 'Chín đuôi linh lung' }
];

const PALETTES = [
  '#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16',
  '#22c55e', '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9',
  '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef',
  '#ec4899', '#f43f5e', '#64748b', '#78350f', '#fbbf24'
];

function buildSecretPool50(group, prefix, styles, tones, icons) {
  const list = [];
  for (let i = 0; i < 50; i++) {
    const st = styles[i % styles.length];
    const tn = tones[Math.floor(i / styles.length) % tones.length];
    const tier = i < 10 ? 'base' : i < 20 ? 'mid' : 'super';
    list.push({
      id: `${prefix}-${i + 1}`,
      group,
      code: `${prefix.toUpperCase()}-${String(i + 1).padStart(2, '0')}`,
      name: `${st} ${tn}`,
      icon: icons[i % icons.length],
      color: PALETTES[i % PALETTES.length],
      styleId: i % 4,
      tier
    });
  }
  return list;
}

const WARDROBE_CATS = {
  hat: buildSecretPool50(
    'hat',
    'hat',
    ['Mũ len', 'Beret', 'Bucket', 'Cử nhân', 'Vương miện', 'Phù thủy', 'Tai thỏ', 'Băng đô', 'Phớt', 'Cao bồi'],
    ['Nhật Hạ', 'Mây Trôi', 'Hoàng Gia', 'Sao Đêm', 'Lửa Hồng'],
    ['🧢', '👒', '🎩', '🎓', '👑', '🧙', '🐰', '🎀', '⭐', '🪖']
  ),
  outfit: buildSecretPool50(
    'outfit',
    'outfit',
    ['Hoodie', 'Sơ mi', 'Áo len', 'Khoác gió', 'Thủy thủ', 'Áo choàng', 'Vest', 'Kimono', 'Yếm', 'Tanktop'],
    ['Thu Đông', 'Học Giả', 'Mật Ong', 'Bóng Đêm', 'Rực Rỡ'],
    ['👕', '🧥', '👔', '🥋', '🦺', '👘', '👗', '🧤', '🧵', '🎽']
  ),
  glass: buildSecretPool50(
    'glass',
    'glass',
    ['Kính tròn', 'Kính râm', 'Kính tim', 'Phi công', 'Pixel', 'Học giả', 'Kính sao', 'Mắt mèo', 'Kính màu', 'Kính cổ'],
    ['Trà Sữa', 'Neon', 'Cổ Điển', 'Băng Giá', 'Tinh Anh'],
    ['🤓', '🕶️', '😍', '🥽', '👾', '🧐', '✨', '🔮', '🪩', '👓']
  ),
  scarf: buildSecretPool50(
    'scarf',
    'scarf',
    ['Khăn len', 'Khăn lụa', 'Khăn sọc', 'Cổ cao', 'Khăn dạ', 'Khăn hoa', 'Khăn mây', 'Nơ cổ', 'Cà vạt', 'Vòng cổ'],
    ['Đông Ấm', 'Ngọc Trai', 'Phấn Hồng', 'Rừng Xanh', 'Kim Sa'],
    ['🧣', '🎀', '🧶', '🌸', '☁️', '🎗️', '💠', '📿', '🪻', '🎐']
  )
};

const FOODS = [
  { id: 'f-grass', name: 'Cỏ non', icon: '🌿', exp: 1 },
  { id: 'f-carrot', name: 'Cà rốt', icon: '🥕', exp: 1 },
  { id: 'f-apple', name: 'Táo đỏ', icon: '🍎', exp: 1 },
  { id: 'f-berry', name: 'Dâu tây', icon: '🍓', exp: 1 },
  { id: 'f-banana', name: 'Chuối chín', icon: '🍌', exp: 1 },
  { id: 'f-cookie', name: 'Bánh quy', icon: '🍪', exp: 1 },
  { id: 'f-cake', name: 'Bánh kem', icon: '🎂', exp: 2 },
  { id: 'f-boba', name: 'Trà sữa', icon: '🧋', exp: 2 },
  { id: 'f-honey', name: 'Mật ong', icon: '🍯', exp: 2 },
  { id: 'f-ramen', name: 'Ramen', icon: '🍜', exp: 3 },
  { id: 'f-sushi', name: 'Sushi', icon: '🍣', exp: 3 },
  { id: 'f-cupcake', name: 'Cupcake', icon: '🧁', exp: 2 }
];

const EVO_STAGES = [
  { minLv: 1, title: 'Bé con', scale: 0.8, ring: '#fdba74' },
  { minLv: 2, title: 'Đang lớn', scale: 0.96, ring: '#4ade80' },
  { minLv: 4, title: 'Tinh anh', scale: 1.12, ring: '#818cf8' },
  { minLv: 6, title: 'Huyền thoại', scale: 1.26, ring: '#f59e0b' }
];

function getEvoStage(lv) {
  let cur = EVO_STAGES[0];
  for (const s of EVO_STAGES) if (lv >= s.minLv) cur = s;
  return cur;
}

function expNeededForLevel(lv) {
  return 2 + (lv - 1);
}

function loadWardrobe() {
  const defaults = {
    starterChosen: false,
    pet: 'sheep',
    unlockedPets: [],
    unlockedMascotSecrets: [],
    equipped: { hat: '', outfit: '', glass: '', scarf: '' },
    ownedAcc: { hat: ['hat-1'], outfit: ['outfit-1'], glass: ['glass-1'], scarf: ['scarf-1'] },
    foodCounts: { 'f-grass': 3, 'f-apple': 2 },
    roaming: true,
    hidden: false,
    level: 1,
    exp: 0,
    totalLessons: 0,
    pityPull: 0
  };
  try {
    const raw = JSON.parse(localStorage.getItem(WARDROBE_KEY) || 'null');
    if (!raw) return defaults;
    return {
      ...defaults,
      ...raw,
      starterChosen: Boolean(raw.starterChosen && Array.isArray(raw.unlockedPets) && raw.unlockedPets.length > 0),
      unlockedPets: Array.isArray(raw.unlockedPets) ? raw.unlockedPets : [],
      unlockedMascotSecrets: Array.isArray(raw.unlockedMascotSecrets) ? raw.unlockedMascotSecrets : [],
      equipped: { ...defaults.equipped, ...(raw.equipped || {}) },
      ownedAcc: {
        hat: Array.from(new Set([...defaults.ownedAcc.hat, ...(raw.ownedAcc?.hat || [])])),
        outfit: Array.from(new Set([...defaults.ownedAcc.outfit, ...(raw.ownedAcc?.outfit || [])])),
        glass: Array.from(new Set([...defaults.ownedAcc.glass, ...(raw.ownedAcc?.glass || [])])),
        scarf: Array.from(new Set([...defaults.ownedAcc.scarf, ...(raw.ownedAcc?.scarf || [])]))
      },
      foodCounts: { ...defaults.foodCounts, ...(raw.foodCounts || {}) },
      pityPull: Number(raw.pityPull) || 0
    };
  } catch {
    return defaults;
  }
}

function saveWardrobe(w) {
  localStorage.setItem(WARDROBE_KEY, JSON.stringify(w));
}

function findAcc(group, id) {
  return (WARDROBE_CATS[group] || []).find((x) => x.id === id) || null;
}

function renderPetBody(petId) {
  if (petId === 'ms-phoenix') {
    return `
      <defs>
        <radialGradient id="fxPhx" cx="50%" cy="42%" r="58%">
          <stop offset="0%" stop-color="#ffffff"/><stop offset="48%" stop-color="#7dd3fc"/><stop offset="100%" stop-color="#0284c7"/>
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="184" rx="46" ry="8" fill="#0369a1" opacity="0.18"/>
      <path d="M100 22 C130 62, 178 72, 168 118 C144 114, 128 148, 100 182 C72 148, 56 114, 32 118 C22 72, 70 62, 100 22 Z" fill="url(#fxPhx)" stroke="#e0f2fe" stroke-width="2.5"/>
      <path d="M100 44 C118 76, 148 84, 142 112 C126 112, 114 136, 100 158 C86 136, 74 112, 58 112 C52 84, 82 76, 100 44 Z" fill="#f0f9ff" opacity="0.72"/>
      <g class="fx-eye-open"><circle cx="82" cy="108" r="6.5" fill="#0c4a6e"/><circle cx="118" cy="108" r="6.5" fill="#0c4a6e"/><circle cx="80" cy="105.5" r="2.3" fill="#fff"/><circle cx="116" cy="105.5" r="2.3" fill="#fff"/></g>
      <g class="fx-eye-blink"><path d="M75 108 Q82 113 89 108" fill="none" stroke="#0c4a6e" stroke-width="2.6" stroke-linecap="round"/><path d="M111 108 Q118 113 125 108" fill="none" stroke="#0c4a6e" stroke-width="2.6" stroke-linecap="round"/></g>
      <polygon points="100,116 92,129 108,129" fill="#f59e0b"/>
    `;
  }
  if (petId === 'ms-qilin') {
    return `
      <defs>
        <radialGradient id="fxQln" cx="42%" cy="32%" r="65%">
          <stop offset="0%" stop-color="#ffffff"/><stop offset="55%" stop-color="#fef08a"/><stop offset="100%" stop-color="#ca8a04"/>
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="184" rx="46" ry="8" fill="#854d0e" opacity="0.16"/>
      <path d="M100 18 L112 68 L88 68 Z" fill="#facc15" stroke="#fffbeb" stroke-width="2"/>
      <rect x="68" y="152" width="18" height="28" rx="9" fill="#ca8a04"/><rect x="114" y="152" width="18" height="28" rx="9" fill="#ca8a04"/>
      <ellipse cx="100" cy="120" rx="51" ry="44" fill="url(#fxQln)" stroke="#a16207" stroke-width="2.2"/>
      <ellipse cx="100" cy="140" rx="29" ry="19" fill="#fefce8"/>
      <g class="fx-eye-open"><circle cx="80" cy="108" r="7" fill="#1e293b"/><circle cx="120" cy="108" r="7" fill="#1e293b"/><circle cx="78" cy="105.5" r="2.3" fill="#fff"/><circle cx="118" cy="105.5" r="2.3" fill="#fff"/></g>
      <g class="fx-eye-blink"><path d="M73 108 Q80 113 87 108" fill="none" stroke="#1e293b" stroke-width="2.6" stroke-linecap="round"/><path d="M113 108 Q120 113 127 108" fill="none" stroke="#1e293b" stroke-width="2.6" stroke-linecap="round"/></g>
      <path d="M90 124 Q100 132 110 124" fill="none" stroke="#78350f" stroke-width="2.8" stroke-linecap="round"/>
    `;
  }
  if (petId === 'ms-fox') {
    return `
      <defs>
        <radialGradient id="fxMsFox" cx="40%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#ffffff"/><stop offset="52%" stop-color="#f5d0fe"/><stop offset="100%" stop-color="#7e22ce"/>
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="184" rx="46" ry="8" fill="#581c87" opacity="0.18"/>
      <g fill="#e879f9" opacity="0.86">
        <ellipse cx="52" cy="152" rx="24" ry="11" transform="rotate(-26 52 152)"/>
        <ellipse cx="148" cy="152" rx="24" ry="11" transform="rotate(26 148 152)"/>
        <ellipse cx="64" cy="170" rx="21" ry="9" transform="rotate(-12 64 170)"/>
        <ellipse cx="136" cy="170" rx="21" ry="9" transform="rotate(12 136 170)"/>
      </g>
      <path d="M56 96 L46 44 L90 74 Z" fill="#c026d3" stroke="#fae8ff" stroke-width="2"/>
      <path d="M144 96 L154 44 L110 74 Z" fill="#c026d3" stroke="#fae8ff" stroke-width="2"/>
      <ellipse cx="100" cy="118" rx="52" ry="44" fill="url(#fxMsFox)" stroke="#7e22ce" stroke-width="2.2"/>
      <g class="fx-eye-open"><circle cx="80" cy="108" r="6.8" fill="#4c1d95"/><circle cx="120" cy="108" r="6.8" fill="#4c1d95"/><circle cx="78" cy="105.5" r="2.3" fill="#fff"/><circle cx="118" cy="105.5" r="2.3" fill="#fff"/></g>
      <g class="fx-eye-blink"><path d="M73 108 Q80 113 87 108" fill="none" stroke="#4c1d95" stroke-width="2.6" stroke-linecap="round"/><path d="M113 108 Q120 113 127 108" fill="none" stroke="#4c1d95" stroke-width="2.6" stroke-linecap="round"/></g>
      <circle cx="100" cy="123" r="5" fill="#4c1d95"/>
    `;
  }
  if (petId === 'frog') {
    return `
      <defs><radialGradient id="frogBody" cx="38%" cy="26%" r="72%"><stop offset="0%" stop-color="#86efac"/><stop offset="65%" stop-color="#22c55e"/><stop offset="100%" stop-color="#15803d"/></radialGradient></defs>
      <ellipse cx="100" cy="184" rx="46" ry="8" fill="#064e3b" opacity="0.16"/>
      <path d="M56 160 Q46 178 72 179 Q88 179 89 162 Z" fill="#16a34a"/><path d="M144 160 Q154 178 128 179 Q112 179 111 162 Z" fill="#16a34a"/>
      <ellipse cx="100" cy="128" rx="54" ry="42" fill="url(#frogBody)" stroke="#14532d" stroke-width="2.2"/>
      <ellipse cx="100" cy="144" rx="32" ry="22" fill="#dcfce7" opacity="0.92"/>
      <circle cx="74" cy="88" r="15" fill="#4ade80" stroke="#14532d" stroke-width="2"/><circle cx="126" cy="88" r="15" fill="#4ade80" stroke="#14532d" stroke-width="2"/>
      <g class="fx-eye-open"><circle cx="74" cy="88" r="9.5" fill="#fff"/><circle cx="126" cy="88" r="9.5" fill="#fff"/><circle cx="75" cy="88" r="5.6" fill="#0f172a"/><circle cx="127" cy="88" r="5.6" fill="#0f172a"/><circle cx="72.5" cy="85" r="2.3" fill="#fff"/><circle cx="124.5" cy="85" r="2.3" fill="#fff"/></g>
      <g class="fx-eye-blink"><path d="M65 88 Q74 94 83 88" fill="none" stroke="#14532d" stroke-width="2.8" stroke-linecap="round"/><path d="M117 88 Q126 94 135 88" fill="none" stroke="#14532d" stroke-width="2.8" stroke-linecap="round"/></g>
      <ellipse cx="64" cy="118" rx="8.5" ry="5" fill="#fb7185" opacity="0.5"/><ellipse cx="136" cy="118" rx="8.5" ry="5" fill="#fb7185" opacity="0.5"/>
      <path d="M84 125 Q100 136 116 125" fill="none" stroke="#14532d" stroke-width="2.8" stroke-linecap="round"/>
    `;
  }
  if (petId === 'cat') {
    return `
      <defs><linearGradient id="catCoat" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#475569"/><stop offset="100%" stop-color="#1e293b"/></linearGradient></defs>
      <ellipse cx="100" cy="184" rx="45" ry="8" fill="#0f172a" opacity="0.16"/>
      <path d="M138 152 Q174 138 166 106" fill="none" stroke="#334155" stroke-width="11" stroke-linecap="round"/>
      <rect x="68" y="152" width="18" height="28" rx="9" fill="#334155"/><rect x="114" y="152" width="18" height="28" rx="9" fill="#334155"/>
      <path d="M56 96 L46 46 L90 74 Z" fill="#334155" stroke="#0f172a" stroke-width="2"/><path d="M144 96 L154 46 L110 74 Z" fill="#334155" stroke="#0f172a" stroke-width="2"/>
      <path d="M61 88 L54 57 L81 75 Z" fill="#fda4af"/><path d="M139 88 L146 57 L119 75 Z" fill="#fda4af"/>
      <ellipse cx="100" cy="118" rx="53" ry="45" fill="url(#catCoat)" stroke="#0f172a" stroke-width="2.2"/><ellipse cx="100" cy="140" rx="28" ry="19" fill="#f1f5f9"/>
      <g class="fx-eye-open"><circle cx="79" cy="109" r="8.5" fill="#fef08a"/><circle cx="121" cy="109" r="8.5" fill="#fef08a"/><circle cx="80" cy="109" r="5" fill="#0f172a"/><circle cx="122" cy="109" r="5" fill="#0f172a"/><circle cx="77.5" cy="106" r="2.2" fill="#fff"/><circle cx="119.5" cy="106" r="2.2" fill="#fff"/></g>
      <g class="fx-eye-blink"><path d="M71 109 Q79 114 87 109" fill="none" stroke="#f8fafc" stroke-width="2.6" stroke-linecap="round"/><path d="M113 109 Q121 114 129 109" fill="none" stroke="#f8fafc" stroke-width="2.6" stroke-linecap="round"/></g>
      <polygon points="96,119 104,119 100,124" fill="#fb7185"/>
    `;
  }
  if (petId === 'dog') {
    return `
      <defs><radialGradient id="shibaGrad" cx="35%" cy="25%" r="75%"><stop offset="0%" stop-color="#fbbf24"/><stop offset="65%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#b45309"/></radialGradient></defs>
      <ellipse cx="100" cy="184" rx="45" ry="8" fill="#7c2d12" opacity="0.16"/>
      <path d="M138 148 Q170 124 158 104" fill="none" stroke="#d97706" stroke-width="12" stroke-linecap="round"/>
      <rect x="68" y="152" width="19" height="28" rx="9" fill="#d97706"/><rect x="113" y="152" width="19" height="28" rx="9" fill="#d97706"/>
      <ellipse cx="52" cy="96" rx="15" ry="25" transform="rotate(24 52 96)" fill="#b45309"/><ellipse cx="148" cy="96" rx="15" ry="25" transform="rotate(-24 148 96)" fill="#b45309"/>
      <ellipse cx="100" cy="118" rx="54" ry="45" fill="url(#shibaGrad)" stroke="#78350f" stroke-width="2.2"/><ellipse cx="100" cy="129" rx="33" ry="24" fill="#fffbeb"/>
      <g class="fx-eye-open"><circle cx="79" cy="106" r="7" fill="#0f172a"/><circle cx="121" cy="106" r="7" fill="#0f172a"/><circle cx="77" cy="103.5" r="2.4" fill="#fff"/><circle cx="119" cy="103.5" r="2.4" fill="#fff"/></g>
      <g class="fx-eye-blink"><path d="M72 106 Q79 111 86 106" fill="none" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/><path d="M114 106 Q121 111 128 106" fill="none" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/></g>
      <ellipse cx="100" cy="120" rx="7" ry="5" fill="#1e293b"/>
    `;
  }
  if (petId === 'deer') {
    return `
      <defs><radialGradient id="deerGrad" cx="38%" cy="25%" r="75%"><stop offset="0%" stop-color="#fbbf24"/><stop offset="65%" stop-color="#d97706"/><stop offset="100%" stop-color="#92400e"/></radialGradient></defs>
      <ellipse cx="100" cy="184" rx="45" ry="8" fill="#7c2d12" opacity="0.16"/>
      <path d="M78 70 Q64 42 54 32 M68 52 L50 48" fill="none" stroke="#78350f" stroke-width="5.2" stroke-linecap="round"/><path d="M122 70 Q136 42 146 32 M132 52 L150 48" fill="none" stroke="#78350f" stroke-width="5.2" stroke-linecap="round"/>
      <rect x="69" y="152" width="17" height="28" rx="8.5" fill="#92400e"/><rect x="114" y="152" width="17" height="28" rx="8.5" fill="#92400e"/>
      <ellipse cx="52" cy="96" rx="18" ry="10" transform="rotate(-24 52 96)" fill="#d97706"/><ellipse cx="148" cy="96" rx="18" ry="10" transform="rotate(24 148 96)" fill="#d97706"/>
      <ellipse cx="100" cy="118" rx="50" ry="44" fill="url(#deerGrad)" stroke="#78350f" stroke-width="2.2"/><ellipse cx="100" cy="140" rx="29" ry="19" fill="#fef3c7"/>
      <g class="fx-eye-open"><circle cx="81" cy="108" r="7.2" fill="#0f172a"/><circle cx="119" cy="108" r="7.2" fill="#0f172a"/><circle cx="79" cy="105" r="2.5" fill="#fff"/><circle cx="117" cy="105" r="2.5" fill="#fff"/></g>
      <g class="fx-eye-blink"><path d="M74 108 Q81 113 88 108" fill="none" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/><path d="M112 108 Q119 113 126 108" fill="none" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/></g>
      <ellipse cx="100" cy="122" rx="6.5" ry="4.5" fill="#451a03"/>
    `;
  }
  if (petId === 'rabbit') {
    return `
      <defs><radialGradient id="bunnyGrad" cx="40%" cy="25%" r="75%"><stop offset="0%" stop-color="#fff"/><stop offset="72%" stop-color="#fdf2f8"/><stop offset="100%" stop-color="#fbcfe8"/></radialGradient></defs>
      <ellipse cx="100" cy="184" rx="44" ry="8" fill="#831843" opacity="0.14"/><circle cx="148" cy="156" r="12" fill="#fff1f2" stroke="#f9a8d4" stroke-width="1.8"/>
      <rect x="69" y="154" width="17" height="26" rx="8.5" fill="#fce7f3"/><rect x="114" y="154" width="17" height="26" rx="8.5" fill="#fce7f3"/>
      <ellipse cx="76" cy="54" rx="13" ry="36" transform="rotate(-12 76 54)" fill="url(#bunnyGrad)" stroke="#f472b6" stroke-width="2"/><ellipse cx="124" cy="54" rx="13" ry="36" transform="rotate(12 124 54)" fill="url(#bunnyGrad)" stroke="#f472b6" stroke-width="2"/>
      <ellipse cx="100" cy="122" rx="50" ry="42" fill="url(#bunnyGrad)" stroke="#f472b6" stroke-width="2.2"/>
      <g class="fx-eye-open"><circle cx="81" cy="112" r="6.8" fill="#0f172a"/><circle cx="119" cy="112" r="6.8" fill="#0f172a"/><circle cx="79" cy="109.5" r="2.4" fill="#fff"/><circle cx="117" cy="109.5" r="2.4" fill="#fff"/></g>
      <g class="fx-eye-blink"><path d="M74 112 Q81 117 88 112" fill="none" stroke="#831843" stroke-width="2.6" stroke-linecap="round"/><path d="M112 112 Q119 117 126 112" fill="none" stroke="#831843" stroke-width="2.6" stroke-linecap="round"/></g>
      <ellipse cx="100" cy="122" rx="5" ry="3.8" fill="#f43f5e"/>
    `;
  }
  if (petId === 'fox') {
    return `
      <defs><radialGradient id="foxGrad" cx="36%" cy="25%" r="75%"><stop offset="0%" stop-color="#fdba74"/><stop offset="60%" stop-color="#f97316"/><stop offset="100%" stop-color="#c2410c"/></radialGradient></defs>
      <ellipse cx="100" cy="184" rx="45" ry="8" fill="#7c2d12" opacity="0.16"/>
      <path d="M132 154 Q176 144 168 106 Q152 122 134 136 Z" fill="#ea580c"/><path d="M168 106 Q175 122 162 132 Q156 119 168 106 Z" fill="#fff7ed"/>
      <rect x="68" y="152" width="18" height="28" rx="9" fill="#1e293b"/><rect x="114" y="152" width="18" height="28" rx="9" fill="#1e293b"/>
      <path d="M56 96 L46 44 L90 74 Z" fill="#ea580c" stroke="#9a3412" stroke-width="2"/><path d="M144 96 L154 44 L110 74 Z" fill="#ea580c" stroke="#9a3412" stroke-width="2"/>
      <ellipse cx="100" cy="118" rx="53" ry="44" fill="url(#foxGrad)" stroke="#9a3412" stroke-width="2.2"/><path d="M58 124 Q100 164 142 124 Q124 156 100 158 Q76 156 58 124 Z" fill="#fff7ed"/>
      <g class="fx-eye-open"><circle cx="80" cy="108" r="6.8" fill="#0f172a"/><circle cx="120" cy="108" r="6.8" fill="#0f172a"/><circle cx="78" cy="105.5" r="2.3" fill="#fff"/><circle cx="118" cy="105.5" r="2.3" fill="#fff"/></g>
      <g class="fx-eye-blink"><path d="M73 108 Q80 113 87 108" fill="none" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/><path d="M113 108 Q120 113 127 108" fill="none" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/></g>
      <circle cx="100" cy="124" r="6" fill="#1e293b"/>
    `;
  }
  if (petId === 'skunk') {
    return `
      <defs><linearGradient id="skunkBody" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#334155"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs>
      <ellipse cx="100" cy="184" rx="46" ry="8" fill="#0f172a" opacity="0.18"/>
      <path d="M132 150 Q180 120 164 62 Q144 88 128 134 Z" fill="#1e293b" stroke="#0f172a" stroke-width="2"/><path d="M164 62 Q173 84 162 112 L149 104 Q157 82 164 62 Z" fill="#f8fafc"/>
      <rect x="68" y="152" width="18" height="28" rx="9" fill="#0f172a"/><rect x="114" y="152" width="18" height="28" rx="9" fill="#0f172a"/>
      <circle cx="63" cy="82" r="14" fill="#1e293b"/><circle cx="137" cy="82" r="14" fill="#1e293b"/>
      <ellipse cx="100" cy="120" rx="52" ry="44" fill="url(#skunkBody)" stroke="#0f172a" stroke-width="2.2"/><path d="M91 77 L109 77 L105 114 L95 114 Z" fill="#f8fafc"/>
      <g class="fx-eye-open"><circle cx="80" cy="109" r="6.8" fill="#fff"/><circle cx="120" cy="109" r="6.8" fill="#fff"/><circle cx="81" cy="109" r="4" fill="#0f172a"/><circle cx="121" cy="109" r="4" fill="#0f172a"/></g>
      <g class="fx-eye-blink"><path d="M73 109 Q80 114 87 109" fill="none" stroke="#f8fafc" stroke-width="2.6" stroke-linecap="round"/><path d="M113 109 Q120 114 127 109" fill="none" stroke="#f8fafc" stroke-width="2.6" stroke-linecap="round"/></g>
      <ellipse cx="100" cy="122" rx="6" ry="4.2" fill="#f472b6"/>
    `;
  }
  if (petId === 'horse') {
    return `
      <defs><radialGradient id="ponyGrad" cx="38%" cy="25%" r="75%"><stop offset="0%" stop-color="#d6b48a"/><stop offset="65%" stop-color="#a16207"/><stop offset="100%" stop-color="#713f12"/></radialGradient></defs>
      <ellipse cx="100" cy="184" rx="46" ry="8" fill="#451a03" opacity="0.16"/><path d="M140 152 Q176 146 168 176 Q154 170 142 162 Z" fill="#451a03"/>
      <rect x="68" y="152" width="18" height="28" rx="8" fill="#78350f"/><rect x="114" y="152" width="18" height="28" rx="8" fill="#78350f"/>
      <path d="M84 74 Q100 42 128 60 Q140 74 134 96 Z" fill="#451a03"/><ellipse cx="66" cy="76" rx="10" ry="20" transform="rotate(-22 66 76)" fill="#92400e"/><ellipse cx="122" cy="76" rx="10" ry="20" transform="rotate(22 122 76)" fill="#92400e"/>
      <ellipse cx="100" cy="120" rx="50" ry="44" fill="url(#ponyGrad)" stroke="#451a03" stroke-width="2.2"/><ellipse cx="100" cy="136" rx="28" ry="20" fill="#fef3c7"/>
      <g class="fx-eye-open"><circle cx="80" cy="107" r="6.8" fill="#0f172a"/><circle cx="120" cy="107" r="6.8" fill="#0f172a"/><circle cx="78" cy="104.5" r="2.3" fill="#fff"/><circle cx="118" cy="104.5" r="2.3" fill="#fff"/></g>
      <g class="fx-eye-blink"><path d="M73 107 Q80 112 87 107" fill="none" stroke="#451a03" stroke-width="2.8" stroke-linecap="round"/><path d="M113 107 Q120 112 127 107" fill="none" stroke="#451a03" stroke-width="2.8" stroke-linecap="round"/></g>
    `;
  }
  return `
    <ellipse cx="100" cy="183" rx="48" ry="8" fill="#431407" opacity="0.16"/><rect x="67" y="152" width="20" height="28" rx="10" fill="#1e293b"/><rect x="113" y="152" width="20" height="28" rx="10" fill="#1e293b"/>
    <g fill="#fff7ed" stroke="#fdba74" stroke-width="1.5"><circle cx="100" cy="118" r="52"/><circle cx="58" cy="114" r="28"/><circle cx="142" cy="114" r="28"/><circle cx="72" cy="76" r="27"/><circle cx="128" cy="76" r="27"/><circle cx="100" cy="68" r="30"/></g>
    <ellipse cx="46" cy="108" rx="16" ry="9" transform="rotate(-18 46 108)" fill="#334155"/><ellipse cx="154" cy="108" rx="16" ry="9" transform="rotate(18 154 108)" fill="#334155"/><ellipse cx="100" cy="114" rx="35" ry="30" fill="#1e293b"/>
    <g class="fx-eye-open"><circle cx="85" cy="108" r="6.5" fill="#fff"/><circle cx="115" cy="108" r="6.5" fill="#fff"/><circle cx="86" cy="108" r="3.8" fill="#0f172a"/><circle cx="116" cy="108" r="3.8" fill="#0f172a"/></g>
    <g class="fx-eye-blink"><path d="M78 108 Q85 113 92 108" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M108 108 Q115 113 122 108" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></g>
  `;
}

function renderAccLayers(eq = {}, evo, petId = 'sheep') {
  let s = '';
  if (evo?.minLv >= 4) {
    s += `<circle cx="100" cy="114" r="75" fill="none" stroke="${evo.ring}" stroke-width="3" stroke-dasharray="8 6" opacity="0.65"/>`;
  }
  const outfit = findAcc('outfit', eq.outfit);
  if (outfit) {
    s += `<path d="M58 148 Q100 176 142 148 L148 178 L52 178 Z" fill="${outfit.color}" opacity="0.92"/>`;
  }
  const scarf = findAcc('scarf', eq.scarf);
  if (scarf) {
    s += `<rect x="64" y="139" width="72" height="14" rx="7" fill="${scarf.color}"/>`;
    if (scarf.styleId % 2 === 0) {
      s += `<path d="M118 149 L128 172 L138 169 L129 149 Z" fill="${scarf.color}"/>`;
    }
  }
  const glass = findAcc('glass', eq.glass);
  if (glass) {
    const gy = petId === 'frog' ? 88 : 108;
    const gxL = petId === 'frog' ? 74 : petId === 'sheep' ? 85 : 80;
    const gxR = petId === 'frog' ? 126 : petId === 'sheep' ? 115 : 120;
    s += `<g stroke="${glass.color}" stroke-width="3.2" fill="rgba(255,255,255,0.28)">
      <circle cx="${gxL}" cy="${gy}" r="11.5"/><circle cx="${gxR}" cy="${gy}" r="11.5"/>
      <line x1="${gxL + 11.5}" y1="${gy}" x2="${gxR - 11.5}" y2="${gy}"/>
    </g>`;
  }
  const hat = findAcc('hat', eq.hat);
  if (hat) {
    const hy = petId === 'rabbit' ? 76 : petId === 'frog' ? 68 : 66;
    s += `<g transform="translate(0,${hy - 66})">
      <ellipse cx="100" cy="64" rx="42" ry="8.5" fill="${hat.color}" stroke="#ffffff" stroke-width="1.8"/>
      <path d="M68 62 Q100 26 132 62 Z" fill="${hat.color}" stroke="#ffffff" stroke-width="1.8"/>
      <circle cx="100" cy="34" r="5.5" fill="#fef08a"/>
    </g>`;
  }
  return s;
}

function renderMascotSvg(petId, equipped, evo) {
  return `<svg viewBox="0 0 200 200" width="100%" height="100%" aria-hidden="true">${renderPetBody(petId)}${renderAccLayers(equipped, evo, petId)}</svg>`;
}

function injectStyles() {
  if (document.getElementById('fx-mascot-styles')) return;
  const style = document.createElement('style');
  style.id = 'fx-mascot-styles';
  style.textContent = `
    body.fx-locked #${CONTAINER_ID}, body.fx-locked #fx-walker { display: none !important; }
    .fx-eye-blink { opacity: 0; animation: fxBlink 4.2s infinite; }
    .fx-eye-open { animation: fxEyeOpen 4.2s infinite; }
    @keyframes fxBlink { 0%,94%,100% { opacity:0; } 96%,98% { opacity:1; } }
    @keyframes fxEyeOpen { 0%,94%,100% { opacity:1; } 96%,98% { opacity:0; } }
    #fx-walker { position: fixed; left: 24px; top: 120px; z-index: 997; cursor: pointer; user-select: none; filter: drop-shadow(0 10px 14px rgba(67,20,7,0.2)); transition: width 0.3s ease, height 0.3s ease; }
    #fx-walker.hidden-pet { display: none; }
    #fx-walker-inner { width: 100%; height: 100%; transform-origin: center bottom; }
    #fx-walker.walking #fx-walker-inner { animation: fxWalk 1.1s ease-in-out infinite; }
    #fx-walker.hop #fx-walker-inner { animation: fxHop 0.5s cubic-bezier(0.28,0.84,0.42,1); }
    @keyframes fxWalk { 0%,100% { transform: translateY(0) rotate(-2deg); } 50% { transform: translateY(-6px) rotate(2deg); } }
    @keyframes fxHop { 0% { transform: translateY(0) scale(1.1,0.88); } 45% { transform: translateY(-28px) scale(0.94,1.1); } 100% { transform: translateY(0) scale(1,1); } }
    #${CONTAINER_ID} { position: fixed; right: 18px; bottom: 76px; z-index: 999; font-family: system-ui, -apple-system, sans-serif; }
    .fx-mascot-fab { width: 56px; height: 56px; border-radius: 50%; border: 2px solid #fdba74; background: linear-gradient(180deg, #fff7ed, #ffedd5); box-shadow: 0 10px 24px rgba(124,45,18,0.25); cursor: pointer; display: flex; align-items: center; justify-content: center; position: relative; padding: 3px; }
    .fx-mascot-badge { position: absolute; top: -4px; right: -4px; background: #ff5d47; color: #fff; font-size: 11px; font-weight: 800; min-width: 20px; height: 20px; border-radius: 999px; display: flex; align-items: center; justify-content: center; padding: 0 5px; }
    .fx-mascot-panel { position: fixed; right: 18px; bottom: 142px; width: 396px; max-width: calc(100vw - 32px); max-height: 84vh; background: linear-gradient(180deg, #fde7dc 0%, #fff7ed 40%, #ffffff 100%); border: 1.5px solid #fed7aa; border-radius: 26px; box-shadow: 0 24px 56px rgba(67,20,7,0.26); display: none; flex-direction: column; overflow: hidden; z-index: 1000; }
    .fx-mascot-panel.open { display: flex; }
    .fx-mp-head { padding: 11px 14px; display: flex; justify-content: space-between; align-items: center; background: rgba(255,255,255,0.78); border-bottom: 1px solid #fed7aa; }
    .fx-mp-title { font-size: 13.5px; font-weight: 800; color: #431407; }
    .fx-mp-pills { display: flex; gap: 6px; font-size: 12px; font-weight: 800; color: #7c2d12; }
    .fx-mp-pill { background: #fff; border: 1px solid #fed7aa; border-radius: 999px; padding: 2px 8px; }
    .fx-evo-box { padding: 7px 14px 4px; display: flex; flex-direction: column; gap: 4px; }
    .fx-evo-meta { display: flex; justify-content: space-between; font-size: 11px; font-weight: 800; color: #7c2d12; }
    .fx-evo-bar { height: 8px; border-radius: 999px; background: #fff; overflow: hidden; border: 1px solid #fed7aa; }
    .fx-evo-fill { height: 100%; width: 0%; background: linear-gradient(90deg, #fb923c, #f43f5e); transition: width 0.35s ease; }
    .fx-mp-stage { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 6px 14px 8px; }
    .fx-mp-preview { width: 106px; height: 106px; flex-shrink: 0; }
    .fx-mp-actions-col { display: flex; flex-direction: column; gap: 6px; flex: 1; }
    .fx-btn { border: none; border-radius: 13px; padding: 8px 10px; font-size: 11.5px; font-weight: 800; cursor: pointer; color: #fff; background: linear-gradient(135deg, #ff6b4a, #f59e0b); }
    .fx-btn.teal { background: linear-gradient(135deg, #0d9488, #0f766e); }
    .fx-btn.ghost { background: #fff; color: #431407; border: 1.5px solid #fed7aa; }
    .fx-btn.active-toggle { background: #16a34a; color: #fff; border-color: #16a34a; }
    .fx-btn:disabled { background: #cbd5e1; color: #fff; border-color: transparent; cursor: not-allowed; }
    .fx-mp-gacha { padding: 0 14px 8px; display: flex; flex-direction: column; gap: 6px; }
    .fx-gacha-top { display: flex; gap: 6px; }
    .fx-gacha-btn { flex: 1; border: none; border-radius: 13px; padding: 10px; font-size: 12px; font-weight: 800; cursor: pointer; color: #fff; background: linear-gradient(135deg, #ff6b4a, #f59e0b); display: flex; align-items: center; justify-content: center; gap: 6px; }
    .fx-help-btn { width: 34px; height: 34px; border: 1.5px solid #fed7aa; background: #fff; border-radius: 50%; display: grid; place-items: center; color: #7c2d12; font-weight: 900; font-size: 14px; cursor: pointer; flex-shrink: 0; }
    .fx-rate-banner { display: none; background: #fef3c7; border: 1px solid #f59e0b; border-radius: 12px; padding: 8px 10px; font-size: 10.5px; color: #78350f; font-weight: 700; gap: 6px; flex-wrap: wrap; }
    .fx-rate-banner.show { display: flex; }
    .fx-tabs { display: flex; gap: 2px; padding: 6px 8px 0; border-top: 1px solid rgba(253,186,116,0.45); background: #fff; overflow-x: auto; }
    .fx-tab { flex: 1; min-width: 56px; border: none; background: transparent; padding: 7px 3px; font-size: 11px; font-weight: 800; cursor: pointer; border-bottom: 3px solid transparent; opacity: 0.6; color: #431407; white-space: nowrap; }
    .fx-tab.active { border-bottom-color: #ff6b4a; opacity: 1; }
    .fx-grid-meta { display: flex; justify-content: space-between; align-items: center; padding: 7px 12px 2px; background: #fff; font-size: 11px; font-weight: 800; color: #7c2d12; }
    .fx-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; padding: 8px 12px 14px; background: #fff; overflow-y: auto; max-height: 205px; }
    .fx-slot { border: 2px solid #f1f5f9; background: #f8fafc; border-radius: 15px; padding: 8px 5px; display: flex; flex-direction: column; align-items: center; gap: 3px; cursor: pointer; position: relative; font-size: 10.5px; font-weight: 700; color: #334155; }
    .fx-slot.equipped { border-color: #ff6b4a; background: #fff7ed; color: #9a3412; }
    .fx-slot.locked { opacity: 0.68; }
    .fx-slot.secret { background: #fdf4ff; border-color: #f0abfc; color: #701a75; }
    .fx-slot-check { position: absolute; top: 4px; right: 5px; font-size: 10px; background: #ff6b4a; color: #fff; min-width: 16px; height: 16px; padding: 0 3px; border-radius: 999px; display: grid; place-items: center; }
    #fx-starter, #fx-congrats { position: fixed; inset: 0; background: rgba(15,23,42,0.62); backdrop-filter: blur(5px); display: none; align-items: center; justify-content: center; z-index: 10006; }
    #fx-starter.show, #fx-congrats.show { display: flex; }
    .fx-st-card { width: min(460px, 94vw); max-height: 88vh; overflow-y: auto; background: linear-gradient(180deg, #fff7ed, #ffffff); border: 2px solid #fdba74; border-radius: 26px; padding: 20px; text-align: center; }
    .fx-st-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 9px; margin: 14px 0; }
    .fx-st-pick { border: 2px solid #fed7aa; background: #fff; border-radius: 18px; padding: 8px 5px; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 3px; font-weight: 800; color: #431407; font-size: 11.5px; }
    .fx-cg-card { width: min(320px, 86vw); background: linear-gradient(180deg, #fff7ed, #ffffff); border: 2px solid #fdba74; border-radius: 26px; padding: 22px 18px; text-align: center; }
  `;
  document.head.appendChild(style);
}

function initMascotWidget() {
  injectStyles();
  if (document.getElementById(CONTAINER_ID)) return;

  const wardrobe = loadWardrobe();
  let activeTab = 'pet';

  const walker = document.createElement('div');
  walker.id = 'fx-walker';
  walker.innerHTML = `<div id="fx-walker-inner"></div>`;
  document.body.appendChild(walker);
  const walkerInner = walker.querySelector('#fx-walker-inner');

  const starterModal = document.createElement('div');
  starterModal.id = 'fx-starter';
  starterModal.innerHTML = `<div class="fx-st-card"><div style="font-size:17px;font-weight:900;color:#431407;">Chọn 1 thú cưng đồng hành</div><div style="font-size:12px;color:#9a3412;margin-top:4px;">Học bài bóc Secret & săn Mascot tối thượng.</div><div class="fx-st-grid" id="fx-st-grid"></div></div>`;
  document.body.appendChild(starterModal);

  const congrats = document.createElement('div');
  congrats.id = 'fx-congrats';
  congrats.innerHTML = `<div class="fx-cg-card"><div style="font-size:13px;font-weight:800;color:#ea580c;" id="fx-cg-tag">🎉 Bóc Secret / Tiến hóa</div><div id="fx-cg-icon" style="font-size:48px;margin:10px 0;">✨</div><div id="fx-cg-text" style="font-size:13.5px;font-weight:800;color:#431407;margin-bottom:14px;"></div><button type="button" id="fx-cg-ok" class="fx-btn" style="width:100%;">OK</button></div>`;
  document.body.appendChild(congrats);
  congrats.querySelector('#fx-cg-ok').onclick = () => congrats.classList.remove('show');

  const root = document.createElement('div');
  root.id = CONTAINER_ID;
  root.innerHTML = `
    <div class="fx-mascot-panel" id="fx-mascot-panel">
      <div class="fx-mp-head"><span class="fx-mp-title" id="fx-mp-title">Lv.1 · Bé con</span><div class="fx-mp-pills"><span class="fx-mp-pill" id="fx-stat-tickets">🎟 0</span><span class="fx-mp-pill" id="fx-stat-dust">✨ 0</span></div></div>
      <div class="fx-evo-box"><div class="fx-evo-meta"><span id="fx-evo-label">Đã học 0 bài</span><span id="fx-exp-text">0 / 2</span></div><div class="fx-evo-bar"><div class="fx-evo-fill" id="fx-exp-fill"></div></div></div>
      <div class="fx-mp-stage"><div class="fx-mp-preview" id="fx-mp-preview"></div><div class="fx-mp-actions-col"><button type="button" class="fx-btn ghost" id="fx-btn-walk">🚶 Đi lại: Bật</button><button type="button" class="fx-btn ghost" id="fx-btn-hide">👁️ Ẩn thú cưng</button></div></div>
      <div class="fx-mp-gacha">
        <div class="fx-gacha-top">
          <button type="button" class="fx-gacha-btn" id="fx-btn-pull"><span>Quay để mở</span></button>
          <button type="button" class="fx-help-btn" id="fx-btn-rate" title="Xem tỉ lệ">!</button>
          <button type="button" class="fx-btn teal" id="fx-btn-exchange">50 Bụi → 1 Vé</button>
        </div>
        <div class="fx-rate-banner" id="fx-rate-banner">
          <span>Tỉ lệ: 70% Thức ăn · 20% Phụ kiện · 6% Thú mới · 3% Super Secret · 1% Mascot Secret (Bảo hiểm: 60 vé)</span>
        </div>
      </div>
      <div class="fx-tabs" id="fx-tabs">
        <button type="button" class="fx-tab active" data-tab="pet">🐾 Thú</button>
        <button type="button" class="fx-tab" data-tab="hat">🧢 Nón (50)</button>
        <button type="button" class="fx-tab" data-tab="outfit">👕 Áo (50)</button>
        <button type="button" class="fx-tab" data-tab="glass">🕶️ Kính (50)</button>
        <button type="button" class="fx-tab" data-tab="scarf">🧣 Khăn (50)</button>
        <button type="button" class="fx-tab" data-tab="food">🍖 Ăn</button>
      </div>
      <div class="fx-grid-meta"><span id="fx-grid-count">Đủ 50/50</span><span id="fx-grid-hint">Học bài bóc Secret & Mascot</span></div>
      <div class="fx-grid" id="fx-grid"></div>
    </div>
    <button type="button" class="fx-mascot-fab" id="fx-mascot-fab" aria-label="Mở tủ thú cưng"><div id="fx-fab-avatar" style="width:46px;height:46px;"></div><span class="fx-mascot-badge" id="fx-fab-badge" style="display:none;">0</span></button>
  `;
  document.body.appendChild(root);

  const panel = root.querySelector('#fx-mascot-panel');
  const fab = root.querySelector('#fx-mascot-fab');
  const fabAvatar = root.querySelector('#fx-fab-avatar');
  const fabBadge = root.querySelector('#fx-fab-badge');
  const preview = root.querySelector('#fx-mp-preview');
  const titleEl = root.querySelector('#fx-mp-title');
  const evoLabel = root.querySelector('#fx-evo-label');
  const expText = root.querySelector('#fx-exp-text');
  const expFill = root.querySelector('#fx-exp-fill');
  const walkBtn = root.querySelector('#fx-btn-walk');
  const hideBtn = root.querySelector('#fx-btn-hide');
  const pullBtn = root.querySelector('#fx-btn-pull');
  const rateBtn = root.querySelector('#fx-btn-rate');
  const rateBanner = root.querySelector('#fx-rate-banner');
  const exchangeBtn = root.querySelector('#fx-btn-exchange');
  const statTickets = root.querySelector('#fx-stat-tickets');
  const statDust = root.querySelector('#fx-stat-dust');
  const gridCount = root.querySelector('#fx-grid-count');
  const gridHint = root.querySelector('#fx-grid-hint');
  const grid = root.querySelector('#fx-grid');

  function openCongrats(tag, icon, text) {
    congrats.querySelector('#fx-cg-tag').textContent = tag;
    congrats.querySelector('#fx-cg-icon').textContent = icon;
    congrats.querySelector('#fx-cg-text').textContent = text;
    congrats.classList.add('show');
  }

  function renderStarterModal() {
  const starterPets = PETS.filter((p) => !MASCOT_SECRETS.some((m) => m.id === p.id));
  const stGrid = starterModal.querySelector('#fx-st-grid');
  stGrid.innerHTML = starterPets
    .map(
      (p) =>
        `<button type="button" class="fx-st-pick" data-pet="${p.id}">
          <div style="width:58px;height:58px;">${renderMascotSvg(p.id, wardrobe.equipped, EVO_STAGES[0])}</div>
          <span>${p.icon} ${p.name}</span>
        </button>`
    )
    .join('');

  stGrid.onclick = (e) => {
    const btn = e.target.closest('.fx-st-pick');
    if (!btn) return;
    const pickedId = btn.dataset.pet;
    if (!starterPets.some((p) => p.id === pickedId)) return;
    wardrobe.pet = pickedId;
    wardrobe.unlockedPets = [pickedId];
    wardrobe.starterChosen = true;
    saveWardrobe(wardrobe);
    starterModal.classList.remove('show');
    render();
  };

  starterModal.classList.toggle(
    'show',
    !wardrobe.starterChosen && !document.body.classList.contains('fx-locked')
  );
}

  function getUnlocksForLesson(lessonNum) {
    const unlocks = { accs: [], pets: [], mascotSecrets: [] };
    const tier = lessonNum <= 3 ? 'base' : lessonNum <= 10 ? 'mid' : 'super';

    Object.keys(WARDROBE_CATS).forEach((group) => {
      const list = WARDROBE_CATS[group];
      const owned = wardrobe.ownedAcc[group] || [];
      const targets = list.filter((a) => a.tier === tier && !owned.includes(a.id));
      targets.forEach((t) => {
        if (!owned.includes(t.id)) {
          owned.push(t.id);
          unlocks.accs.push(t);
        }
      });
      wardrobe.ownedAcc[group] = owned;
    });

    // Lộ trình mở thú: A(21: 14,21) · B(25: 10,20,25) · C(30: 15,21,30)
    const petMilestoneMap = {
      14: PETS[1],
      21: PETS[2],
      31: PETS[3], // B10
      41: PETS[4], // B20
      46: PETS[5], // B25
      61: PETS[6], // C15
      67: PETS[7], // C21
      76: PETS[8]  // C30
    };
    if (petMilestoneMap[lessonNum]) {
      const pet = petMilestoneMap[lessonNum];
      if (!wardrobe.unlockedPets.includes(pet.id)) {
        wardrobe.unlockedPets.push(pet.id);
        unlocks.pets.push(pet);
      }
    }
    if (lessonNum === 10 && !wardrobe.unlockedMascotSecrets.includes(MASCOT_SECRETS[0].id)) {
      wardrobe.unlockedMascotSecrets.push(MASCOT_SECRETS[0].id);
      unlocks.mascotSecrets.push(MASCOT_SECRETS[0]);
    }
    return unlocks;
  }

  function addExpAndCheckEvo(amount, isLesson = false) {
    const prevEvo = getEvoStage(wardrobe.level);
    wardrobe.exp += amount;
    let leveled = false;
    while (wardrobe.exp >= expNeededForLevel(wardrobe.level)) {
      wardrobe.exp -= expNeededForLevel(wardrobe.level);
      wardrobe.level += 1;
      leveled = true;
    }
    const nextEvo = getEvoStage(wardrobe.level);
    let lessonUnlock = null;
    if (isLesson) lessonUnlock = getUnlocksForLesson(wardrobe.totalLessons);

    walker.classList.remove('hop'); void walker.offsetWidth; walker.classList.add('hop');
    render();

    if (lessonUnlock && lessonUnlock.accs.length) {
      openCongrats('✨ Hoàn thành bài học', '🔓', `Mở khóa ${lessonUnlock.accs.length} món Secret hệ mới!`);
    } else if (nextEvo.title !== prevEvo.title) {
      openCongrats('🧬 Tiến hóa', '🧬', `Tiến hóa lên "${nextEvo.title}" (Lv.${wardrobe.level})!`);
    } else if (leveled) {
      openCongrats('⬆️ Thăng cấp', '⬆️', `Lên Lv.${wardrobe.level}!`);
    }
  }

  function pickWeightedItem(items, getWeight) {
    const weights = items.map((item) => Math.max(0, getWeight(item)));
    const total = weights.reduce((sum, w) => sum + w, 0);
    if (total <= 0) return items[Math.floor(Math.random() * items.length)];
    let roll = Math.random() * total;
    for (let i = 0; i < items.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return items[i];
    }
    return items[items.length - 1];
  }

  function unlockSecretInGroup(group) {
    const list = WARDROBE_CATS[group] || [];
    const owned = wardrobe.ownedAcc[group] || [];
    const locked = list.filter((a) => !owned.includes(a.id));
    if (!locked.length) return null;
    const pick = pickWeightedItem(locked, (a) => (a.tier === 'super' ? 5 : a.tier === 'mid' ? 12 : 2));
    owned.push(pick.id);
    wardrobe.ownedAcc[group] = owned;
    wardrobe.equipped[group] = pick.id;
    return pick;
  }

  function render(state = loadMascotState()) {
    const evo = getEvoStage(wardrobe.level);
    const svg = renderMascotSvg(wardrobe.pet, wardrobe.equipped, evo);
    fabAvatar.innerHTML = svg; preview.innerHTML = svg; walkerInner.innerHTML = svg;

    const need = expNeededForLevel(wardrobe.level);
    const ratio = Math.min(1, wardrobe.exp / need);
    const sz = Math.round(74 * evo.scale + ratio * 10);
    walker.style.width = `${sz}px`; walker.style.height = `${sz}px`;
    walker.classList.toggle('hidden-pet', Boolean(wardrobe.hidden));
    walker.classList.toggle('walking', Boolean(wardrobe.roaming && !wardrobe.hidden));

    const petMeta = PETS.find((p) => p.id === wardrobe.pet) || MASCOT_SECRETS.find((m) => m.id === wardrobe.pet) || PETS[0];
    titleEl.textContent = `${petMeta.icon} Lv.${wardrobe.level} · ${evo.title}`;
    evoLabel.textContent = `Đã học ${wardrobe.totalLessons} bài`;
    expText.textContent = `${wardrobe.exp} / ${need}`;
    expFill.style.width = `${ratio * 100}%`;

    walkBtn.textContent = wardrobe.roaming ? '🚶 Đi lại: Bật' : '🧍 Đi lại: Tắt';
    walkBtn.classList.toggle('active-toggle', Boolean(wardrobe.roaming));
    hideBtn.textContent = wardrobe.hidden ? '👁️ Hiện thú cưng' : '🙈 Ẩn thú cưng';

    const tickets = state.tickets || 0;
    const dust = state.dust || 0;
    statTickets.textContent = `🎟 ${tickets}`; statDust.textContent = `✨ ${dust}`;
    fabBadge.textContent = tickets; fabBadge.style.display = tickets > 0 ? 'flex' : 'none';
    pullBtn.disabled = tickets < 1; exchangeBtn.disabled = dust < 50;

    if (activeTab === 'pet') {
      const allPets = [...PETS, ...MASCOT_SECRETS.map((m) => ({ id: m.id, name: m.name, icon: m.icon, isMs: true }))];
      gridCount.textContent = `Thú: ${wardrobe.unlockedPets.length + wardrobe.unlockedMascotSecrets.length}/12`;
      gridHint.textContent = '6% Thú mới · 3% Super · 1% Mascot Secret (Bảo hiểm 60 vé)';
      grid.innerHTML = allPets.map((p) => {
        const owned = p.isMs ? wardrobe.unlockedMascotSecrets.includes(p.id) : wardrobe.unlockedPets.includes(p.id);
        const eq = wardrobe.pet === p.id;
        const avatarHtml = owned
          ? `<div style="width:46px;height:46px;">${renderMascotSvg(p.id, eq ? wardrobe.equipped : {}, evo)}</div>`
          : `<span style="font-size:20px;">❓</span>`;
        return `<button type="button" class="fx-slot ${eq ? 'equipped' : ''} ${!owned ? 'locked secret' : ''}" data-id="${p.id}" data-isms="${p.isMs || ''}">${eq ? '<span class="fx-slot-check">✓</span>' : ''}${avatarHtml}<span>${owned ? p.name : 'Secret'}</span></button>`;
      }).join('');
    } else if (activeTab === 'food') {
      const totalFood = Object.values(wardrobe.foodCounts || {}).reduce((a, b) => a + b, 0);
      gridCount.textContent = `Kho ăn: ${totalFood} phần`;
      gridHint.textContent = '70% Gacha ra thức ăn bổ dưỡng';
      grid.innerHTML = FOODS.map((f) => {
        const cnt = wardrobe.foodCounts[f.id] || 0;
        return `<button type="button" class="fx-slot ${cnt > 0 ? '' : 'locked'}" data-id="${f.id}">${cnt > 0 ? `<span class="fx-slot-check">x${cnt}</span>` : ''}<span style="font-size:18px;">${f.icon}</span><span>${f.name}</span></button>`;
      }).join('');
    } else {
      const list = WARDROBE_CATS[activeTab] || [];
      const ownedSet = wardrobe.ownedAcc[activeTab] || [];
      gridCount.textContent = `Đã mở: ${ownedSet.length}/${list.length} món`;
      gridHint.textContent = 'Bấm vào món Secret để xem điều kiện';
      grid.innerHTML = list.map((item) => {
        const owned = ownedSet.includes(item.id);
        const eq = wardrobe.equipped[activeTab] === item.id;
        const isSecret = !owned;
        return `<button type="button" class="fx-slot ${eq ? 'equipped' : ''} ${!owned ? 'locked' : ''} ${isSecret ? 'secret' : ''}" data-id="${item.id}" data-tier="${item.tier}">
          ${eq ? '<span class="fx-slot-check">✓</span>' : ''}
          <span style="font-size:18px;">${owned ? item.icon : '❓'}</span>
          <span>${owned ? item.name : item.tier === 'super' ? 'SUPER SECRET' : 'SECRET'}</span>
        </button>`;
      }).join('');
    }
    saveWardrobe(wardrobe);
  }

  fab.onclick = () => { if (!wardrobe.starterChosen) return renderStarterModal(); panel.classList.toggle('open'); };
  walkBtn.onclick = () => { wardrobe.roaming = !wardrobe.roaming; render(); };
  hideBtn.onclick = () => { wardrobe.hidden = !wardrobe.hidden; render(); };
  rateBtn.onclick = () => rateBanner.classList.toggle('show');

  root.querySelector('#fx-tabs').onclick = (e) => {
    const t = e.target.closest('.fx-tab');
    if (!t) return;
    activeTab = t.dataset.tab;
    root.querySelectorAll('.fx-tab').forEach((b) => b.classList.toggle('active', b === t));
    render();
  };

  grid.onclick = (e) => {
    const slot = e.target.closest('.fx-slot');
    if (!slot) return;
    const id = slot.dataset.id;
    const isMs = slot.dataset.isms === 'true';

    if (activeTab === 'pet') {
      if (isMs) {
        if (!wardrobe.unlockedMascotSecrets.includes(id)) {
          openCongrats('🔒 Điều kiện Mascot', '🔒', 'Hoàn thành từ Bài 1 đến Bài 10 (Phần A) để mở khóa sử dụng Mascot tối thượng!');
          return;
        }
      } else if (!wardrobe.unlockedPets.includes(id)) {
        openCongrats('🔒 Điều kiện', '🔒', 'Chưa mở khóa thú này. Hãy học bài hoặc quay Gacha nhé!');
        return;
      }
      wardrobe.pet = id;
      render();
    } else if (activeTab === 'food') {
      const cnt = wardrobe.foodCounts[id] || 0;
      if (cnt <= 0) return;
      const item = FOODS.find((f) => f.id === id);
      wardrobe.foodCounts[id] = cnt - 1;
      addExpAndCheckEvo(item?.exp || 1, false);
    } else {
      const ownedSet = wardrobe.ownedAcc[activeTab] || [];
      if (!ownedSet.includes(id)) {
        openCongrats('🔒 Món Secret', '🔒', 'Món đồ này chưa mở! Hãy tiếp tục học bài hoặc quay Gacha để giải mã.');
        return;
      }
      wardrobe.equipped[activeTab] = wardrobe.equipped[activeTab] === id ? '' : id;
      render();
    }
  };

  const ACC_GROUPS = ['hat', 'outfit', 'glass', 'scarf'];

  pullBtn.onclick = () => {
    const res = spinMascotGacha();
    if (!res?.ok && (loadMascotState().tickets || 0) < 1) return;

    wardrobe.pityPull = (wardrobe.pityPull || 0) + 1;
    let wonMascotByPity = false;

    if (wardrobe.pityPull >= 60 && wardrobe.totalLessons >= 10) {
      wonMascotByPity = true;
      wardrobe.pityPull = 0;
    }

    const r = Math.random() * 100;
    const lockedPets = PETS.filter((p) => !wardrobe.unlockedPets.includes(p.id));

    if (wonMascotByPity || r < 1.0) {
      const ms = MASCOT_SECRETS[Math.floor(Math.random() * MASCOT_SECRETS.length)];
      if (!wardrobe.unlockedMascotSecrets.includes(ms.id)) {
        wardrobe.unlockedMascotSecrets.push(ms.id);
      }
      wardrobe.pet = ms.id;
      activeTab = 'pet';
      openCongrats('✨ MASCOT SECRET', ms.icon, `Chúc mừng! Bạn đã trúng Mascot tối thượng: ${ms.name}!`);
    } else if (r < 4.0) {
      const group = ACC_GROUPS[Math.floor(Math.random() * ACC_GROUPS.length)];
      const item = unlockSecretInGroup(group);
      activeTab = group;
      openCongrats('👑 SUPER SECRET', item ? item.icon : '💎', `Bóc trúng siêu phẩm hiếm: ${item ? item.name : 'Vật phẩm hoàng gia'}!`);
    } else if (r < 10.0 && lockedPets.length > 0) {
      const p = lockedPets[Math.floor(Math.random() * lockedPets.length)];
      wardrobe.unlockedPets.push(p.id);
      wardrobe.pet = p.id;
      activeTab = 'pet';
      openCongrats('🐾 THÚ MỚI', p.icon, `Chào đón thành viên mới gia nhập: ${p.name}!`);
    } else if (r < 30.0) {
      const group = ACC_GROUPS[Math.floor(Math.random() * ACC_GROUPS.length)];
      const unlockedItem = unlockSecretInGroup(group);
      activeTab = group;
      if (unlockedItem) {
        openCongrats('🎁 PHỤ KIỆN', unlockedItem.icon, `Mở khóa thành công ${unlockedItem.name} (${unlockedItem.code})!`);
      } else {
        const s2 = loadMascotState(); s2.dust += 20; saveMascotState(s2);
        openCongrats('✨ TÍCH BỤI', '✨', `Nhóm đã full · Hoàn trả +20 Bụi tinh tú!`);
      }
    } else {
      const f = FOODS[Math.floor(Math.random() * FOODS.length)];
      wardrobe.foodCounts[f.id] = (wardrobe.foodCounts[f.id] || 0) + 1;
      activeTab = 'food';
      openCongrats('🍖 THỨC ĂN', f.icon, `Nhận ngay ${f.name} (+${f.exp} EXP cho thú cưng)!`);
    }
    root.querySelectorAll('.fx-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === activeTab));
    render(loadMascotState());
  };

  exchangeBtn.onclick = () => render(exchangeDustToTicket(50).state);
  walker.onclick = () => { walker.classList.remove('hop'); void walker.offsetWidth; walker.classList.add('hop'); };

  window.addEventListener('felixify:quiz-complete', (e) => {
    const d = e.detail || {};
    const key = `${d.level || 'a1'}:${d.topicId ?? d.topicIndex ?? d.sessionId ?? ''}`;
    let claimed = [];
    try { claimed = JSON.parse(localStorage.getItem(CLAIMED_KEY) || '[]'); } catch { claimed = []; }
    if (key && claimed.includes(key)) return;
    if (key) { claimed.push(key); localStorage.setItem(CLAIMED_KEY, JSON.stringify(claimed.slice(-400))); }
    wardrobe.totalLessons += 1;
    addExpAndCheckEvo(1, true);
  });

  function overlaps(rect, obs, pad = 16) {
    return !(rect.right + pad < obs.left || rect.left - pad > obs.right || rect.bottom + pad < obs.top || rect.top - pad > obs.bottom);
  }
  let x = 24, y = 112, dir = 1, last = performance.now();
  function loop(now) {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    const sz = walker.offsetWidth || 84;
    const maxX = Math.max(12, window.innerWidth - sz - 12);
    const maxY = Math.max(76, window.innerHeight - sz - 84);
    if (wardrobe.roaming && !wardrobe.hidden && wardrobe.starterChosen) {
      x += dir * 56 * dt;
      if (x >= maxX) { x = maxX; dir = -1; }
      if (x <= 12) { x = 12; dir = 1; }
      const obstacles = [...document.querySelectorAll('#flashcards .fc-stage, #practice .quiz-box, .footer, #fxDock, #fx-mascot-panel')].map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0);
      const curRect = { left: x, right: x + sz, top: y, bottom: y + sz };
      const hitObs = obstacles.find((r) => overlaps(curRect, r, 16));
      if (hitObs) {
        const candidates = [{ x: hitObs.left - sz - 18, y }, { x: hitObs.right + 18, y }, { x, y: hitObs.top - sz - 18 }, { x, y: hitObs.bottom + 18 }].filter((c) => c.x >= 12 && c.x <= maxX && c.y >= 76 && c.y <= maxY);
        const safe = candidates.find((c) => !obstacles.some((r) => overlaps({ left: c.x, right: c.x + sz, top: c.y, bottom: c.y + sz }, r, 12)));
        if (safe) { x += (safe.x - x) * Math.min(1, dt * 6); y += (safe.y - y) * Math.min(1, dt * 6); } else dir *= -1;
      }
    }
    walker.style.left = `${Math.round(x)}px`; walker.style.top = `${Math.round(y)}px`; walkerInner.style.transform = `scaleX(${dir})`;
    if (!wardrobe.starterChosen && !document.body.classList.contains('fx-locked')) starterModal.classList.add('show');
    requestAnimationFrame(loop);
  }

  render(); renderStarterModal(); requestAnimationFrame(loop);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initMascotWidget);
else initMascotWidget();