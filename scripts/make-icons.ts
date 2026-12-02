// Makes the PNG icons for the iPad home screen (SPEC 17.4) from the icon picture in
// src/offline/home-screen.ts. Run it with `npm run icons` after changing the icon, and
// commit the PNG files it makes in public/icons. It uses the test browser to draw them.

import { chromium } from '@playwright/test';
import { runnerImport } from 'vite';

const { module: homeScreen } = await runnerImport<typeof import('../src/offline/home-screen')>(
  './src/offline/home-screen.ts',
);

const browser = await chromium.launch();
const page = await browser.newPage();
for (const size of homeScreen.pngSizes) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>` +
      homeScreen.iconSvg(),
  );
  await page.screenshot({ path: `public/${homeScreen.pngFile(size)}` });
}
await browser.close();
