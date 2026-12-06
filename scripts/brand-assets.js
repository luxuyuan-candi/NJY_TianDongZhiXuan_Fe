// Original botanical illustration. Regenerate with: node scripts/brand-assets.js
const fs = require('node:fs')
const path = require('node:path')
const sharp = require('sharp')
let branches = ''
for (let i = 0; i < 15; i++) {
  const y = 90 + i * 19
  const spread = 42 + Math.sin(i / 14 * Math.PI) * 115
  branches += '<path d="M250 ' + (y + 68) + ' Q' + (250 - spread / 2) + ' ' + (y - 7) + ' ' + (250 - spread) + ' ' + (y - 5) + ' M250 ' + (y + 68) + ' Q' + (250 + spread / 2) + ' ' + (y - 16) + ' ' + (250 + spread) + ' ' + (y - 5) + '" fill="none" stroke="#99be89" stroke-width="2.5"/>'
  for (let j = 1; j < 9; j++) {
    for (const side of [-1, 1]) {
      const x = 250 + side * spread * j / 9
      const ly = y + 45 - j * 6
      branches += '<path d="M' + x + ' ' + ly + ' q' + (side * 13) + ' -31 ' + (side * 25) + ' -35 q-2 22 ' + (-side * 25) + ' 35" fill="' + (j % 3 ? '#b6d5a3' : '#e0e8bc') + '" opacity=".82"/>'
    }
  }
}
let roots = ''
for (let i = 0; i < 9; i++) {
 const x = 135 + i * 27
 const y = 420 + (i % 3) * 18
 const rot = (i - 4) * -9
 roots += '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ')"><path d="M0 -38 Q-13 5 -17 38 C-38 105 -32 174 -9 182 C21 183 38 113 22 53 Q8 12 0 -38Z" fill="url(#root)" stroke="#d7d3ac" stroke-width="1.2"/><path d="M-1 -15 Q-16 59 -10 149" stroke="#fff2ce" opacity=".7" stroke-width="2" fill="none"/><path d="M-9 182 Q-18 209 -11 231" fill="none" stroke="#ccc49d" stroke-width="1.4"/></g>'
}
const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="700" viewBox="0 0 500 700"><defs><linearGradient id="root" x1="0" x2="1"><stop stop-color="#d3c99d"/><stop offset=".45" stop-color="#f7e9bd"/><stop offset="1" stop-color="#b4b18c"/></linearGradient></defs><ellipse cx="250" cy="625" rx="188" ry="28" fill="#0d3929" opacity=".25"/><g transform="rotate(9 250 450)"><path d="M250 485 Q248 280 250 80" fill="none" stroke="#b2cc9b" stroke-width="4"/>' + branches + '<g fill="none" stroke="#adc48d" stroke-width="2"><path d="M250 465 Q178 477 135 440 M250 465 Q218 489 216 452 M250 465 Q299 477 351 438"/></g>' + roots + '</g></svg>'
sharp(Buffer.from(svg)).png().toFile(path.join(__dirname, '../assets/botanical.png')).then(() => console.log('Botanical illustration generated.'))
