// اللوجو المعتمد مرسوم SVG في الكود: دائرة عنبرية وشمعة بخطوط رفيعة ولهب صغير
export const logoMark = (cls = '') => `
<svg class="${cls}" viewBox="0 0 150 150" role="img" aria-label="ضي DAI">
  <circle cx="75" cy="75" r="63" fill="none" stroke="#C98A2D" stroke-width="3"/>
  <g fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M75 32 C81.5 42.5 84.5 47.5 84.5 53.5 a9.5 9.5 0 1 1 -19 0 C65.5 47.5 68.5 42.5 75 32Z"/>
    <path d="M75 63 V57"/>
    <path d="M43 63 H107 V95 Q107 121 80 124.5 Q43 121 43 95 Z"/>
    <path d="M43 72 Q64 79 83 71.5 Q98 65.5 107 71" stroke-width="2.8"/>
    <path d="M43 76 Q72 72 88.5 89 Q101 103 89 121" stroke-width="2.8"/>
  </g>
</svg>`;
