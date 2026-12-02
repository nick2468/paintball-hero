// What James needs to add the game to his iPad home screen (SPEC 17.4): the icon and the
// web app manifest. The icon is drawn from simple shapes, like the models, in the game's
// own colours: a red flag on the grass and a blue paint splat.
// - src/offline/plugin.ts adds the manifest and the icon picture to the built game.
// - scripts/make-icons.ts turns the icon into the PNG files an iPad needs (npm run icons).

import { palette } from '../draw/palette';
import { teamColours } from '../settings';

export const manifestFile = 'manifest.webmanifest';
export const iconFile = 'icons/icon.svg';

/** The PNG sizes, in pixels across: 180 for the iPad home screen, the others for the manifest. */
export const pngSizes = [180, 192, 512] as const;
export const pngFile = (size: number) => `icons/icon-${size}.png`;

/** The icon, as an SVG picture 100 units across. */
export function iconSvg(): string {
  const splat = [
    [68, 60, 14],
    [83, 50, 4],
    [55, 76, 3.5],
    [85, 70, 3],
  ]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${teamColours.blue}"/>`)
    .join('');
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">',
    `<rect width="100" height="100" fill="${palette.sky}"/>`,
    `<rect y="72" width="100" height="28" fill="${palette.grass}"/>`,
    `<rect x="28" y="16" width="4" height="64" fill="${palette.woodDark}"/>`,
    `<polygon points="32,18 70,29 32,40" fill="${teamColours.red}"/>`,
    splat,
    '</svg>',
  ].join('');
}

/** The web app manifest: the name, the icons, and opening full screen, sideways. */
export function manifest(): string {
  const png = (size: number) => ({
    src: pngFile(size),
    sizes: `${size}x${size}`,
    type: 'image/png',
  });
  return JSON.stringify({
    name: 'Paintball Hero',
    short_name: 'Paintball Hero',
    start_url: './',
    scope: './',
    display: 'standalone',
    orientation: 'landscape',
    background_color: palette.sky,
    theme_color: palette.sky,
    icons: [png(192), png(512), { src: iconFile, sizes: 'any', type: 'image/svg+xml' }],
  });
}
