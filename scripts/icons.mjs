/**
 * Gera os ícones do aplicativo e as telas de abertura do iPhone a partir de um único desenho.
 * Rode com `npm run icons` sempre que mudar a arte ou as cores abaixo.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const INK = '#140f0c';
const PAPER = '#ffc92e';
const NIGHT = '#10262b';

/** O mascote de perfil, em um quadro de 0 a 512. `scale` afasta das bordas no ícone recortável. */
const mascot = (scale, dx, dy) => `
  <g transform="translate(${dx} ${dy}) scale(${scale})" stroke-linejoin="round">
    <path fill="${INK}" d="M150 30 L142 6 L126 22 L112 0 L98 18 L78 2 L70 24 L46 16 L46 40 L20 42 L32 62 L8 76 L26 90 L6 110 L26 118 L14 140 L36 142 L34 164 L56 158 L70 60Z"/>
    <path fill="#fff8ea" stroke="${INK}" stroke-width="8" d="M154 30 C164 46 166 62 163 78 L160 122 L166 132 L160 139 L168 147 L159 155 C164 172 158 190 138 198 L112 202 L116 240 L46 240 L52 188 C34 168 30 138 34 108 C38 62 70 26 112 20 C130 18 146 20 154 30Z"/>
    <path fill="${INK}" d="M74 98 C86 88 98 98 94 112 C92 122 82 128 76 120 C82 118 86 112 84 106 C82 102 78 100 74 104Z M108 74 C124 62 144 64 158 77 L155 83 C142 75 128 73 111 81Z M116 90 L156 88 C154 108 124 110 116 90Z M166 142 C150 150 134 148 121 134 L115 139 C127 158 148 161 162 152Z"/>
    <path fill="#fff8ea" stroke="${INK}" stroke-width="8" d="M160 92 L268 100 L274 108 L268 116 L158 124Z"/>
    <path fill="${INK}" d="M238 100 C239 90 243 83 249 78 L253 81 C248 86 245 93 243 101Z M250 80 C253 62 270 55 285 60 C282 75 265 85 250 80Z"/>
  </g>`;

const svg = ({ bg = PAPER, scale = 1.62, dx = 38, dy = 62, round = 0 } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><clipPath id="c"><rect width="512" height="512" rx="${round}"/></clipPath></defs><g clip-path="url(#c)"><rect width="512" height="512" fill="${bg}"/>${mascot(scale, dx, dy)}</g></svg>`;

mkdirSync('public/icons', { recursive: true });
mkdirSync('public/splash', { recursive: true });

// Fora da área segura (80% centrais) o Android pode recortar: a versão maskable é menor.
const plain = svg();
const maskable = svg({ scale: 1.2, dx: 88, dy: 112 });
writeFileSync('public/favicon.svg', svg({ round: 96 }));
const png = (source, size, file) => sharp(Buffer.from(source), { density: 300 }).resize(size, size).png({ compressionLevel: 9, palette: true }).toFile(file);
await Promise.all([
  png(plain, 192, 'public/icons/icon-192.png'),
  png(plain, 512, 'public/icons/icon-512.png'),
  png(maskable, 192, 'public/icons/maskable-192.png'),
  png(maskable, 512, 'public/icons/maskable-512.png'),
  png(svg({ scale: 1.5, dx: 48, dy: 76 }), 180, 'public/icons/apple-touch-icon.png'),
]);

/** Largura, altura e densidade das telas de iPhone em uso. */
const PHONES = [
  [320, 568, 2], [375, 667, 2], [414, 736, 3], [375, 812, 3], [414, 896, 2], [414, 896, 3], [390, 844, 3], [428, 926, 3],
  [393, 852, 3], [430, 932, 3], [402, 874, 3], [440, 956, 3], [420, 912, 3],
];
const links = [];
await Promise.all(PHONES.map(async ([w, h, dpr]) => {
  const file = `splash/iphone-${w}x${h}@${dpr}.png`;
  const side = Math.round(w * dpr * 0.6);
  const art = await sharp(Buffer.from(svg({ round: 96 })), { density: 300 }).resize(side, side).png().toBuffer();
  await sharp({ create: { width: w * dpr, height: h * dpr, channels: 3, background: NIGHT } }).composite([{ input: art }]).png({ compressionLevel: 9, palette: true }).toFile(`public/${file}`);
  links.push(`<link rel="apple-touch-startup-image" media="(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${dpr}) and (orientation: portrait)" href="./${file}" />`);
}));

const html = readFileSync('index.html', 'utf8');
writeFileSync('index.html', html.replace(/<!-- splash:inicio -->[\s\S]*<!-- splash:fim -->/, `<!-- splash:inicio -->\n    ${links.sort().join('\n    ')}\n    <!-- splash:fim -->`));
console.log(`Ícones e ${links.length} telas de abertura gerados.`);
