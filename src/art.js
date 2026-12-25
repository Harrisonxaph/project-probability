const gradient = (id, colors) =>
  `<linearGradient id="${id}" x2=".7" y2="1">${colors
    .split(" ")
    .map(
      (c, i, a) => `<stop offset="${i / (a.length - 1)}" stop-color="#${c}"/>`,
    )
    .join("")}</linearGradient>`;
export function coin(tails) {
  const face = tails
    ? '<path d="M75 66H145V85H121V146H99V85H75Z"/>'
    : '<path d="M110 56 125 89 162 93 135 119 142 155 110 137 78 155 85 119 58 93 95 89Z"/>';
  return `<svg viewBox="0 0 220 220" role="img" aria-label="Gold coin, ${tails ? "T for tails" : "star for heads"}"><defs>
${gradient("rim", "fff4ac ffbc39 b45b0a ffea82 f89817")}
${gradient("gold", "ffed92 ffbf36 f68b10 ffc346")}
${gradient("light", "ffffff fff8af ffd350 ffe882")}
</defs><g transform="rotate(-14 110 110) scale(.96 1)">
<circle cx="116" cy="116" r="98" fill="#ab5109" stroke="#ed9721" stroke-width="3"/>
<circle cx="116" cy="116" r="96" fill="none" stroke="#ffbf40" stroke-dasharray="2 5" stroke-width="6"/>
<circle cx="110" cy="106" r="98" fill="url(#rim)" stroke="url(#light)" stroke-width="3"/>
<circle cx="110" cy="106" r="86" fill="url(#gold)" stroke="#b56913" stroke-width="4"/>
<circle cx="110" cy="108" r="85" stroke="#ffdf69" fill="none" stroke-width="3"/>
<circle cx="110" cy="106" r="75" stroke="url(#light)" fill="none" stroke-dasharray="1 8.06" stroke-linecap="round" stroke-width="4"/>
<g fill="#c37110" stroke="#be6709" stroke-linejoin="round" stroke-width="5" transform="translate(1 5)">${face}</g><g fill="url(#light)" stroke="#ffef94" stroke-width="3" stroke-linejoin="round">${face}</g></g></svg>`;
}
export function die(n) {
  return `<svg viewBox="0 0 200 200" role="img" aria-label="Die showing ${n}"><defs>${gradient("cube", "cebfff 9774ff 6033c6")}</defs><g transform="rotate(10 100 100)"><rect x="23" y="28" width="160" height="160" rx="32" fill="#422387"/><rect x="20" y="14" width="160" height="160" rx="32" fill="url(#cube)" stroke="#dfd2ff" stroke-width="3"/>${[
    "",
    "4",
    "08",
    "048",
    "0268",
    "02468",
    "023568",
  ][n]
    .split("")
    .map(
      (p) =>
        `<circle cx="${58 + (p % 3) * 42}" cy="${52 + Math.floor(p / 3) * 42}" r="13" fill="white"/>`,
    )
    .join("")}</g></svg>`;
}
