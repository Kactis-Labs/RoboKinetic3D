import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = path.resolve(process.cwd(), '..');
const outDir = path.resolve(process.cwd(), 'public', 'web');
fs.mkdirSync(outDir, { recursive: true });

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const port = 5179;

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error('Vite server did not start in time');
}

async function run() {
  const viteProc = spawn(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['vite', '--port', String(port)], {
    cwd: rootDir,
    stdio: 'ignore',
    shell: true,
  });

  let browser;
  try {
    const url = `http://localhost:${port}/`;
    await waitForServer(url);

    browser = await puppeteer.launch({
      executablePath: edgePath,
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-webgl',
        '--ignore-gpu-blocklist',
      ],
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 810, deviceScaleFactor: 2 });

    // Pre-set light theme before loading
    await page.evaluateOnNewDocument(() => {
      localStorage.setItem('robokinetic_cad_theme', 'light');
    });

    await page.goto(url, { waitUntil: 'networkidle0' });
    await new Promise((r) => setTimeout(r, 1500));

    // 1. Capture Light Mode default/cartesian pose
    // Fill Cartesian X/Y/Z or click a preset / input to show active pose
    const numberInputs = await page.$$('input[type="number"]');
    if (numberInputs.length >= 3) {
      await numberInputs[0].click({ clickCount: 3 });
      await numberInputs[0].type('1.85');
      await numberInputs[1].click({ clickCount: 3 });
      await numberInputs[1].type('0.80');
      await numberInputs[2].click({ clickCount: 3 });
      await numberInputs[2].type('0.90');
    }
    const moveBtn = await page.evaluateHandle(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      return btns.find((b) => b.textContent && b.textContent.includes('Mover a Coordenada'));
    });
    if (moveBtn && moveBtn.asElement()) {
      await moveBtn.asElement().click();
      await new Promise((r) => setTimeout(r, 1800));
    }
    await page.screenshot({ path: path.join(outDir, 'web-light-overview.png') });

    // 2. Capture mid Pick & Place routine
    const pickBtn = await page.evaluateHandle(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      return btns.find((b) => b.textContent && (b.textContent.includes('Pick & Place') || b.textContent.includes('Ejecutar')));
    });
    if (pickBtn && pickBtn.asElement()) {
      await pickBtn.asElement().click();
      await new Promise((r) => setTimeout(r, 2400));
    }
    await page.screenshot({ path: path.join(outDir, 'web-light-pickplace.png') });

    // 3. Wait for Pick & Place carry phase & scroll sidebar down to show Torque + Math Report
    await new Promise((r) => setTimeout(r, 2200));
    await page.evaluate(() => {
      const asides = document.querySelectorAll('aside, .overflow-y-auto');
      asides.forEach((el) => {
        el.scrollTop = 260;
      });
    });
    await new Promise((r) => setTimeout(r, 400));
    await page.screenshot({ path: path.join(outDir, 'web-light-report.png') });

    console.log('Captured 3 Light Mode UI screenshots successfully.');
  } finally {
    if (browser) await browser.close();
    if (viteProc && viteProc.pid) {
      try {
        if (process.platform === 'win32') {
          spawn('taskkill', ['/pid', String(viteProc.pid), '/f', '/t'], { stdio: 'ignore' });
        } else {
          viteProc.kill('SIGTERM');
        }
      } catch {}
    }
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
