// Deterministic contours keep the illustration compact at any resolution.
export function landscape() {
  let seed = 72;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const layers = [
    [145, 110, 105, 86, 99, 59, 74, 40, 64, 34, 49],
    [170, 155, 128, 124, 90, 115, 94, 77, 99, 76, 56],
    [196, 153, 170, 146, 125, 147, 124, 112, 98, 111, 85],
    [209, 190, 172, 184, 160, 167, 151, 151, 127, 106, 99],
    [225, 209, 200, 202, 188, 182, 177, 164, 158, 139, 127],
  ];
  return `<svg class="art" viewBox="0 0 600 220" preserveAspectRatio="none" aria-hidden="true">
 <circle cx="394" cy="81" r="47" fill="#fff5df"/>
 <g fill="none" stroke="#615997" stroke-width="1.6"><path d="M251 63q6 -2 10 3q2 -6 8 -6M285 45q5 -1 8 3q2 -5 7 -5M282 77q4 -1 6 2q2 -4 6 -4"/></g>
 ${layers
   .map((ys, i) => {
     let points = "",
       trees = "";
     for (let x = 0; x < 600; x += 2) {
       const j = Math.floor(x / 60),
         y =
           ys[j] +
           ((ys[j + 1] - ys[j]) * (x % 60)) / 60 +
           Math.sin(x / 9 + i) * 2 +
           random() * 3;
       points += x + "," + y.toFixed(1) + " ";
       if (i >= 2 && random() < 0.46) {
         const h =
           (random() ** 3 + 0.18) * (i - 1) * (4 + Math.max(0, x - 390) / 16);
         trees += `<path transform="translate(${x} ${y.toFixed(1)}) scale(${(h / 50).toFixed(3)})" d="M0 -50L-7 -30L-4 -31L-10 -16L-6 -18L-13 4H13L6 -18L10 -16L4 -31L7 -30Z"/>`;
       }
     }
     return `<g fill="${["#ccc4ee", "#b4afe5", "#928ed5", "#716dc0", "#504b98"][i]}"><polygon points="0,220 ${points}600,${ys.at(-1)} 600,220"/>${trees}</g>`;
   })
   .join("")}</svg>`;
}
