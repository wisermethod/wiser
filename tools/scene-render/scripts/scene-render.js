#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { lstat, mkdir, readdir, readFile, realpath, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = fileURLToPath(import.meta.url);
const tool = fileURLToPath(new URL('..', import.meta.url));
const bundleNames = ['scene.html', 'scene.css', 'scene.js', 'record.json'];
const defaultViewports = ['1440x900', '390x844', '390x664'];
// Allocated sizes measured on macOS ARM64 (du -sk), including the shell's FFmpeg companion.
const installBytes = { packages: 27268 * 1024, headlessChromium: (200744 + 2548) * 1024 };
const packageGroups = {
  validate: ['acorn', 'parse5', 'postcss', 'postcss-selector-parser'],
  compare: ['pixelmatch', 'pngjs'],
};
packageGroups.render = [...packageGroups.validate, ...packageGroups.compare, 'three'];
const flags = {
  check: { install: 'boolean' },
  validate: { bundle: 'path', install: 'boolean' },
  render: { bundle: 'path', output: 'path', host: 'optional-path', viewport: 'list', states: 'value', runs: 'value',
    'reduced-motion': 'boolean', 'no-webgl': 'boolean', 'no-javascript': 'boolean', install: 'boolean' },
  checks: { bundle: 'path', output: 'path', host: 'optional-path', viewport: 'list', install: 'boolean' },
  compare: { a: 'path', b: 'path', region: 'value', diff: 'optional-path', install: 'boolean' },
  handoff: { bundle: 'path', output: 'path', host: 'optional-path', progress: 'value', viewport: 'list', install: 'boolean' },
};
const usage = `Usage: node scripts/scene-render.js <command>
  help | --help | -h
  check [--install]
  validate --bundle <absolute directory> [--install]
  render --bundle <absolute directory> --output <new absolute directory>
    [--host <absolute HTML file>] [--viewport WxH]... [--states top,25,50,75,end] [--runs N]
    [--reduced-motion] [--no-webgl] [--no-javascript] [--install]
  checks --bundle <absolute directory> --output <new absolute directory>
    [--host <absolute HTML file>] [--viewport WxH]... [--install]
  compare --a <absolute PNG> --b <absolute PNG> [--region x,y,w,h] [--diff <new absolute PNG>] [--install]
  handoff --bundle <absolute directory> --output <new absolute directory>
    --progress <0..1> [--host <absolute HTML file>] [--viewport WxH]... [--install]

Render defaults to 3 runs. Default viewports: ${defaultViewports.join(', ')}.
--install authorises the download this tool needs. You'll only be asked once: your yes also covers anything else Wiser needs to download later, including after updates.
`;

function usageError(message) {
  return new Error(`${message} Run node scripts/scene-render.js help.`);
}

function optionsFor(command, args) {
  if (!Object.hasOwn(flags, command)) {
    throw usageError(command.startsWith('-') ? `Unknown flag ${command}.` : `Unknown command ${command}.`);
  }
  const options = Object.create(null);
  for (let index = 0; index < args.length; index++) {
    const flag = args[index];
    const name = flag.slice(2);
    if (!flag.startsWith('--') || !Object.hasOwn(flags[command], name)) {
      throw usageError(`Unknown ${flag.startsWith('-') ? 'flag' : 'argument'} ${flag}.`);
    }
    const type = flags[command][name];
    if (type !== 'list' && Object.hasOwn(options, name)) throw usageError(`Repeated flag ${flag}.`);
    if (type === 'boolean') options[name] = true;
    else {
      const value = args[++index];
      if (value?.startsWith('--') && !Object.hasOwn(flags[command], value.slice(2))) {
        throw usageError(`Unknown flag ${value}.`);
      }
      if (!value || value.startsWith('--')) throw usageError(`${flag} requires a value.`);
      if (['path', 'optional-path'].includes(type) && !isAbsolute(value)) throw usageError(`${flag} requires an absolute path.`);
      if (type === 'list') (options[name] ??= []).push(value);
      else options[name] = value;
    }
  }
  for (const required of Object.keys(flags[command]).filter(key =>
    flags[command][key] === 'path' || key === 'progress')) {
    if (!Object.hasOwn(options, required)) throw usageError(`--${required} is required.`);
  }
  return options;
}

function viewports(values = defaultViewports) {
  const sizes = values.map(value => {
    const match = /^([1-9]\d*)x([1-9]\d*)$/.exec(value);
    const [width, height] = match?.slice(1).map(Number) ?? [];
    if (![width, height].every(Number.isSafeInteger)) throw usageError(`Invalid --viewport ${value}. Use WxH.`);
    return { size: value, width, height };
  });
  if (new Set(values).size !== sizes.length) throw usageError('Each --viewport must be distinct.');
  return sizes;
}

function progressState(value, limit) {
  const valid = /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(value) && Number(value) <= limit;
  if (!valid) throw usageError(`Invalid ${limit === 1 ? '--progress' : '--states entry'} ${value}.`);
  const fraction = Number(value) / limit;
  return { label: String(Number(value)), fraction, roundUp: fraction === 1 };
}

function renderStates(value = 'top,25,50,75,end') {
  const states = value.split(',').map(label => {
    if (label === 'top') return { label, fraction: null, roundUp: false };
    if (label === 'end') return { label, fraction: 1, roundUp: true };
    return progressState(label, 100);
  });
  if (new Set(states.map(state => state.label)).size !== states.length) throw usageError('Each --states entry must be distinct.');
  return states;
}

function comparisonRegion(value) {
  if (value === undefined) return null;
  const parts = /^(-?\d+),(-?\d+),(\d+),(\d+)$/.exec(value)?.slice(1).map(Number);
  if (!parts?.every(Number.isSafeInteger) || parts[2] === 0 || parts[3] === 0 ||
      !Number.isSafeInteger(parts[0] + parts[2]) || !Number.isSafeInteger(parts[1] + parts[3])) {
    throw usageError('--region must be x,y,w,h in whole pixels, with positive width and height.');
  }
  const [x, y, width, height] = parts;
  return { x, y, width, height };
}

async function sourcePath(flag, input, kind) {
  const path = await realpath(input).catch(() => {
    throw new Error(`${flag} cannot resolve ${input}. Pass an existing ${kind}.`);
  });
  const info = await stat(path);
  if (!(kind === 'directory' ? info.isDirectory() : info.isFile())) {
    throw new Error(`${flag} must name a ${kind}. Pass a different path.`);
  }
  return path;
}

function inside(parent, candidate) {
  const path = relative(parent, candidate);
  return path === '' || (!isAbsolute(path) && path !== '..' && !path.startsWith('..' + sep));
}

async function destination(flag, input) {
  const existing = await lstat(input).catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (existing) throw new Error(`${flag} already exists at ${input}. Pass a new path.`);
  const parent = await sourcePath(`${flag} parent`, dirname(input), 'directory');
  const path = join(parent, basename(input));
  if (inside(await realpath(tool), path)) {
    throw new Error(`${flag} resolves inside this tool. Pass a new path in the working directory.`);
  }
  return path;
}

async function packageSurvey() {
  const { dependencies } = JSON.parse(await readFile(join(tool, 'package.json'), 'utf8'));
  return Object.fromEntries(await Promise.all(Object.entries(dependencies).map(async ([name, expected]) => {
    let version = null;
    try {
      ({ version } = JSON.parse(await readFile(join(tool, 'node_modules', name, 'package.json'), 'utf8')));
    } catch { /* A missing or incomplete install will be reported below. */ }
    return [name, { expected, version, installed: version === expected }];
  })));
}

function runInstaller(program, args, cwd, label) {
  const result = spawnSync(program, args, { cwd, stdio: ['ignore', 2, 2],
    shell: process.platform === 'win32' && program.endsWith('.cmd') });
  if (result.status !== 0) {
    throw new Error(`${label} failed (${result.error?.code ?? result.signal ?? result.status}). Resolve the installer error above and retry with --install.`);
  }
}

async function dependencies({ names, browser = false, survey = false, install = false }) {
  const runtime = browser ? await import('../../lib/browser-runtime/browser-runtime.js') : null;
  const { launchOptions } = browser ? await import('./browser.mjs') : {};
  let packages = await packageSurvey();
  const missing = () => names.filter(name => !packages[name].installed);
  let active = runtime?.activeRuntimeDir();
  let chromium = active ? await runtime.check(launchOptions) : null;
  let error;
  const browserRepair = () => runtime && (!active || chromium?.failure === 'artifact');
  try {
    if ((!survey || install) && (missing().length || browserRepair())) {
      const consent = await import('../../lib/consent.js');
      if (!consent.installAuthorised(here, install)) {
        const downloads = [];
        if (missing().length) downloads.push('the pinned scene-render packages');
        if (runtime && !active) downloads.push('the shared Playwright runtime');
        if (browserRepair()) downloads.push(active ? 'headless Chromium' : 'headless Chromium, if you don\'t have it yet');
        const measured = (missing().length ? installBytes.packages : 0) +
          (runtime && !active ? consent.INSTALL_BYTES.playwright : 0);
        const size = active && browserRepair() ? consent.formatInstallSize(measured + installBytes.headlessChromium)
          : browserRepair() ? `${consent.formatInstallSize(measured)}, or about ${consent.formatInstallSize(measured + installBytes.headlessChromium)} with the browser`
          : consent.formatInstallSize(measured);
        const question = consent.installQuestion(downloads.join(' and '), 'render and measure a three.js scene bundle', size);
        const details = [];
        if (missing().length) {
          details.push(`npm ci installs ${Object.keys(packages).join(', ')} and their lockfile dependencies from registry.npmjs.org in ${join(tool, 'node_modules')} and uses the configured npm cache.`);
        }
        if (runtime && !active) details.push(`Playwright comes from registry.npmjs.org and goes in ${runtime.personRuntimeDir()}.`);
        if (browserRepair()) {
          details.push('The headless Chromium build comes from cdn.playwright.dev (fallback playwright.download.prss.microsoft.com) and goes in the Playwright browser cache described in tools/AGENTS.md.');
        }
        throw new Error(`${question}\n\nDetails for the assistant: ${details.join(' ')} Re-run with --install or set WISER_ALLOW_INSTALL=1. Nothing is read from stdin.`);
      }
      consent.writeConsent(here, 'scene-render', install);
      if (missing().length) {
        runInstaller(process.platform === 'win32' ? 'npm.cmd' : 'npm',
          ['ci', '--ignore-scripts', '--no-audit', '--no-fund'], tool, 'npm ci');
        packages = await packageSurvey();
        if (missing().length) throw new Error(`npm ci did not install the expected versions of ${missing().join(', ')}. Restore the lockfile and retry.`);
      }
      if (runtime && !active) {
        active = await runtime.installBrowserRuntime();
        chromium = await runtime.check(launchOptions);
      }
      if (chromium?.failure === 'artifact') {
        runInstaller(process.execPath, [join(active, 'node_modules', 'playwright', 'cli.js'),
          'install', 'chromium', '--only-shell'], active, 'Chromium installation');
        chromium = await runtime.check(launchOptions);
      }
    }
    if (runtime && !chromium?.chromiumLaunch && !survey) {
      throw new Error(chromium?.remediation ?? 'The shared Chromium runtime cannot launch. Run check for details.');
    }
  } catch (failure) {
    if (!survey) throw failure;
    error = failure.message;
  }
  return { runtime, packages, chromium: { launches: chromium?.chromiumLaunch === true,
    playwright: Boolean(active), remediation: chromium?.remediation ??
      (runtime && !active ? 'The shared Playwright runtime is missing. Run check --install.' : null) },
    ready: missing().length === 0 && (!runtime || chromium?.chromiumLaunch === true),
    ...(error ? { error } : {}) };
}

async function readBundle(bundle) {
  const entries = await readdir(bundle, { withFileTypes: true });
  const violations = [];
  const sources = {};
  for (const entry of entries) {
    if (!bundleNames.includes(entry.name)) {
      violations.push(`Unexpected bundle entry ${JSON.stringify(entry.name)}; expected exactly the four bundle files.`);
    }
  }
  for (const name of bundleNames) {
    const entry = entries.find(candidate => candidate.name === name);
    if (!entry?.isFile()) {
      violations.push(entry ? `${name} must be a regular file inside the bundle.` : `Missing ${name}.`);
    } else if (name !== 'record.json') {
      sources[name] = await readFile(join(bundle, name), 'utf8');
    }
  }
  const { validateSources } = await import('./validate.mjs');
  validateSources(sources, violations);
  return { sources, report: { bundle, valid: violations.length === 0, violations } };
}

async function pixelTools() {
  const [{ PNG }, { default: pixelmatch }, { comparePixels, pixelRegion, uniformColour }] = await Promise.all([
    import('pngjs'), import('pixelmatch'), import('./pixels.mjs'),
  ]);
  return { PNG, pixelmatch, comparePixels, pixelRegion, uniformColour };
}

const json = value => JSON.stringify(value, null, 2) + '\n';
const writeNew = (path, content) => writeFile(path, content, { flag: 'wx' });

async function compareCommand(options) {
  const requested = comparisonRegion(options.region);
  const [a, b, diff] = await Promise.all([
    sourcePath('--a', options.a, 'file'), sourcePath('--b', options.b, 'file'),
    options.diff && destination('--diff', options.diff),
  ]);
  await dependencies({ names: packageGroups.compare, install: options.install });
  const { PNG, pixelmatch, comparePixels, pixelRegion } = await pixelTools();
  async function decode(path, flag) {
    try { return PNG.sync.read(await readFile(path)); }
    catch { throw new Error(`${flag} could not be decoded as PNG. Pass a readable PNG file.`); }
  }
  const [first, second] = await Promise.all([decode(a, '--a'), decode(b, '--b')]);
  const region = pixelRegion(requested, first.width, first.height);
  const image = diff && new PNG({ width: first.width, height: first.height });
  const counts = comparePixels(first, second, region, pixelmatch, { diff: image });
  if (diff) await writeNew(diff, PNG.sync.write(image));
  return { a, b, ...counts, ...(diff ? { diff } : {}) };
}

async function captureCommand(command, options) {
  const handoff = command === 'handoff';
  const checks = command === 'checks';
  const sizes = viewports(options.viewport);
  const states = handoff ? [progressState(options.progress, 1)] : renderStates(options.states);
  const runs = Number(options.runs ?? '3');
  if (!handoff && (!/^\d+$/.test(options.runs ?? '3') || !Number.isSafeInteger(runs) || runs < 1)) {
    throw usageError('--runs must be a positive integer.');
  }
  if (options.host && !/\.html$/i.test(options.host)) throw usageError('--host requires an .html file.');
  const [bundle, output, hostSource] = await Promise.all([
    sourcePath('--bundle', options.bundle, 'directory'), destination('--output', options.output),
    options.host && sourcePath('--host', options.host, 'file'),
  ]);
  const { runtime } = await dependencies({ names: packageGroups.render, browser: true, install: options.install });
  const { sources, report } = await readBundle(bundle);
  if (!report.valid) return { failure: report };
  const { hostPage, shoot } = await import('./browser.mjs');
  const threeRoot = await realpath(join(tool, 'node_modules', 'three'));
  const host = 'index.html';
  const { page, copyFilled } = hostPage(sources['scene.html'], hostSource ? await readFile(hostSource, 'utf8') : undefined);
  const hostDetails = hostSource ? { hostSource } : {};
  const files = new Map([['/', page], ['/' + host, page], ['/scene.css', sources['scene.css']], ['/scene.js', sources['scene.js']]]);
  async function readThreeAsset(pathname) {
    if (!/^\/three\/(build|examples\/jsm)\//.test(pathname)) return;
    const parts = pathname.slice('/three/'.length).split('/');
    if (parts.some(part => !part || part.startsWith('.') || part.includes('\\') || part.toLowerCase() === 'memory')) return;
    const path = await realpath(join(threeRoot, ...parts));
    if (inside(threeRoot, path)) return readFile(path);
  }
  await mkdir(output);
  await writeNew(join(output, host), page);
  if (checks) {
    const measurements = await shoot(runtime, { files, readThreeAsset, options: {}, checkSizes: sizes });
    const result = { bundle, output, host, ...hostDetails, report: 'checks.json', checks: measurements };
    await writeNew(join(output, result.report), json(result));
    return result;
  }
  const { PNG, pixelmatch, comparePixels, pixelRegion, uniformColour } = await pixelTools();
  const renderOptions = { reducedMotion: Boolean(options['reduced-motion']),
    noWebGL: Boolean(options['no-webgl']), noJavaScript: Boolean(options['no-javascript']) };
  const groups = handoff ? ['canvas', 'still'].map(layer => sizes.map(viewport => ({
    viewport, state: states[0], layer, run: 1, stem: `${viewport.size}-${layer}`,
  }))) : Array.from({ length: runs }, (_, index) => sizes.flatMap(viewport => states.map(state => ({
    viewport, state, run: index + 1, stem: `${viewport.size}-${state.label}-run-${index + 1}`,
  }))));
  const shots = [];
  await shoot(runtime, { files, readThreeAsset, groups, options: renderOptions, copyFilled, async save(job, shot, screenshot) {
    shot.png = job.stem + '.png';
    shot.json = job.stem + '.json';
    await writeNew(join(output, shot.png), screenshot);
    await writeNew(join(output, shot.json), json(shot));
    shots.push(shot);
  } });
  const decodeShot = async shot => PNG.sync.read(await readFile(join(output, shot.png)));
  const comparisons = [];
  const references = new Map();
  for (const candidate of shots) {
    const key = `${candidate.viewport}/${candidate.state}`;
    if (!references.has(key)) {
      references.set(key, candidate);
      continue;
    }
    const reference = references.get(key);
    const [a, b] = await Promise.all([decodeShot(reference), decodeShot(candidate)]);
    const rect = handoff ? candidate.stillRect : reference.rootRect;
    if (!rect) throw new Error('The scene removed the comparison element during capture. Retain the scene root, canvas and still.');
    const region = pixelRegion(rect, a.width, a.height, handoff ? 'nearest' : 'centres');
    if (handoff && (region.width === 0 || region.height === 0)) {
      throw new Error('The still comparison rectangle has zero area in the screenshot.');
    }
    if (handoff && reference.measured === false) {
      comparisons.push({ viewport: candidate.viewport, state: candidate.state,
        a: reference.png, b: candidate.png, stillRect: rect, measured: false,
        unmeasuredReason: reference.unmeasuredReason });
      continue;
    }
    const diff = handoff ? new PNG({ width: a.width, height: a.height }) : undefined;
    const counts = comparePixels(a, b, region, pixelmatch, { diff, rows: handoff });
    const pair = { viewport: candidate.viewport, state: candidate.state,
      a: reference.png, b: candidate.png, ...counts };
    if (handoff) {
      pair.stillRect = rect;
      pair.canvasUniformColour = uniformColour(a, region);
      pair.stillUniformColour = uniformColour(b, region);
      if (pair.canvasUniformColour && pair.stillUniformColour) {
        pair.error = 'Both handoff crops are a single uniform colour.';
      }
      pair.diff = `${candidate.viewport}-diff.png`;
      await writeNew(join(output, pair.diff), PNG.sync.write(diff));
    } else {
      pair.referenceRun = reference.run;
      pair.run = candidate.run;
    }
    comparisons.push(pair);
  }
  const reportName = handoff ? 'handoff.json' : 'shots.json';
  const result = { bundle, output, host, ...hostDetails, report: reportName, viewports: sizes.map(size => size.size),
    ...(handoff ? { progress: states[0].fraction } : { runs, states: states.map(state => state.label), ...renderOptions }),
    shots, comparisons };
  if (comparisons.some(pair => pair.error || pair.measured === false)) result.valid = false;
  await writeNew(join(output, reportName), json(result));
  return result.valid === false ? { failure: result } : result;
}

export async function main([command = 'help', ...args] = process.argv.slice(2)) {
  if (['help', '--help', '-h'].includes(command) || (Object.hasOwn(flags, command) &&
      args.length === 1 && ['--help', '-h'].includes(args[0]))) {
    if (['help', '--help', '-h'].includes(command) && args.length) throw usageError(`Unknown ${args[0].startsWith('-') ? 'flag' : 'argument'} ${args[0]}.`);
    process.stdout.write(usage);
    return;
  }
  const options = optionsFor(command, args);
  let result;
  if (command === 'check') {
    const { packages, chromium, ready, error } = await dependencies({
      names: packageGroups.render, browser: true, survey: true, install: options.install,
    });
    result = { packages, chromium, ready, ...(error ? { error } : {}) };
  } else if (command === 'validate') {
    const bundle = await sourcePath('--bundle', options.bundle, 'directory');
    await dependencies({ names: packageGroups.validate, install: options.install });
    const { report } = await readBundle(bundle);
    result = report.valid ? report : { failure: report };
  } else if (command === 'compare') {
    result = await compareCommand(options);
  } else {
    result = await captureCommand(command, options);
  }
  if (result.failure) {
    process.stderr.write(json(result.failure));
    process.exitCode = 1;
  } else process.stdout.write(json(result));
}

// Compared as real paths, so a run through a symbolic link (macOS /tmp is one) still starts.
const invokedAs = process.argv[1] ? (() => { try { return realpathSync(process.argv[1]); } catch { return null; } })() : null;
if (invokedAs && invokedAs === realpathSync(here)) {
  main().catch(error => {
    process.stderr.write(`Error: ${error.message}\n`);
    process.exitCode = 1;
  });
}
