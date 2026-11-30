import { createServer } from 'node:http';
import { extname } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { PNG } from 'pngjs';
import { comparePixels, pixelRegion } from './pixels.mjs';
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

function findCopy(node) {
  if (node.attrs?.some(attribute => attribute.name === 'data-scene-copy')) return node;
  for (const child of node.childNodes ?? []) {
    const copy = findCopy(child);
    if (copy) return copy;
  }
}

export function hostPage(fragment, host) {
  if (host !== undefined) {
    function findSlot(scriptingEnabled) {
      const document = parse(host, { scriptingEnabled, sourceCodeLocationInfo: true });
      const slots = [];
      const pending = [{ node: document, inTemplate: false }];
      while (pending.length) {
        const { node, inTemplate } = pending.pop();
        if (node.attrs?.some(attribute => attribute.name === 'data-scene-slot')) {
          slots.push({ node, inTemplate });
        }
        for (const child of node.childNodes ?? []) pending.push({ node: child, inTemplate });
        if (node.content) pending.push({ node: node.content, inTemplate: true });
      }
      const [slot] = slots;
      if (slots.length !== 1 || slot.inTemplate || slot.node.tagName !== 'div' ||
          slot.node.namespaceURI !== 'http://www.w3.org/1999/xhtml') {
        throw new Error('--host must contain exactly one <div data-scene-slot> outside template contents in both scripting modes.');
      }
      return { document, slot: slot.node };
    }
    const { document, slot } = findSlot(true);
    if (slot.sourceCodeLocation?.startOffset !== findSlot(false).slot.sourceCodeLocation?.startOffset) {
      throw new Error('--host must contain exactly one <div data-scene-slot> in the same location in both scripting modes.');
    }
    const parent = slot.parentNode;
    const scene = parseFragment(parent, fragment);
    const copy = findCopy(scene);
    const children = [...slot.childNodes];
    const filled = children.some(node => node.tagName ||
      (node.nodeName === '#text' && /[^\t\n\f\r ]/.test(node.value)));
    if (!copy && filled) {
      throw new Error('--host has copy in [data-scene-slot], but the bundle has no [data-scene-copy]. Run node scripts/scene-render.js help.');
    }
    if (copy) {
      for (const child of [...copy.childNodes]) defaultTreeAdapter.detachNode(child);
      for (const child of children) {
        defaultTreeAdapter.detachNode(child);
        defaultTreeAdapter.appendChild(copy, child);
      }
    }
    for (const node of [...scene.childNodes]) {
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
    return { page: serialize(document), ...(copy ? { copyFilled: filled } : {}) };
  }
  return { page: `<!doctype html>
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
` };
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

function watchMotionFrames() {
  let generation = 0;
  let frames = 0;
  const observer = new MutationObserver(records => {
    const root = document.querySelector('[data-scene]');
    if (!root || !records.some(record => (record.type === 'attributes' && record.target === root) || (record.type === 'childList' &&
        [...record.addedNodes].some(node => node.contains(root))))) return;
    const current = ++generation;
    frames = 0;
    if (!root.hasAttribute('data-scene-motion')) return;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (current === generation) frames = 2;
      });
    });
  });
  observer.observe(document, { subtree: true, childList: true, attributes: true,
    attributeFilter: ['data-scene-motion'] });
  window.sceneRenderMotionFrames = () => ({ generation, frames });
}

function readMotion() {
  const root = document.querySelector('[data-scene]');
  const still = root?.querySelector('[data-scene-still]');
  return {
    motion: root?.hasAttribute('data-scene-motion') ?? false,
    stillOpacity: still ? Number(getComputedStyle(still).opacity) : null,
  };
}

function readiness() {
  const root = document.querySelector('[data-scene]');
  const still = root?.querySelector('[data-scene-still]');
  const style = still && getComputedStyle(still);
  const { x, y, width, height } = root?.getBoundingClientRect() ?? {};
  return {
    motion: root?.hasAttribute('data-scene-motion') ?? false,
    ...window.sceneRenderMotionFrames?.(),
    canvasDrawn: window.sceneRenderCanvasDraws?.drawn(),
    stillVisible: Boolean(style && style.visibility === 'visible' && style.display !== 'none' &&
      style.contentVisibility !== 'hidden' && Number(style.opacity) > 0 &&
      still.checkVisibility({ opacityProperty: true, visibilityProperty: true })),
    rect: root ? { x, y, width, height } : null,
  };
}

function cropScreenshot(screenshot, rect) {
  const image = PNG.sync.read(screenshot);
  const { x, y, width, height } = pixelRegion(rect, image.width, image.height);
  if (!width || !height) return;
  const pixels = Buffer.alloc(width * height * 4);
  for (let row = 0; row < height; row++) {
    const offset = ((y + row) * image.width + x) * 4;
    image.data.copy(pixels, row * width * 4, offset, offset + width * 4);
  }
  return { width, height, pixels };
}

async function settle(page, stillMode, prepare) {
  const deadline = performance.now() + 6000;
  let previous;
  let last;
  let eligible = false;
  let attempts = 0;
  let canvasDrawn;
  do {
    let before = await page.evaluate(readiness);
    if (prepare && (before.motion || performance.now() + 650 >= deadline)) {
      await prepare();
      prepare = undefined;
      before = await page.evaluate(readiness);
    }
    try {
      last = await page.screenshot({ timeout: Math.max(1, Math.floor(deadline - performance.now())) });
    } catch (error) {
      if (error.name === 'TimeoutError' && last) break;
      throw error;
    }
    attempts++;
    const after = await page.evaluate(readiness);
    canvasDrawn = before.canvasDrawn && after.canvasDrawn;
    eligible = stillMode
      ? !before.motion && before.stillVisible && !after.motion && after.stillVisible
      : before.motion && after.motion && before.frames >= 2 && before.generation === after.generation;
    const crop = !stillMode && eligible && after.rect && cropScreenshot(last, after.rect);
    if (performance.now() <= deadline && (stillMode ? eligible :
      crop && previous?.generation === after.generation && previous.width === crop.width &&
      previous.height === crop.height && previous.pixels.equals(crop.pixels))) {
      return { screenshot: last, settled: true, attempts, canvasDrawn };
    }
    previous = crop ? { ...crop, generation: after.generation } : undefined;
    if (performance.now() + 300 >= deadline) break;
    await delay(300);
  } while (performance.now() < deadline);
  const settledReason = stillMode ? 'still was not visible with motion absent' : eligible ?
    'root screenshots did not stabilize within six seconds' :
    'data-scene-motion was not ready for two animation frames';
  return { screenshot: last, settled: false, attempts, settledReason, canvasDrawn };
}

function watchCanvasDraws() {
  const draws = new WeakMap();
  const canvas = () => document.querySelector('[data-scene] [data-scene-canvas]');
  const hasBox = element => Boolean(element?.checkVisibility({ contentVisibilityAuto: true }) &&
    getComputedStyle(element).contentVisibility !== 'hidden');
  const drawn = () => {
    const element = canvas();
    const size = draws.get(element);
    return Boolean(size && element.width === size.width && element.height === size.height && hasBox(element));
  };
  const prototype = WebGL2RenderingContext.prototype;
  const writesColour = {
    clear: (gl, [mask]) => mask & gl.COLOR_BUFFER_BIT,
    clearBufferfv: (gl, [buffer]) => buffer === gl.COLOR,
    blitFramebuffer: (gl, args) => args[8] & gl.COLOR_BUFFER_BIT,
    drawArrays: (gl, args) => args[2] > 0,
    drawElements: (gl, args) => args[1] > 0,
    drawArraysInstanced: (gl, args) => args[2] > 0 && args[3] > 0,
    drawElementsInstanced: (gl, args) => args[1] > 0 && args[4] > 0,
    drawRangeElements: (gl, args) => args[3] > 0,
  };
  for (const [method, writes] of Object.entries(writesColour)) {
    const original = prototype[method];
    prototype[method] = function (...args) {
      const result = original.apply(this, args);
      const element = this.canvas;
      if (element instanceof HTMLCanvasElement && element.matches('[data-scene-canvas]') &&
          element.width && element.height && writes(this, args) && !this.isContextLost() &&
          this.getParameter(this.DRAW_FRAMEBUFFER_BINDING) === null && hasBox(element)) {
        draws.set(element, { width: element.width, height: element.height });
      }
      return result;
    };
  }
  window.sceneRenderCanvasDraws = { drawn, hasBox, forget: element => draws.delete(element) };
}

async function isolateLayer(page, layer) {
  const boxWasSkipped = await page.evaluate(layer => {
    const root = document.querySelector('[data-scene]');
    const shown = root.querySelector('[data-scene-' + layer + ']');
    const draws = window.sceneRenderCanvasDraws;
    const skippedBeforeFreeze = draws && !draws.hasBox(shown);
    const force = (element, styles) => {
      for (const [property, value] of Object.entries(styles)) element.style.setProperty(property, value, 'important');
    };
    for (const node of [root, ...root.querySelectorAll('*')]) {
      if (node.style) force(node, { animation: 'none', transition: 'none' });
    }
    const skipped = Boolean(draws && (skippedBeforeFreeze || !draws.hasBox(shown)));
    if (skipped) draws.forget(shown);
    const hiddenAncestors = [];
    for (let node = shown; node; node = node.parentElement) {
      if (getComputedStyle(node).display === 'none') hiddenAncestors.push(node);
      force(node, { opacity: '1', visibility: 'visible', 'content-visibility': 'visible',
        'clip-path': 'none', filter: 'none', transform: 'none' });
      if (node !== root && root.contains(node)) {
        for (const sibling of node.parentElement.children) {
          if (sibling !== node) force(sibling, { opacity: '0', visibility: 'hidden' });
        }
      }
    }
    if (hiddenAncestors.length) {
      const motion = root.getAttribute('data-scene-motion');
      root.removeAttribute('data-scene-motion');
      const displays = hiddenAncestors.map(node => getComputedStyle(node).display);
      if (motion !== null) root.setAttribute('data-scene-motion', motion);
      hiddenAncestors.forEach((node, index) => {
        force(node, { display: displays[index] === 'none' ? 'block' : displays[index] });
      });
    }
    const style = document.createElement('style');
    style.textContent = `@layer scene-render-handoff {
      [data-scene]::before, [data-scene]::after { display: none !important; }
    }`;
    document.head.prepend(style);
    return skipped;
  }, layer);
  if (boxWasSkipped) {
    const scroller = await page.evaluateHandle(frameData, { getScroller: true });
    try {
      await scroller.evaluate(element => {
        const documentScroll = element === document.scrollingElement;
        const target = documentScroll ? document : element;
        // Match the native scroll target without moving the scene away from the requested pose.
        target.dispatchEvent(new Event('scroll', { bubbles: documentScroll }));
      });
    } finally {
      await scroller.dispose();
    }
  }
  return boxWasSkipped;
}

function frameData({ seek, getScroller = false, measureCopy = false } = {}) {
  const root = document.querySelector('[data-scene]');
  const canvas = root.querySelector('[data-scene-canvas]');
  const still = root.querySelector('[data-scene-still]');
  const rect = element => {
    if (!element) return null;
    const { x, y, width, height } = element.getBoundingClientRect();
    return { x, y, width, height };
  };
  let scroller = document.scrollingElement;
  for (let node = root.parentElement; node && node !== scroller; node = node.parentElement) {
    if (/^(auto|scroll|hidden|overlay)$/.test(getComputedStyle(node).overflowY) &&
        node.scrollHeight > node.clientHeight) {
      scroller = node;
      break;
    }
  }
  if (getScroller) return scroller;
  const rootRect = rect(root);
  const distance = rootRect.height - innerHeight;
  const scrollY = scroller.scrollTop;
  if (seek) {
    const { fraction, roundUp } = seek;
    const target = fraction === null || distance <= 0 ? 0 :
      Math.max(0, rootRect.y + scrollY + fraction * distance);
    const wholePixel = roundUp ? Math.ceil(target) : Math.round(target);
    scroller.scrollTo({ top: wholePixel, behavior: 'instant' });
    return wholePixel;
  }
  const keepClearRects = Array.from(document.querySelectorAll('[data-scene-keep-clear]'))
    .filter(element => !root.contains(element)).map(rect);
  const canvasRect = rect(canvas);
  const stillRect = rect(still);
  const painted = [rootRect];
  const isVisible = element => element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const isLayerVisible = element => Boolean(element &&
    (isVisible(element) || Array.from(element.querySelectorAll('*')).some(isVisible)));
  const layerVisibility = { canvas: isLayerVisible(canvas), still: isLayerVisible(still) };
  if (layerVisibility.canvas) painted.push(canvasRect);
  if (layerVisibility.still) painted.push(stillRect);
  const overlapsKeepClear = keepClearRects.some(other => painted.some(box =>
    Math.min(box.x + box.width, other.x + other.width) > Math.max(box.x, other.x) &&
    Math.min(box.y + box.height, other.y + other.height) > Math.max(box.y, other.y)));
  let copyRects;
  if (measureCopy) {
    const copy = root.querySelector('[data-scene-copy]');
    const clip = (value, limit) => Math.min(limit, Math.max(0, value));
    copyRects = Array.from(copy?.querySelectorAll('[data-scene-keep-clear]') ?? [], element => {
      const box = element.getBoundingClientRect();
      let { left, top, right, bottom } = box;
      // Ignore commas within computed color functions.
      const shadows = element.getClientRects().length ?
        getComputedStyle(element).boxShadow.split(/,(?![^()]*\))/) : [];
      for (const shadow of shadows) {
        if (/\binset\b/.test(shadow)) continue;
        const lengths = shadow.replace(/\([^()]*\)/g, '').match(/-?(?:\d*\.)?\d+px/g);
        if (!lengths) continue;
        const [dx, dy, blur = 0, spread = 0] = lengths.map(parseFloat);
        // Bound the blur at three standard deviations, each half the CSS blur radius.
        const extent = Math.ceil(1.5 * blur) + spread;
        left = Math.min(left, box.left + dx - extent);
        top = Math.min(top, box.top + dy - extent);
        right = Math.max(right, box.right + dx + extent);
        bottom = Math.max(bottom, box.bottom + dy + extent);
      }
      const x = clip(left, innerWidth);
      const y = clip(top, innerHeight);
      return { x, y, width: clip(right, innerWidth) - x, height: clip(bottom, innerHeight) - y };
    });
  }
  return {
    scrollY,
    progress: distance <= 0 ? 1 : Math.min(1, Math.max(0, -rootRect.y / distance)),
    motion: root.hasAttribute('data-scene-motion'),
    rootRect, canvasRect, stillRect,
    stillOpacity: still ? Number(getComputedStyle(still).opacity) : null,
    canvasOpacity: canvas ? Number(getComputedStyle(canvas).opacity) : null,
    keepClearRects, overlapsKeepClear,
    ...(measureCopy ? { copyRects, layerVisibility } : {}),
  };
}

async function measureCopyClearance(page, rects, layerVisibility, noJavaScript) {
  const entries = rects.map(rect => ({ rect, canvas: null, still: null }));
  const sampled = entries.filter(({ rect }) => rect.width > 0 && rect.height > 0);
  if (!sampled.length || (!layerVisibility.canvas && !layerVisibility.still)) return entries;
  const { default: pixelmatch } = await import('pixelmatch');
  const controls = await page.evaluateHandle(() => {
    const root = document.querySelector('[data-scene]');
    const layers = {
      canvas: root.querySelector('[data-scene-canvas]'),
      still: root.querySelector('[data-scene-still]'),
    };
    const restoreStyle = (node, value) => {
      if (value === null) node.removeAttribute('style');
      else node.setAttribute('style', value);
    };
    const previous = new Map();
    for (const node of [root, ...root.querySelectorAll('*')]) {
      if (!node.style) continue;
      previous.set(node, node.getAttribute('style'));
      node.style.setProperty('animation-play-state', 'paused', 'important');
      node.style.setProperty('transition', 'none', 'important');
    }
    const hide = node => {
      node.style.setProperty('visibility', 'hidden', 'important');
      // Descendants can override inherited visibility.
      node.style.setProperty('opacity', '0', 'important');
    };
    hide(root.querySelector('[data-scene-copy]'));
    const frozen = Object.fromEntries(Object.entries(layers).map(([name, node]) =>
      [name, node.getAttribute('style')]));
    return {
      show(layer) {
        for (const [name, node] of Object.entries(layers)) {
          if (name === layer) restoreStyle(node, frozen[name]);
          else hide(node);
        }
      },
      restore() {
        for (const [node, value] of previous) restoreStyle(node, value);
      },
    };
  });
  async function captureLayer(layer) {
    await controls.evaluate((state, name) => state.show(name), layer);
    await paint(page, noJavaScript);
    return PNG.sync.read(await page.screenshot());
  }
  try {
    // Capture the visible canvas before hiding it, then leave it hidden for the other shots.
    const layers = [];
    for (const layer of ['canvas', 'still']) {
      if (layerVisibility[layer]) layers.push([layer, await captureLayer(layer)]);
    }
    const base = await captureLayer(null);
    for (const [layer, image] of layers) {
      for (const entry of sampled) {
        const region = pixelRegion(entry.rect, base.width, base.height);
        if (!region.width || !region.height) continue;
        const { exact, colour, aa, below } = comparePixels(base, image, region, pixelmatch);
        entry[layer] = { exact, colour, aa, below };
      }
    }
  } finally {
    try {
      await controls.evaluate(state => state.restore());
    } finally {
      await controls.dispose();
    }
  }
  return entries;
}

function scrollToState(page, seek) {
  return page.evaluate(frameData, { seek });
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
    if (!options.noJavaScript) await page.addInitScript(watchMotionFrames);
    if (init) await init(page);
    await page.goto(origin + '/', { waitUntil: 'load', timeout: 15000 });
    await page.evaluate(() => document.fonts.ready.then(() => null));
    return await run(page, diagnostics);
  } finally {
    await page.context().close();
  }
}

function capture(browser, origin, job, options, copyFilled) {
  const { viewport, state, layer } = job;
  const canvasOnly = layer === 'canvas';
  return withPage(browser, origin, viewport, options, async (page, diagnostics) => {
    const targetScrollY = await scrollToState(page, state);
    const stillMode = options.reducedMotion || options.noWebGL || options.noJavaScript;
    let boxWasSkipped = false;
    const prepare = layer ? async () => { boxWasSkipped = await isolateLayer(page, layer); } : undefined;
    const { screenshot, canvasDrawn, ...settling } = await settle(page, stillMode, prepare);
    const unmeasured = canvasOnly && !canvasDrawn ? {
      measured: false,
      unmeasuredReason: boxWasSkipped ? 'No canvas draw was observed after its box was restored.' :
        'No draw to the visible canvas was observed.',
    } : {};
    const { copyRects, layerVisibility, ...frame } = await page.evaluate(frameData, { measureCopy: copyFilled !== undefined });
    let copyData;
    if (copyRects) {
      if (unmeasured.measured === false) layerVisibility.canvas = false;
      const drawnUnderCopy = await measureCopyClearance(page, copyRects, layerVisibility, options.noJavaScript);
      frame.overlapsKeepClear ||= drawnUnderCopy.some(({ canvas, still }) =>
        [canvas, still].some(counts => counts && counts.colour + counts.aa > 0));
      copyData = { copyFilled, drawnUnderCopy };
    }
    return { screenshot, shot: {
      viewport: viewport.size, state: state.label, run: job.run, ...(layer ? { layer } : {}),
      targetScrollY, ...settling, ...frame, ...unmeasured, ...copyData, ...diagnostics,
    } };
  }, canvasOnly ? page => page.addInitScript(watchCanvasDraws) : undefined);
}

function observeLayoutShift() {
  let value = 0;
  let total = 0;
  const collect = entries => {
    const root = document.querySelector('[data-scene]');
    for (const entry of entries) {
      total += entry.value;
      if (entry.sources.some(({ node }) => node && root?.contains(node))) value += entry.value;
    }
  };
  const observer = new PerformanceObserver(list => collect(list.getEntries()));
  observer.observe({ type: 'layout-shift', buffered: true });
  window.sceneRenderLayoutShift = () => {
    collect(observer.takeRecords());
    observer.disconnect();
    return { value, total };
  };
}

function trackWebGLContexts() {
  const contexts = new WeakMap();
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (...args) {
    const context = getContext.apply(this, args);
    if (context instanceof WebGLRenderingContext || context instanceof WebGL2RenderingContext) {
      contexts.set(this, context);
    }
    return context;
  };
  window.sceneRenderLoseContext = async () => {
    const root = document.querySelector('[data-scene]');
    const canvas = root.querySelector('[data-scene-canvas]');
    const motionBeforeLoss = root.hasAttribute('data-scene-motion');
    const details = { measured: false, motionBeforeLoss, progressAtLoss: null, defaultPrevented: null };
    if (!motionBeforeLoss) return { ...details, contextLossEvent: 'not measured' };
    const extension = contexts.get(canvas)?.getExtension('WEBGL_lose_context');
    if (!extension) return { ...details, contextLossEvent: 'unavailable' };
    return new Promise(resolve => {
      function onLoss(event) {
        if (event.target !== canvas) return;
        clearTimeout(timeout);
        window.removeEventListener('webglcontextlost', onLoss, true);
        const motionAtDispatch = root.hasAttribute('data-scene-motion');
        const { top, height } = root.getBoundingClientRect();
        const progressAtLoss = height <= innerHeight ? 1 : Math.min(1, Math.max(0, -top / (height - innerHeight)));
        // The capture listener runs before the scene's handlers. Read cancellation in a later task.
        setTimeout(() => resolve({ measured: motionAtDispatch, motionBeforeLoss: motionAtDispatch,
          contextLossEvent: 'dispatched', progressAtLoss, defaultPrevented: event.defaultPrevented }), 0);
      }
      const timeout = setTimeout(() => {
        window.removeEventListener('webglcontextlost', onLoss, true);
        resolve({ ...details, contextLossEvent: 'timed out' });
      }, 1000);
      window.addEventListener('webglcontextlost', onLoss, true);
      extension.loseContext();
    });
  };
}

async function paint(page, noJavaScript = false) {
  const waitForPaint = (isolated = false) => new Promise(resolve => {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (isolated) resolve();
      else setTimeout(resolve, 0);
    }));
  });
  if (!noJavaScript) return page.evaluate(waitForPaint);

  // With page scripts disabled, an isolated world can run animation frames but not timers.
  const session = await page.context().newCDPSession(page);
  try {
    const { frameTree } = await session.send('Page.getFrameTree');
    const { executionContextId } = await session.send('Page.createIsolatedWorld', {
      frameId: frameTree.frame.id, worldName: 'scene-render-paint',
    });
    const { exceptionDetails } = await session.send('Runtime.evaluate', {
      contextId: executionContextId, expression: `(${waitForPaint})(true)`, awaitPromise: true,
    });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
  } finally {
    await session.detach();
  }
}

async function checkViewport(browser, origin, viewport) {
  const at = (fraction, run, init) => withPage(browser, origin, viewport, {}, async (page, diagnostics) => {
    await scrollToState(page, { fraction });
    const { settled, settledReason } = await settle(page, false);
    return { settled, ...(settledReason ? { settledReason } : {}), ...await run(page, diagnostics) };
  }, init);
  const contextLoss = await at(0.5, async (page, { pageErrors }) => {
    const loss = await page.evaluate(() => window.sceneRenderLoseContext());
    if (loss.measured) await paint(page);
    return { ...loss, ...await page.evaluate(readMotion), pageErrors };
  }, page => page.addInitScript(trackWebGLContexts));
  const motionPreferenceChange = await at(0.5, async page => {
    const scroller = await page.evaluateHandle(frameData, { getScroller: true });
    try {
      const height = () => scroller.evaluate(element => element.scrollHeight);
      const scrollHeightBefore = await height();
      const { motion: motionBeforeSwitch } = await page.evaluate(readMotion);
      const result = { measured: motionBeforeSwitch, motionBeforeSwitch, scrollHeightBefore,
        scrollHeightAfterTwoFrames: null, scrollHeightAfter: null };
      if (motionBeforeSwitch) {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        const switched = performance.now();
        await paint(page);
        result.scrollHeightAfterTwoFrames = await height();
        await delay(Math.max(0, 500 - (performance.now() - switched)));
        result.scrollHeightAfter = await height();
      }
      return { ...result, ...await page.evaluate(readMotion) };
    } finally {
      await scroller.dispose();
    }
  });
  const keyboardPageStep = await at(null, async page => {
    const scroller = await page.evaluateHandle(frameData, { getScroller: true });
    try {
      await scroller.evaluate(element => {
        const target = element === document.scrollingElement ? document.body : element;
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
      });
      await scrollToState(page, { fraction: null });
      await paint(page);
      const scroll = await scroller.evaluateHandle(element => {
        const target = element === document.scrollingElement ? document : element;
        return { done: new Promise(resolve => {
          const finish = () => {
            clearTimeout(timeout);
            target.removeEventListener('scrollend', finish);
            resolve();
          };
          const timeout = setTimeout(finish, 750);
          target.addEventListener('scrollend', finish);
        }) };
      });
      try {
        const { progress: progressBefore, scrollY: scrollYBefore } = await page.evaluate(frameData);
        const result = { measured: scrollYBefore === 0, progressBefore, scrollYBefore,
          progress: null, scrollY: null, scrollChange: null };
        if (!result.measured) return result;
        await page.keyboard.press('PageDown');
        await scroll.evaluate(state => state.done);
        await paint(page);
        const { progress, scrollY } = await page.evaluate(frameData);
        return { ...result, progress, scrollY, scrollChange: scrollY - scrollYBefore };
      } finally {
        await scroll.dispose();
      }
    } finally {
      await scroller.dispose();
    }
  });
  const layoutShift = await at(null, async page => page.evaluate(() => window.sceneRenderLayoutShift()),
    page => page.addInitScript(observeLayoutShift));
  return { viewport: viewport.size, contextLoss, motionPreferenceChange, keyboardPageStep, layoutShift };
}

export async function shoot(runtime, { files, readThreeAsset, groups, options, save, checkSizes, copyFilled }) {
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
          const { shot, screenshot } = await capture(browser, origin, job, options, copyFilled);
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
