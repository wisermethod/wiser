import { createServer } from 'node:http';
import { extname } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

export const launchOptions = {
  headless: true,
  // Use a dead local proxy for requests outside loopback, even if the shell has a proxy configured.
  proxy: { server: 'http://127.0.0.1:9', bypass: '127.0.0.1' },
  args: [
    '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
    '--force-webrtc-ip-handling-policy=disable_non_proxied_udp',
  ],
};

export function hostPage(fragment) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Scene render</title>
<style>body { margin: 0; } #scene-render-spacer { height: 100vh; }</style>
<link rel="stylesheet" href="/scene.css">
<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
<script type="module" src="/scene.js"></script>
</head>
<body>
${fragment}
<div id="scene-render-spacer" aria-hidden="true"></div>
</body>
</html>
`;
}

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp',
};

async function serve(files, readThreeAsset) {
  const server = createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
      const content = files.get(pathname) ?? await readThreeAsset(pathname);
      if (content === undefined) {
        response.writeHead(404).end();
        return;
      }
      response.writeHead(200, {
        'content-type': types[extname(pathname || '/')] ?? (pathname === '/'
          ? types['.html'] : 'application/octet-stream'),
        'x-content-type-options': 'nosniff',
      }).end(content);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return server;
}

async function settle(page) {
  const deadline = performance.now() + 6000;
  let previous;
  let attempts = 0;
  do {
    let screenshot;
    try {
      screenshot = await page.screenshot({ timeout: Math.max(1, Math.floor(deadline - performance.now())) });
    } catch (error) {
      if (error.name === 'TimeoutError' && previous) break;
      throw error;
    }
    attempts++;
    if (previous?.equals(screenshot)) return { screenshot, settled: true, attempts };
    previous = screenshot;
    if (performance.now() + 300 >= deadline) break;
    await delay(300);
  } while (performance.now() < deadline);
  return { screenshot: previous, settled: false, attempts };
}

async function isolateLayer(page, layer) {
  const canvas = '[data-scene] [data-scene-canvas]';
  const still = '[data-scene] [data-scene-still]';
  const [show, hide] = layer === 'canvas' ? [canvas, still] : [still, canvas];
  const hiddenDisplay = await page.locator(show).evaluate(element => getComputedStyle(element).display === 'none');
  // Preserve the layout of the hidden layer so it can still serve as the comparison rectangle.
  const specificity = ':is(#scene-render-layer-override, *)'.repeat(4);
  await page.addStyleTag({ content: `
    ${hide}${specificity} { opacity: 0 !important; visibility: hidden !important; }
    ${show}${specificity} { opacity: 1 !important; visibility: visible !important;
      ${hiddenDisplay ? 'display: revert !important;' : ''} }
  ` });
}

async function capture(browser, origin, job, options) {
  const { viewport, state, layer } = job;
  const page = await browser.newPage({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: 1,
    reducedMotion: options.reducedMotion ? 'reduce' : 'no-preference',
    javaScriptEnabled: !options.noJavaScript,
    serviceWorkers: 'block',
    acceptDownloads: false,
  });
  const diagnostics = { pageErrors: [], consoleErrors: [], otherOriginRequests: [] };
  try {
    page.on('pageerror', error => diagnostics.pageErrors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error') diagnostics.consoleErrors.push(message.text());
    });
    const context = page.context();
    await context.route('**/*', route => {
      const url = route.request().url();
      if (new URL(url).origin === origin) return route.continue();
      diagnostics.otherOriginRequests.push(url);
      return route.abort('blockedbyclient');
    });
    await context.routeWebSocket('**/*', socket => {
      if (new URL(socket.url()).origin !== origin.replace('http:', 'ws:')) {
        diagnostics.otherOriginRequests.push(socket.url());
      }
      return socket.close();
    });
    await page.goto(origin + '/', { waitUntil: 'load', timeout: 15000 });
    await page.evaluate(() => document.fonts.ready.then(() => null));
    if (layer) await isolateLayer(page, layer);
    const targetScrollY = await page.evaluate(({ fraction, roundUp }) => {
      const root = document.querySelector('[data-scene]').getBoundingClientRect();
      const distance = root.height - innerHeight;
      const target = fraction === null || distance <= 0 ? 0 :
        Math.max(0, root.top + scrollY + fraction * distance);
      const wholePixel = roundUp ? Math.ceil(target) : Math.round(target);
      scrollTo({ top: wholePixel, behavior: 'instant' });
      return wholePixel;
    }, state);

    const { screenshot, ...settling } = await settle(page);
    const frame = await page.evaluate(() => {
      const root = document.querySelector('[data-scene]');
      const canvas = root.querySelector('[data-scene-canvas]');
      const still = root.querySelector('[data-scene-still]');
      const rect = element => {
        if (!element) return null;
        const { x, y, width, height } = element.getBoundingClientRect();
        return { x, y, width, height };
      };
      const rootRect = rect(root);
      const distance = rootRect.height - innerHeight;
      return {
        scrollY, progress: distance <= 0 ? 1 : Math.min(1, Math.max(0, -rootRect.y / distance)),
        motion: root.hasAttribute('data-scene-motion'),
        rootRect, canvasRect: rect(canvas), stillRect: rect(still),
        stillOpacity: still ? Number(getComputedStyle(still).opacity) : null,
        canvasOpacity: canvas ? Number(getComputedStyle(canvas).opacity) : null,
      };
    });
    return { screenshot, shot: {
      viewport: viewport.size, state: state.label, run: job.run, ...(layer ? { layer } : {}),
      targetScrollY, ...settling, ...frame, ...diagnostics,
    } };
  } finally {
    await page.context().close();
  }
}

export async function shoot(runtime, { files, readThreeAsset, groups, options, save }) {
  const server = await serve(files, readThreeAsset);
  const origin = `http://127.0.0.1:${server.address().port}`;
  const args = options.noWebGL
    ? [...launchOptions.args, '--disable-webgl', '--disable-webgl2', '--disable-3d-apis']
    : launchOptions.args;
  try {
    for (const jobs of groups) {
      const browser = await runtime.launch({ ...launchOptions, args });
      try {
        for (const job of jobs) {
          const { shot, screenshot } = await capture(browser, origin, job, options);
          await save(job, shot, screenshot);
        }
      } finally {
        await browser.close();
      }
    }
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
}
