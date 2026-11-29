// Master Gui: an original tortoise sensei, drawn as layered SVG.
// Round spectacles, a scarf in the exam's colour, and a bamboo staff with a paper lantern.
// Animation hooks are classes (gui-*) styled in assets/css/sensei.css.

let uid = 0;

/**
 * @param {object} o
 * @param {'full'|'head'} [o.variant] full body, or a head-and-shoulders crop for avatars
 * @param {string} [o.label] accessible label; omit for decorative use
 */
export function guiSVG({ variant = 'full', label = '' } = {}) {
  const id = `gui${++uid}`;
  const vb = variant === 'head' ? '48 16 128 128' : '0 0 240 300';
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true" focusable="false"';
  return `<svg class="gui gui-${variant}" viewBox="${vb}" ${a11y} xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="${id}-glow" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#ffd56b" stop-opacity=".85"/>
      <stop offset=".45" stop-color="#ffc247" stop-opacity=".35"/>
      <stop offset="1" stop-color="#ffb52e" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${id}-shell" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#c99a5e"/><stop offset="1" stop-color="#a5763f"/>
    </linearGradient>
    <linearGradient id="${id}-skin" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#a9bd93"/><stop offset=".6" stop-color="#9bb085"/><stop offset="1" stop-color="#859b70"/>
    </linearGradient>
    <linearGradient id="${id}-belly" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f1e2b8"/><stop offset="1" stop-color="#e2cb93"/>
    </linearGradient>
    <clipPath id="${id}-rim"><ellipse cx="112" cy="188" rx="67" ry="73"/></clipPath>
    <linearGradient id="${id}-paper" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#ffcf6e"/><stop offset=".5" stop-color="#ffe3a3"/><stop offset="1" stop-color="#f6b955"/>
    </linearGradient>
  </defs>

  <g class="gui-body">
    <ellipse class="gui-shadow" cx="112" cy="289" rx="70" ry="7" fill="#0f1d33" fill-opacity=".14"/>

    <!-- staff with lantern -->
    <g class="gui-staff">
      <rect x="185" y="66" width="9" height="224" rx="4.5" fill="#cdb46a"/>
      <rect x="185" y="66" width="3" height="224" rx="1.5" fill="#e2cd8c" opacity=".7"/>
      <g fill="#a68c45"><rect x="184" y="112" width="11" height="4" rx="2"/><rect x="184" y="162" width="11" height="4" rx="2"/><rect x="184" y="214" width="11" height="4" rx="2"/><rect x="184" y="258" width="11" height="4" rx="2"/></g>
      <path d="M189.5 68 C 190 52, 204 50, 210 58" fill="none" stroke="#a68c45" stroke-width="4" stroke-linecap="round"/>
      <g class="gui-lantern">
        <circle class="gui-glow" cx="210" cy="92" r="36" fill="url(#${id}-glow)"/>
        <line x1="210" y1="58" x2="210" y2="72" stroke="#6b4a2b" stroke-width="1.6"/>
        <rect x="201" y="70" width="18" height="5" rx="2" fill="#7a3a2c"/>
        <ellipse cx="210" cy="92" rx="14" ry="18" fill="url(#${id}-paper)"/>
        <path d="M204 76.5 Q 199 92 204 107.5 M210 74 V110 M216 76.5 Q 221 92 216 107.5" fill="none" stroke="#e09a3a" stroke-width="1.1" opacity=".7"/>
        <rect x="201" y="108" width="18" height="5" rx="2" fill="#7a3a2c"/>
        <path d="M210 113 v7" stroke="#7a3a2c" stroke-width="1.6" stroke-linecap="round"/>
      </g>
    </g>

    <!-- legs and feet -->
    <g class="gui-legs">
      <path d="M72 236 h30 v34 a15 11 0 0 1 -30 0 z" fill="url(#${id}-skin)"/>
      <path d="M122 236 h30 v34 a15 11 0 0 1 -30 0 z" fill="url(#${id}-skin)"/>
      <ellipse cx="86" cy="280" rx="20" ry="9" fill="#93a87c"/>
      <ellipse cx="138" cy="280" rx="20" ry="9" fill="#93a87c"/>
      <g fill="#f3ead2"><ellipse cx="74" cy="284" rx="3.4" ry="2.4"/><ellipse cx="83" cy="286" rx="3.4" ry="2.4"/><ellipse cx="92" cy="286" rx="3.4" ry="2.4"/><ellipse cx="132" cy="286" rx="3.4" ry="2.4"/><ellipse cx="141" cy="286" rx="3.4" ry="2.4"/><ellipse cx="150" cy="284" rx="3.4" ry="2.4"/></g>
    </g>

    <!-- shell (carapace rim around the belly plate) -->
    <g class="gui-shell">
      <ellipse cx="112" cy="188" rx="68" ry="74" fill="url(#${id}-shell)"/>
      <!-- marginal scutes: seams run from the belly plate out to the rim -->
      <path clip-path="url(#${id}-rim)" d="M66 150 L 52 140 M62 176 L 45 172 M62 202 L 44 204 M66 228 L 51 236 M78 248 L 68 258 M158 150 L 172 140 M162 176 L 179 172 M162 202 L 180 204 M158 228 L 173 236 M146 248 L 156 258 M86 128 L 78 118 M138 128 L 146 118" stroke="#86602f" stroke-width="2.2" stroke-linecap="round"/>
      <ellipse cx="112" cy="188" rx="68" ry="74" fill="none" stroke="#8a6236" stroke-width="2"/>
      <path d="M52 152 Q 47 188 54 222" fill="none" stroke="#e2bd85" stroke-width="3" stroke-linecap="round" opacity=".6"/>
    </g>

    <!-- belly plate -->
    <g class="gui-belly">
      <path d="M112 132 C 146 132, 160 160, 158 196 C 156 234, 136 254, 112 254 C 88 254, 68 234, 66 196 C 64 160, 78 132, 112 132 Z" fill="url(#${id}-belly)"/>
      <path d="M112 134 V252 M74 168 Q 112 178 150 168 M68 204 Q 112 214 156 204 M76 236 Q 112 244 148 236" fill="none" stroke="#c9ab6c" stroke-width="2" stroke-linecap="round"/>
    </g>

    <!-- arms -->
    <g class="gui-arms">
      <path d="M66 150 C 50 160, 44 190, 52 214 C 55 223, 66 222, 67 212 C 66 192, 70 172, 80 160 Z" fill="url(#${id}-skin)"/>
      <g fill="#93a87c"><ellipse cx="55" cy="217" rx="6" ry="5"/><ellipse cx="63" cy="219" rx="5" ry="4.4"/></g>
      <path d="M156 152 C 170 156, 182 168, 186 182 C 188 190, 180 194, 175 188 C 170 178, 160 170, 148 166 Z" fill="url(#${id}-skin)"/>
      <rect x="179" y="177" width="21" height="19" rx="9.5" fill="#9bb085"/>
      <path d="M182 183 h14 M182 189 h14" stroke="#7f956d" stroke-width="1.4" stroke-linecap="round"/>
    </g>

    <!-- neck -->
    <g class="gui-neck">
      <path d="M94 136 C 92 118, 96 100, 100 92 L 124 92 C 128 100, 132 118, 130 136 Z" fill="url(#${id}-skin)"/>
      <path d="M98 108 q 14 5 28 0 M97 118 q 15 5 30 0" fill="none" stroke="#7f956d" stroke-width="1.5" stroke-linecap="round" opacity=".8"/>
    </g>

    <!-- scarf -->
    <g class="gui-scarf">
      <path d="M84 128 C 98 122, 126 122, 140 128 C 144 134, 142 142, 136 146 C 120 151, 104 151, 88 146 C 82 142, 80 134, 84 128 Z" fill="var(--gui-scarf, #e8590c)"/>
      <path d="M90 140 C 84 152, 82 166, 86 182 L 100 178 C 97 166, 98 154, 102 146 Z" fill="var(--gui-scarf, #e8590c)"/>
      <path d="M86 182 l3 6 M92 180 l2 7 M98 178 l2 7" stroke="var(--gui-scarf, #e8590c)" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M88 132 C 104 128, 120 128, 136 132" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M90 140 C 86 150, 85 160, 86 170" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="3" stroke-linecap="round"/>
    </g>

    <!-- head -->
    <g class="gui-head">
      <path d="M78 72 C 76 48, 92 36, 112 36 C 132 36, 148 48, 146 72 C 145 90, 132 102, 112 102 C 92 102, 79 90, 78 72 Z" fill="url(#${id}-skin)"/>
      <path d="M84 80 C 90 96, 104 100, 112 100" fill="none" stroke="#7f956d" stroke-width="1.4" opacity=".6"/>
      <g fill="#86a070" opacity=".55"><circle cx="100" cy="44" r="2.6"/><circle cx="108" cy="41" r="1.8"/><circle cx="124" cy="45" r="2.2"/><circle cx="117" cy="40" r="1.5"/></g>
      <path d="M102 50 q 10 -4 20 0 M104 55 q 8 -3 16 0" fill="none" stroke="#7f956d" stroke-width="1.4" stroke-linecap="round" opacity=".85"/>
      <ellipse cx="91" cy="80" rx="6" ry="3.6" fill="#ff9e7a" opacity=".28"/>
      <ellipse cx="133" cy="80" rx="6" ry="3.6" fill="#ff9e7a" opacity=".28"/>
      <!-- eyes with heavy, kind lids -->
      <g class="gui-eyes">
        <ellipse cx="99" cy="67" rx="3.6" ry="3.2" fill="#1b2619"/>
        <ellipse cx="125" cy="67" rx="3.6" ry="3.2" fill="#1b2619"/>
        <circle cx="100.2" cy="66" r="1" fill="#fff"/><circle cx="126.2" cy="66" r="1" fill="#fff"/>
      </g>
      <g class="gui-lids" fill="#a3b78d">
        <path d="M94.6 66.8 a4.6 4.4 0 0 1 9 0 z"/>
        <path d="M120.6 66.8 a4.6 4.4 0 0 1 9 0 z"/>
      </g>
      <path d="M93.8 70.6 q 5.2 2.6 10.4 0 M119.8 70.6 q 5.2 2.6 10.4 0" fill="none" stroke="#7f956d" stroke-width="1.1" stroke-linecap="round"/>
      <!-- spectacles -->
      <g class="gui-specs" fill="none" stroke="#c9a23d" stroke-width="2.2">
        <circle cx="99" cy="67" r="9" fill="#fff" fill-opacity=".14"/>
        <circle cx="125" cy="67" r="9" fill="#fff" fill-opacity=".14"/>
        <path d="M108 66 q 4 -3 8 0"/>
        <path d="M90 65 L 80 62 M134 65 L 144 62" stroke-linecap="round"/>
        <path d="M93.5 62.5 q 2.4 -2 5 -2.2" stroke="#fff" stroke-opacity=".6" stroke-width="1.4" stroke-linecap="round"/>
      </g>
      <!-- snout and smile -->
      <g fill="#5f7350"><ellipse cx="108.5" cy="79" rx="1.3" ry="1"/><ellipse cx="115.5" cy="79" rx="1.3" ry="1"/></g>
      <path class="gui-mouth" d="M101 86 Q 112 93 123 86" fill="none" stroke="#4d5f40" stroke-width="2" stroke-linecap="round"/>
      <!-- long brows -->
      <g class="gui-brows" fill="none" stroke="#f5f2ea" stroke-linecap="round">
        <path d="M104 57 C 96 52, 86 53, 76 62" stroke-width="3.2"/>
        <path d="M102 59.5 C 94 57, 86 59, 79 67" stroke-width="1.6" opacity=".85"/>
        <path d="M120 57 C 128 52, 138 53, 148 62" stroke-width="3.2"/>
        <path d="M122 59.5 C 130 57, 138 59, 145 67" stroke-width="1.6" opacity=".85"/>
      </g>
      <!-- wispy beard -->
      <g class="gui-beard" fill="none" stroke="#f5f2ea" stroke-linecap="round">
        <path d="M108 96 C 106 106, 104 114, 100 122" stroke-width="2.4"/>
        <path d="M112 97 C 112 108, 111 118, 109 128" stroke-width="2.8"/>
        <path d="M116 96 C 118 106, 120 114, 123 121" stroke-width="2.2"/>
        <path d="M110 98 C 108 110, 106 117, 104 126" stroke-width="1.3" opacity=".8"/>
      </g>
    </g>
  </g>
</svg>`;
}
