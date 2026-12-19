import { useId } from "react";
import { AGENT_CHARACTER_IDS, type AgentCharacterId, USER_PROFILE_ICON_META, userProfileIconForeground, type UserProfileIconGlyph } from "./profileColors";

export type AgentCharacterGlyph = AgentCharacterId;
const AGENT_GLYPHS = new Set<UserProfileIconGlyph>(AGENT_CHARACTER_IDS);

export function isProfileAgentGlyph(glyph: UserProfileIconGlyph): glyph is AgentCharacterGlyph {
  return AGENT_GLYPHS.has(glyph);
}

function characterTone(fill: string, amount: number): string {
  const channels = fill.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!channels) return fill;
  return "#" + channels.slice(1).map((channel) => {
    const value = parseInt(channel, 16);
    const target = amount > 0 ? 255 : 0;
    return Math.round(value + (target - value) * Math.abs(amount)).toString(16).padStart(2, "0");
  }).join("");
}

export function ProfileAgentGlyph({
  glyph,
  fill,
  background = "#edf1f7",
}: {
  background?: string;
  glyph: AgentCharacterGlyph;
  fill?: string;
}) {
  const resolvedFill = fill || USER_PROFILE_ICON_META[glyph].fill;
  if (glyph === "cloud") return <CloudAgentGlyph fill={resolvedFill} background={background} />;
  if (glyph === "screen") return <ScreenAgentGlyph fill={resolvedFill} background={background} />;
  if (glyph === "bean") return <BeanAgentGlyph fill={resolvedFill} background={background} />;
  if (glyph === "antenna" || glyph === "peach" || glyph === "delta") {
    return <ShapeAgentGlyph glyph={glyph} fill={resolvedFill} background={background} />;
  }
  return <CompanionAgentGlyph glyph={glyph} fill={resolvedFill} background={background} />;
}

type ShapeAgent = "antenna" | "peach" | "delta";

function ShapeAgentGlyph({ glyph, fill, background }: { glyph: ShapeAgent; fill: string; background: string }) {
  const gradient = useId();
  return (
    <svg viewBox="-68 -68 136 136" className="block h-full w-full" aria-hidden>
      <rect x="-68" y="-68" width="136" height="136" fill={background} />
      <defs>
        <linearGradient id={gradient} x2=".4" y2="1">
          <stop stopColor={characterTone(fill, .78)} />
          <stop offset="1" stopColor={fill} />
        </linearGradient>
      </defs>
      <g transform={glyph === "antenna" ? "translate(0 9) scale(.94)" : undefined}>
        <g fill={`url(#${gradient})`} stroke="#fff" strokeOpacity=".45" strokeWidth="1.7">
          {glyph === "antenna" && <>
            <path d="M0 -46v-17" stroke={fill} strokeOpacity="1" strokeWidth="7" />
            <circle cy="-65" r="9" />
            <rect x="-54" y="-48" width="108" height="96" rx="34" />
          </>}
          {glyph === "peach" && <circle r="51" />}
          {glyph === "delta" && <path d="M-52 15L-27-31Q0-76 27-31L52 15Q68 50 25 50H-25Q-68 50-52 15Z" />}
        </g>
        <g transform={glyph === "delta" ? "translate(4 14)" : glyph === "peach" ? "translate(-6 0)" : "translate(4 0)"} fill="#19152c">
          {[-15, 15].map(x => (
            <g key={x}>
              <rect x={x - 7.5} y="-14" rx="7.5" width="15" height="28" />
              <circle cx={x + 1.8} cy="-7" r="2.7" fill="white" />
            </g>
          ))}
          <path d="M-5 12Q0 18 5 12" fill="none" stroke="#19152c" strokeWidth="3.7" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
}

function BeanAgentGlyph({ fill, background }: { fill: string; background: string }) {
  const uid = useId().replace(/:/g, "");
  const ids = {
    eyes: `${uid}-eyes`,
    body: `${uid}-body`,
    screen: `${uid}-screen`,
    orb: `${uid}-orb`,
    blue: `${uid}-blue`,
    shade: `${uid}-shade`,
    highlight: `${uid}-highlight`,
  };

  return (
    <svg viewBox="10 0 480 480" className="block h-full w-full" aria-hidden>
      <rect x="10" y="0" width="480" height="480" fill={background} />
      <defs>
        <radialGradient id={ids.eyes} cx="32%" cy="22%" r="85%">
          <stop offset="0" stopColor="#bdfbff" />
          <stop offset=".55" stopColor="#78dcf4" />
          <stop offset="1" stopColor="#489bdc" />
        </radialGradient>
        <radialGradient id={ids.body} cx="35%" cy="18%" r="88%">
          <stop offset="0" stopColor={characterTone(fill, .2)} />
          <stop offset=".5" stopColor={fill} />
          <stop offset=".8" stopColor={fill} />
          <stop offset="1" stopColor={characterTone(fill, -.15)} />
        </radialGradient>
        <radialGradient id={ids.screen} cx="44%" cy="24%" r="90%">
          <stop offset="0" stopColor="#263b59" />
          <stop offset=".55" stopColor="#17263d" />
          <stop offset="1" stopColor="#0d1728" />
        </radialGradient>
        <radialGradient id={ids.orb} cx=".35" cy=".25" r=".8">
          <stop stopColor="#dffcff" />
          <stop offset=".45" stopColor="#79b7ff" />
          <stop offset="1" stopColor="#5277e8" />
        </radialGradient>
        <linearGradient id={ids.blue} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#73b8ff" />
          <stop offset="1" stopColor="#4f75dc" />
        </linearGradient>
        <linearGradient id={ids.shade} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#7486a3" stopOpacity=".34" />
          <stop offset=".55" stopColor="#aeb9c8" stopOpacity=".1" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={ids.highlight} cx="70%" cy="16%" r="72%">
          <stop offset="0" stopColor="#ffffff" stopOpacity=".95" />
          <stop offset=".55" stopColor="#ffffff" stopOpacity=".2" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="244" y="58" width="12" height="38" rx="6" fill="#26375d" />
      <circle cx="250" cy="51" r="18" fill={`url(#${ids.orb})`} />
      <circle cx="243" cy="44" r="5" fill="white" opacity=".72" />
      <ellipse cx="183" cy="374" rx="34" ry="24" fill="#274269" />
      <ellipse cx="317" cy="374" rx="34" ry="24" fill="#274269" />
      <path
        d="M250 377 C177 377 134 333 134 254 C134 176 179 109 250 109 C321 109 366 176 366 254 C366 333 323 377 250 377 Z"
        fill={`url(#${ids.body})`} stroke="#243047" strokeOpacity=".12" strokeWidth="2"
      />
      <ellipse cx="292" cy="164" rx="94" ry="66" fill={`url(#${ids.highlight})`} opacity=".8" />
      <path
        d="M142 284 C155 330 190 360 238 373 C193 358 168 335 155 306 C149 295 145 288 142 284 Z"
        fill={`url(#${ids.shade})`}
      />
      <path
        d="M147 257 C139 287 142 318 156 341 C144 333 135 316 132 294 C130 278 133 265 147 257 Z"
        fill={`url(#${ids.blue})`}
        opacity=".9"
      />
      <ellipse cx="121" cy="292" rx="31" ry="23" transform="rotate(-28 121 292)" fill={`url(#${ids.body})`} stroke="#243047" strokeOpacity=".12" strokeWidth="2" />
      <ellipse cx="379" cy="219" rx="31" ry="23" transform="rotate(-52 379 219)" fill={`url(#${ids.body})`} stroke="#243047" strokeOpacity=".12" strokeWidth="2" />
      <path d="M366 220 C372 232 381 240 392 244" stroke="#5d8ee5" strokeWidth="5" strokeLinecap="round" opacity=".9" />
      <rect x="164" y="165" width="172" height="132" rx="52" fill={`url(#${ids.screen})`} />
      <ellipse cx="231" cy="188" rx="58" ry="22" fill="#ffffff" opacity=".06" />
      <ellipse cx="214" cy="225" rx="13" ry="21" fill={`url(#${ids.eyes})`} />
      <circle cx="210" cy="217" r="3.5" fill="#ffffff" opacity=".85" />
      <ellipse cx="286" cy="225" rx="13" ry="21" fill={`url(#${ids.eyes})`} />
      <circle cx="282" cy="217" r="3.5" fill="#ffffff" opacity=".85" />
      <path d="M232 263 C242 259 258 259 268 263 C266 277 259 284 250 284 C241 284 234 277 232 263 Z" fill="#21365f" />
      <path d="M240 274 C246 278 254 278 260 274 C258 280 255 282 250 282 C245 282 242 280 240 274 Z" fill="#58cbe8" />
      <g transform="translate(0 6)">
        <path
          d="M224 310 C224 299 232 292 243 292 H257 C268 292 276 299 276 310 V334 C276 345 268 352 257 352 H243 C232 352 224 345 224 334 Z"
          fill="#ffffff"
          opacity=".92"
        />
        <circle cx="250" cy="310" r="7" fill="#5d8ee5" />
        <circle cx="235" cy="320" r="6" fill="#5d8ee5" />
        <circle cx="265" cy="320" r="6" fill="#5d8ee5" />
        <path d="M230 338 C234 329 242 326 250 326 C258 326 266 329 270 338" fill="#5d8ee5" />
      </g>
    </svg>
  );
}

function CloudAgentGlyph({ fill, background }: { fill: string; background: string }) {
  const uid = useId().replace(/:/g, "");
  const ids = {
    eyes: `${uid}-eyes`,
    body: `${uid}-body`,
    topLight: `${uid}-top-light`,
    bottomShade: `${uid}-bottom-shade`,
    orb: `${uid}-orb`,
    foot: `${uid}-foot`,
    bodyClip: `${uid}-body-clip`,
  };
  const whiteCloud = fill.toLowerCase() === "#f4f5f7";
  const cloudEyeFill = whiteCloud ? "#11203d" : `url(#${ids.eyes})`;
  const darkCloudMouth = ["#ef5363", "#65a8f3"].includes(fill.toLowerCase());
  const cloudPath =
    "M105 333 C69 327 48 297 56 262 C61 238 79 220 103 212 C94 167 122 127 166 118 C184 82 229 67 265 88 C303 67 349 88 359 126 C405 126 434 160 428 201 C458 214 469 247 457 276 C445 303 420 319 394 320 C384 356 350 378 316 373 C291 394 250 397 222 379 C190 394 152 382 136 357 C124 355 113 347 105 333 Z";

  return (
    <svg viewBox="0 0 500 500" className="block h-full w-full" aria-hidden>
      <rect x="0" y="0" width="500" height="500" fill={background} />
      <defs>
        <radialGradient id={ids.eyes} cx="32%" cy="22%" r="85%">
          <stop offset="0" stopColor="#bdfbff" />
          <stop offset=".55" stopColor="#78dcf4" />
          <stop offset="1" stopColor="#489bdc" />
        </radialGradient>
        <radialGradient id={ids.body} cx="72%" cy="18%" r="95%">
          <stop offset="0%" stopColor={characterTone(fill, .2)} />
          <stop offset="36%" stopColor={fill} />
          <stop offset="68%" stopColor={fill} />
          <stop offset="100%" stopColor={characterTone(fill, -.15)} />
        </radialGradient>
        <radialGradient id={ids.topLight} cx="55%" cy="15%" r="75%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity=".92" />
          <stop offset="58%" stopColor="#FFFFFF" stopOpacity=".26" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={ids.bottomShade} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#657796" stopOpacity=".34" />
          <stop offset="48%" stopColor="#8998B3" stopOpacity=".13" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={ids.orb} cx="35%" cy="25%" r="80%">
          <stop offset="0%" stopColor="#E8FFFF" />
          <stop offset="43%" stopColor="#57DDEB" />
          <stop offset="100%" stopColor="#526CFF" />
        </radialGradient>
        <linearGradient id={ids.foot} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#354B74" />
          <stop offset="100%" stopColor="#1D2D4A" />
        </linearGradient>
        <clipPath id={ids.bodyClip}>
          <path d={cloudPath} />
        </clipPath>
      </defs>
      <rect x="244" y="58" width="12" height="46" rx="6" fill="#26375D" />
      <circle cx="250" cy="52" r="19" fill={`url(#${ids.orb})`} />
      <circle cx="243" cy="45" r="5" fill="#FFFFFF" opacity=".7" />
      <ellipse cx="180" cy="367" rx="39" ry="28" fill={`url(#${ids.foot})`} />
      <ellipse cx="320" cy="367" rx="39" ry="28" fill={`url(#${ids.foot})`} />
      <ellipse cx="178" cy="358" rx="22" ry="7" fill="#FFFFFF" opacity=".12" />
      <ellipse cx="318" cy="358" rx="22" ry="7" fill="#FFFFFF" opacity=".12" />
      <path d={cloudPath} fill={`url(#${ids.body})`} stroke="#243047" strokeOpacity=".12" strokeWidth="2" />
      <path
        d="M70 286 C88 329 119 356 158 369 C194 381 225 387 266 387 C221 372 190 347 173 315 C136 304 104 295 70 286 Z"
        fill={`url(#${ids.bottomShade})`}
        opacity=".9"
        clipPath={`url(#${ids.bodyClip})`}
      />
      <ellipse cx="322" cy="122" rx="99" ry="54" fill={`url(#${ids.topLight})`} opacity=".72" clipPath={`url(#${ids.bodyClip})`} />
      <path d="M181 112 C208 87 246 77 279 91 C247 94 221 106 203 126 C192 124 184 120 181 112 Z" fill="#FFFFFF" opacity=".68" />
      <path d="M306 99 C338 96 366 109 383 131 C354 119 330 120 310 132 C301 120 300 108 306 99 Z" fill="#FFFFFF" opacity=".80" />
      <ellipse cx="194" cy="230" rx="19" ry="27" fill={cloudEyeFill} stroke="#203956" strokeWidth="4" />
      {!whiteCloud ? <ellipse cx="194" cy="230" rx="10" ry="18" fill="#11203d" /> : null}
      <ellipse cx="306" cy="230" rx="19" ry="27" fill={cloudEyeFill} stroke="#203956" strokeWidth="4" />
      {!whiteCloud ? <ellipse cx="306" cy="230" rx="10" ry="18" fill="#11203d" /> : null}
      <circle cx="189" cy="221" r="6" fill="#ffffff" />
      <circle cx="301" cy="221" r="6" fill="#ffffff" />
      <ellipse cx="156" cy="270" rx="23" ry="10" fill="#F3AABD" opacity=".23" />
      <ellipse cx="344" cy="270" rx="23" ry="10" fill="#F3AABD" opacity=".23" />
      <path d="M232 263 C242 259 258 259 268 263 C266 277 259 284 250 284 C241 284 234 277 232 263 Z" fill={!darkCloudMouth && userProfileIconForeground(fill) === "#f8fafc" ? "#fffdf6" : "#21365F"} />
      <path d="M240 274 C246 278 254 278 260 274 C258 280 255 282 250 282 C245 282 242 280 240 274 Z" fill="#58CBE8" />
    </svg>
  );
}

function ScreenAgentGlyph({ fill, background }: { fill: string; background: string }) {
  const uid = useId().replace(/:/g, "");
  const ids = {
    body: `${uid}-body`,
    highlight: `${uid}-highlight`,
    shade: `${uid}-shade`,
    screen: `${uid}-screen`,
    orb: `${uid}-orb`,
  };

  return (
    <svg viewBox="40 10 420 420" className="block h-full w-full" aria-hidden>
      <rect x="40" y="10" width="420" height="420" fill={background} />
      <defs>
        <radialGradient id={ids.body} cx="34%" cy="18%" r="88%">
          <stop offset="0%" stopColor={characterTone(fill, .2)} />
          <stop offset="50%" stopColor={fill} />
          <stop offset="80%" stopColor={fill} />
          <stop offset="100%" stopColor={characterTone(fill, -.15)} />
        </radialGradient>
        <radialGradient id={ids.highlight} cx="68%" cy="16%" r="70%">
          <stop offset="0%" stopColor="#fff" stopOpacity=".98" />
          <stop offset="52%" stopColor="#fff" stopOpacity=".24" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={ids.shade} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#7f8da3" stopOpacity=".30" />
          <stop offset="48%" stopColor="#aeb9c8" stopOpacity=".10" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={ids.screen} cx="44%" cy="24%" r="90%">
          <stop offset="0%" stopColor="#20395f" />
          <stop offset="55%" stopColor="#101f38" />
          <stop offset="100%" stopColor="#071321" />
        </radialGradient>
        <radialGradient id={ids.orb} cx="35%" cy="25%" r="75%">
          <stop offset="0%" stopColor="#e6fffd" />
          <stop offset="46%" stopColor="#6eefe8" />
          <stop offset="100%" stopColor="#53d9e7" />
        </radialGradient>
      </defs>
      <rect x="244" y="84" width="12" height="30" rx="6" fill="#3b5b6d" />
      <circle cx="250" cy="77" r="16" fill={`url(#${ids.orb})`} />
      <circle cx="244" cy="71" r="4.5" fill="#fff" opacity=".76" />
      <ellipse cx="127" cy="251" rx="22" ry="34" fill={`url(#${ids.body})`} stroke="#243047" strokeOpacity=".12" strokeWidth="2" />
      <ellipse cx="373" cy="251" rx="22" ry="34" fill={`url(#${ids.body})`} stroke="#243047" strokeOpacity=".12" strokeWidth="2" />
      <circle cx="250" cy="252" r="120" fill={`url(#${ids.body})`} stroke="#243047" strokeOpacity=".12" strokeWidth="2" />
      <ellipse cx="292" cy="180" rx="92" ry="66" fill={`url(#${ids.highlight})`} opacity=".82" />
      <path d="M142 281 C154 328 190 359 238 370 C190 355 166 330 154 300 C149 292 145 286 142 281Z" fill={`url(#${ids.shade})`} />
      <rect x="164" y="187" width="172" height="116" rx="46" fill={`url(#${ids.screen})`} />
      <ellipse cx="232" cy="207" rx="57" ry="21" fill="#fff" opacity=".07" />
      <ellipse cx="214" cy="244" rx="12" ry="20" fill="#aaf4ed" />
      <ellipse cx="286" cy="244" rx="12" ry="20" fill="#aaf4ed" />
      <path d="M233 274 C241 284 259 284 267 274" fill="none" stroke="#79efe4" strokeWidth="7" strokeLinecap="round" />
      <circle cx="230" cy="331" r="4.5" fill="#8cf5ec" />
      <circle cx="250" cy="331" r="4.5" fill="#8cf5ec" />
      <circle cx="270" cy="331" r="4.5" fill="#8cf5ec" />
      <ellipse cx="372" cy="251" rx="16" ry="25" fill="#d9e1ec" />
      <ellipse cx="372" cy="251" rx="12" ry="20" fill="#b8c5d8" opacity=".5" />
      <ellipse cx="372" cy="251" rx="10" ry="17" fill="#62e5e7" opacity=".78" />
    </svg>
  );
}

/** Robot companions share Bean's glass face and Screen's illuminated hardware. */
function CompanionAgentGlyph({ glyph, fill, background }: { background: string; glyph: Exclude<AgentCharacterGlyph, "bean" | "cloud" | "screen" | ShapeAgent>; fill: string }) {
  const uid = useId().replace(/:/g, "");
  const body = `${uid}-body`;
  const visor = `${uid}-visor`;
  const light = "#aaf4ed";
  const metal = "#273c59";
  const shell = `url(#${body})`;
  return (
    <svg viewBox="0 0 200 200" className="block h-full w-full" aria-hidden>
      <defs>
        <radialGradient id={body} cx="32%" cy="20%" r="85%">
          <stop stopColor={characterTone(fill, .25)} />
          <stop offset=".65" stopColor={fill} />
          <stop offset="1" stopColor={characterTone(fill, -.18)} />
        </radialGradient>
        <radialGradient id={visor} cx="40%" cy="15%" r="90%">
          <stop stopColor="#304a69" /><stop offset="1" stopColor="#0b192b" />
        </radialGradient>
      </defs>
      <rect width="200" height="200" fill={background} />
      <ellipse cx="100" cy="175" rx="49" ry="7" fill={metal} opacity=".12" />
      {glyph === "bunny" ? (
        <g stroke={metal} strokeOpacity=".2" strokeWidth="1.5">
          <path d="M65 83 L55 36 Q52 17 64 17 Q74 17 77 33 L87 78Z" fill={shell} />
          <path d="M112 78 L121 33 Q124 16 136 20 Q147 23 142 40 L135 83Z" fill={shell} />
          <path d="M65 63 L61 36 Q60 29 64 29 Q68 29 69 36 L75 62Z" fill={metal} />
          <path d="M123 63 L128 37 Q130 30 134 32 Q137 34 135 40 L130 65Z" fill={metal} />
          <path d="M64 36 L68 52 M132 38 L129 54" stroke={light} strokeOpacity="1" strokeWidth="3" strokeLinecap="round" />
          <circle cx="70" cy="65" r="3" fill={light} stroke="none" />
          <circle cx="126" cy="67" r="3" fill={light} stroke="none" />
        </g>
      ) : null}
      {glyph === "cat" ? (
        <g stroke={metal} strokeOpacity=".2" strokeWidth="1.5">
          <path d="M48 91 L46 43 Q46 33 54 37 L87 65Z" fill={shell} />
          <path d="M113 65 L146 37 Q154 33 154 43 L152 91Z" fill={shell} />
          <path d="M57 65 L56 48 L75 64Z M125 64 L144 48 L143 65Z" fill={metal} />
          <path d="M61 58 L68 63 M132 63 L139 58" stroke={light} strokeOpacity="1" strokeWidth="3" strokeLinecap="round" />
          <path d="M147 149 Q178 151 169 120" fill="none" stroke={metal} strokeOpacity="1" strokeWidth="8" strokeLinecap="round" />
          <circle cx="168" cy="117" r="6" fill={light} strokeOpacity="1" />
        </g>
      ) : null}
      {glyph === "bear" ? (
        <g>
          <circle cx="55" cy="68" r="19" fill={shell} stroke={metal} strokeOpacity=".2" />
          <circle cx="145" cy="68" r="19" fill={shell} stroke={metal} strokeOpacity=".2" />
          <circle cx="55" cy="68" r="12" fill={metal} /><circle cx="145" cy="68" r="12" fill={metal} />
          <circle cx="55" cy="68" r="7" fill="none" stroke={light} strokeWidth="2" />
          <circle cx="145" cy="68" r="7" fill="none" stroke={light} strokeWidth="2" />
          <path d="M84 67 L84 48 L100 39 L116 48 L116 67" fill="none" stroke={metal} strokeWidth="3" strokeLinejoin="round" />
          <path d="M84 48 L116 48 M100 39 L100 60" fill="none" stroke="#65a8f3" strokeWidth="2" />
          <circle cx="84" cy="48" r="4" fill={light} /><circle cx="116" cy="48" r="4" fill={light} /><circle cx="100" cy="39" r="5" fill={light} />
        </g>
      ) : null}
      {glyph === "axolotl" ? (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M51 92 L29 73 L29 60 M49 105 L21 105 L15 96 M51 120 L29 136 L18 138 M149 92 L171 73 L171 60 M151 105 L179 105 L185 96 M149 120 L171 136 L182 138" stroke={fill} strokeWidth="9" />
          <path d="M51 92 L29 73 M49 105 L21 105 M51 120 L29 136 M149 92 L171 73 M151 105 L179 105 M149 120 L171 136" stroke={metal} strokeWidth="3" />
          {[ [29,60], [15,96], [18,138], [171,60], [185,96], [182,138] ].map(([x,y]) => <g key={`${x}-${y}`}><circle cx={x} cy={y} r="6" fill={metal} /><circle cx={x} cy={y} r="3.5" fill={light} /></g>)}
          <path d="M100 68 L100 51" stroke={metal} strokeWidth="4" /><circle cx="100" cy="46" r="7" fill={light} stroke={metal} strokeWidth="2" />
        </g>
      ) : null}
      {glyph === "sprout" ? (
        <g>
          <path d="M100 74 L100 47" fill="none" stroke={metal} strokeWidth="6" strokeLinecap="round" />
          <path d="M99 52 Q66 54 60 24 Q91 19 99 52Z M102 46 Q107 17 143 23 Q137 49 102 46Z" fill={shell} stroke={metal} strokeOpacity=".2" strokeWidth="1.5" />
          <path d="M90 46 Q72 44 68 30 Q85 29 90 46Z M110 41 Q116 27 135 28 Q129 41 110 41Z" fill={metal} />
          <path d="M73 34 L87 45 M117 38 L130 31" fill="none" stroke={light} strokeWidth="2" strokeLinecap="round" />
          <circle cx="73" cy="34" r="2.5" fill={light} /><circle cx="130" cy="31" r="2.5" fill={light} />
          <circle cx="100" cy="57" r="4" fill={light} />
        </g>
      ) : null}
      <ellipse cx="76" cy="167" rx="17" ry="10" fill={metal} /><ellipse cx="124" cy="167" rx="17" ry="10" fill={metal} />
      <path d={glyph === "bear" ? "M100 63 C141 63 158 83 158 112 L156 138 Q151 165 100 165 Q49 165 44 138 L42 112 C42 83 59 63 100 63Z" : "M100 63 C136 63 154 86 154 116 C154 149 133 165 100 165 C67 165 46 149 46 116 C46 86 64 63 100 63Z"} fill={shell} stroke={metal} strokeOpacity=".18" strokeWidth="1.5" />
      <path d="M59 129 Q67 151 89 157" fill="none" stroke={metal} strokeOpacity=".15" strokeWidth="5" strokeLinecap="round" />
      <path d="M67 83 Q79 70 100 71" fill="none" stroke="white" strokeOpacity=".45" strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="44" cy="136" rx="10" ry="15" fill={shell} transform="rotate(-28 44 136)" />
      <ellipse cx="158" cy="117" rx="10" ry="16" fill={shell} transform="rotate(30 158 117)" />
      <path d="M42 128 L48 132 M154 123 L160 119" stroke={metal} strokeWidth="2" strokeLinecap="round" opacity=".5" />
      <rect x="61" y="88" width="78" height="51" rx={glyph === "bear" ? 18 : 22} fill={`url(#${visor})`} />
      <ellipse cx="89" cy="96" rx="20" ry="5" fill="white" opacity=".07" />
      <ellipse cx="84" cy="109" rx="5" ry="8" fill={light} /><ellipse cx="116" cy="109" rx="5" ry="8" fill={light} />
      <circle cx="82" cy="106" r="1.5" fill="white" /><circle cx="114" cy="106" r="1.5" fill="white" />
      <path d="M94 123 Q100 130 106 123" fill="none" stroke={light} strokeWidth="2.5" strokeLinecap="round" />
      <ellipse cx="73" cy="121" rx="4" ry="2" fill="#fa98ba" opacity=".7" /><ellipse cx="127" cy="121" rx="4" ry="2" fill="#fa98ba" opacity=".7" />
      {glyph === "cat" ? <path d="M68 111 L74 113 M126 113 L132 111" stroke={light} strokeWidth="1.5" strokeLinecap="round" opacity=".5" /> : null}
      <rect x="90" y="145" width="20" height="13" rx="4" fill={metal} />
      <path d="M96 149 L104 149 L104 154 L96 154Z" fill="none" stroke={light} strokeWidth="1.2" />
      <path d="M86 148 L88 148 M86 155 L88 155 M112 148 L114 148 M112 155 L114 155" stroke={metal} strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="78" cy="150" r="2" fill={light} /><circle cx="122" cy="150" r="2" fill={light} />
    </svg>
  );
}
