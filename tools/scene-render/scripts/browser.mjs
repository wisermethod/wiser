import { createServer } from 'node:http';
import { extname } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { defaultTreeAdapter, parse, parseFragment, serialize } from 'parse5';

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

const resources = `<link rel="stylesheet" href="/scene.css">
<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
<script type="module" src="/scene.js"></script>`;

export function hostPage(fragment, host) {
  if (host !== undefined) {
    const document = parse(host);
    const slots = [];
    const pending = [document];
    while (pending.length) {
      const node = pending.pop();
      if (node.attrs?.some(attribute => attribute.name === 'data-scene-slot')) slots.push(node);
      pending.push(...(node.childNodes ?? []));
    }
    if (slots.length !== 1 || slots[0].tagName !== 'div' ||
        slots[0].namespaceURI !== 'http://www.w3.org/1999/xhtml') {
      throw new Error('--host must contain exactly one <div data-scene-slot> element.');
    }
    const [slot] = slots;
    const parent = slot.parentNode;
    for (const node of [...parseFragment(parent, fragment).childNodes]) {
      defaultTreeAdapter.insertBefore(parent, node, slot);
    }
    defaultTreeAdapter.detachNode(slot);
    const html = document.childNodes.find(node => node.tagName === 'html');
    const head = html.childNodes.find(node => node.tagName === 'head');
    const [stylesheet, importMap, module] = parseFragment(head, resources).childNodes.filter(node => node.tagName);
    if (head.childNodes.length) {
      defaultTreeAdapter.insertBefore(head, importMap, head.childNodes[0]);
    } else defaultTreeAdapter.appendChild(head, importMap);
    defaultTreeAdapter.appendChild(head, stylesheet);
    defaultTreeAdapter.appendChild(head, module);
    return serialize(document);
  }
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Scene render</title>
<style>body { margin: 0; } #scene-render-spacer { height: 100vh; }</style>
${resources}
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

function readMotion() {
  const root = document.querySelector('[data-scene]');
  const still = root?.querySelector('[data-scene-still]');
  return {
    motion: root?.hasAttribute('data-scene-motion') ?? false,
    stillOpacity: still ? Number(getComputedStyle(still).opacity) : null,
  };
}

async function settle(page, stillMode, prepare) {
  const deadline = performance.now() + 6000;
  const ready = async () => {
    const { motion, stillOpacity } = await page.evaluate(readMotion);
    return stillMode ? !motion && stillOpacity === 1 : motion;
  };
  let previous;
  let last;
  let eligible = false;
  let attempts = 0;
  do {
    const before = await ready();
    if (prepare && (before || performance.now() + 650 >= deadline)) {
      await prepare();
      prepare = undefined;
    }
    let screenshot;
    try {
      screenshot = await page.screenshot({ timeout: Math.max(1, Math.floor(deadline - performance.now())) });
    } catch (error) {
      if (error.name === 'TimeoutError' && last) break;
      throw error;
    }
    attempts++;
    last = screenshot;
    eligible = before && await ready();
    if (eligible && previous?.equals(screenshot) && performance.now() <= deadline) {
      return { screenshot, settled: true, attempts };
    }
    previous = eligible ? screenshot : undefined;
    if (performance.now() + 300 >= deadline) break;
    await delay(300);
  } while (performance.now() < deadline);
  const settledReason = eligible ? 'screenshots did not stabilize within six seconds' :
    stillMode ? 'still did not reach opacity 1 with motion absent' : 'data-scene-motion was not set';
  return { screenshot: last, settled: false, attempts, settledReason };
}

async function isolateLayer(page, layer) {
  await page.evaluate(layer => {
    const root = document.querySelector('[data-scene]');
    const shown = root.querySelector('[data-scene-' + layer + ']');
    const hidden = root.querySelector(layer === 'canvas' ? '[data-scene-still]' : '[data-scene-canvas]');
    const force = (element, styles) => {
      for (const [property, value] of Object.entries(styles)) element.style.setProperty(property, value, 'important');
    };
    const motion = root.getAttribute('data-scene-motion');
    let display = getComputedStyle(shown).display;
    for (const node of [root, ...root.querySelectorAll('*')]) {
      if (node.style) force(node, { animation: 'none', transition: 'none' });
    }
    if (display === 'none' && motion !== null) {
      root.removeAttribute('data-scene-motion');
      display = getComputedStyle(shown).display;
      root.setAttribute('data-scene-motion', motion);
    }
    for (let node = shown; node; node = node.parentElement) {
      force(node, { opacity: '1', visibility: 'visible', 'content-visibility': 'visible' });
    }
    force(shown, { display });
    force(hidden, { opacity: '0', visibility: 'hidden' });
  }, layer);
}

function frameData() {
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
  const keepClearRects = Array.from(document.querySelectorAll('[data-scene-keep-clear]'))
    .filter(element => !root.contains(element)).map(rect);
  const overlapsKeepClear = keepClearRects.some(other =>
    Math.min(rootRect.x + rootRect.width, other.x + other.width) > Math.max(rootRect.x, other.x) &&
    Math.min(rootRect.y + rootRect.height, other.y + other.height) > Math.max(rootRect.y, other.y));
  return {
    scrollY, progress: distance <= 0 ? 1 : Math.min(1, Math.max(0, -rootRect.y / distance)),
    motion: root.hasAttribute('data-scene-motion'),
    rootRect, canvasRect: rect(canvas), stillRect: rect(still),
    stillOpacity: still ? Number(getComputedStyle(still).opacity) : null,
    canvasOpacity: canvas ? Number(getComputedStyle(canvas).opacity) : null,
    keepClearRects, overlapsKeepClear,
  };
}

function scrollToState(page, { fraction, roundUp }) {
  return page.evaluate(({ fraction, roundUp }) => {
    const root = document.querySelector('[data-scene]').getBoundingClientRect();
    const distance = root.height - innerHeight;
    const target = fraction === null || distance <= 0 ? 0 :
      Math.max(0, root.top + scrollY + fraction * distance);
    const wholePixel = roundUp ? Math.ceil(target) : Math.round(target);
    scrollTo({ top: wholePixel, behavior: 'instant' });
    return wholePixel;
  }, { fraction, roundUp });
}

async function withPage(browser, origin, viewport, options, run, init) {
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
    if (init) await init(page);
    await page.goto(origin + '/', { waitUntil: 'load', timeout: 15000 });
    await page.evaluate(() => document.fonts.ready.then(() => null));
    return await run(page, diagnostics);
  } finally {
    await page.context().close();
  }
}

function capture(browser, origin, job, options) {
  const { viewport, state, layer } = job;
  return withPage(browser, origin, viewport, options, async (page, diagnostics) => {
    const targetScrollY = await scrollToState(page, state);
    const stillMode = options.reducedMotion || options.noWebGL || options.noJavaScript;
    const { screenshot, ...settling } = await settle(page, stillMode, layer ? () => isolateLayer(page, layer) : undefined);
    const frame = await page.evaluate(frameData);
    return { screenshot, shot: {
      viewport: viewport.size, state: state.label, run: job.run, ...(layer ? { layer } : {}),
      targetScrollY, ...settling, ...frame, ...diagnostics,
    } };
  });
}

function observeLayoutShift() {
  let value = 0;
  const collect = entries => {
    const root = document.querySelector('[data-scene]');
    for (const entry of entries) {
      if (entry.sources.some(({ node }) => node && root?.contains(node))) value += entry.value;
    }
  };
  const observer = new PerformanceObserver(list => collect(list.getEntries()));
  observer.observe({ type: 'layout-shift', buffered: true });
  window.sceneRenderLayoutShift = () => {
    collect(observer.takeRecords());
    observer.disconnect();
    return value;
  };
}

function paint(page) {
  return page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function checkViewport(browser, origin, viewport) {
  const at = (fraction, run, init) => withPage(browser, origin, viewport, {}, async (page, diagnostics) => {
    await scrollToState(page, { fraction });
    const { settled, settledReason } = await settle(page, false);
    return { settled, ...(settledReason ? { settledReason } : {}), ...await run(page, diagnostics) };
  }, init);
  const contextLoss = await at(0.5, async (page, { pageErrors }) => {
    const contextLossEvent = await page.evaluate(async () => {
      const canvas = document.querySelector('[data-scene] [data-scene-canvas]');
      const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
      const extension = gl?.getExtension('WEBGL_lose_context');
      if (!extension) return 'unavailable';
      return new Promise(resolve => {
        const timeout = setTimeout(() => resolve('timed out'), 1000);
        canvas.addEventListener('webglcontextlost', () => {
          clearTimeout(timeout);
          resolve('dispatched');
        }, { once: true });
        extension.loseContext();
      });
    });
    await paint(page);
    return { contextLossEvent, ...await page.evaluate(readMotion), pageErrors };
  });
  const motionPreferenceChange = await at(0.5, async page => {
    const scrollHeight = () => document.documentElement.scrollHeight;
    const scrollHeightBefore = await page.evaluate(scrollHeight);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await paint(page);
    return { scrollHeightBefore, scrollHeightAfter: await page.evaluate(scrollHeight),
      ...await page.evaluate(readMotion) };
  });
  const keyboardPageStep = await at(null, async page => {
    const scroll = await page.evaluateHandle(() => {
      document.body.tabIndex = -1;
      document.body.focus({ preventScroll: true });
      return { done: new Promise(resolve => {
        const timeout = setTimeout(resolve, 750);
        document.addEventListener('scrollend', () => {
          clearTimeout(timeout);
          resolve();
        }, { once: true });
      }) };
    });
    await page.keyboard.press('PageDown');
    await scroll.evaluate(state => state.done);
    await scroll.dispose();
    const { progress, scrollY } = await page.evaluate(frameData);
    return { progress, scrollY };
  });
  const layoutShift = await at(null, async page => ({
    value: await page.evaluate(() => window.sceneRenderLayoutShift()),
  }), page => page.addInitScript(observeLayoutShift));
  return { viewport: viewport.size, contextLoss, motionPreferenceChange, keyboardPageStep, layoutShift };
}

export async function shoot(runtime, { files, readThreeAsset, groups, options, save, checkSizes }) {
  const server = await serve(files, readThreeAsset);
  const origin = `http://127.0.0.1:${server.address().port}`;
  const args = options.noWebGL
    ? [...launchOptions.args, '--disable-webgl', '--disable-webgl2', '--disable-3d-apis']
    : launchOptions.args;
  try {
    if (checkSizes) {
      const browser = await runtime.launch({ ...launchOptions, args });
      try {
        const checks = [];
        for (const viewport of checkSizes) checks.push(await checkViewport(browser, origin, viewport));
        return checks;
      } finally {
        await browser.close();
      }
    }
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
