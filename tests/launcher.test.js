import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, symlink, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer } from 'node:net';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('../', import.meta.url));
// A source override lets verification prove the stale-build guard rejects the old behavior.
const launcher = await readFile(process.env.LAUNCHER_TEST_SOURCE || new URL('../launcher/start-game.mjs', import.meta.url), 'utf8');

function run(command, args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd });
    let stdout = '', stderr = '';
    child.stdout.on('data', data => { stdout += data; });
    child.stderr.on('data', data => { stderr += data; });
    child.once('error', reject);
    child.once('exit', code => resolve({ code, stdout, stderr }));
  });
}

async function fixture(t, source = launcher) {
  const root = await mkdtemp(join(tmpdir(), 'pec-launcher-'));
  const socket = createServer();
  await new Promise(resolve => socket.listen(0, '127.0.0.1', resolve));
  const address = `http://127.0.0.1:${socket.address().port}/`;
  await new Promise(resolve => socket.close(resolve));
  await mkdir(join(root, 'launcher'));
  await mkdir(join(root, 'public'));
  await symlink(join(project, 'node_modules'), join(root, 'node_modules'));
  await writeFile(join(root, 'package.json'), '{"type":"module"}');
  await writeFile(join(root, 'index.html'), '<script type="module" src="/main.js"></script>');
  await writeFile(join(root, 'main.js'), 'document.body.textContent = "old game";');
  await writeFile(join(root, 'public/art.txt'), 'old art');
  // Only the address changes. The copied CLI still discovers its own project root.
  const entry = join(root, 'launcher/start-game.mjs');
  await writeFile(entry, source.replace('http://127.0.0.1:4187/', address));
  const module = await import(entry);
  let server;
  t.after(async () => {
    if (server && server.exitCode === null) {
      const closed = new Promise(resolve => server.once('exit', resolve));
      server.kill();
      await closed;
    }
    await rm(root, { recursive: true, force: true });
  });
  return {
    root, address, entry, module,
    async launch() { server = await module.startGame(root, address, true) || server; },
    build: () => run(process.execPath, [join(root, 'node_modules/vite/bin/vite.js'), 'build'], root),
  };
}

test('launch rebuilds changed source and public art while reusing the saved-walk address', { skip: process.platform !== 'darwin' }, async t => {
  const f = await fixture(t);
  assert.equal((await f.build()).code, 0);
  await f.launch();
  const oldIndex = await (await fetch(f.address)).text();
  await writeFile(join(f.root, 'main.js'), 'document.body.textContent = "latest game";');
  await writeFile(join(f.root, 'public/art.txt'), 'latest art');
  await f.launch();
  const currentIndex = await (await fetch(f.address)).text();
  assert.notEqual(currentIndex, oldIndex, 'a shortcut must replace a stale production build');
  const script = currentIndex.match(/src="([^"]+\.js)"/)[1];
  assert.match(await (await fetch(new URL(script, f.address))).text(), /latest game/);
  assert.equal(await (await fetch(new URL('art.txt', f.address))).text(), 'latest art');
});

test('launch builds when dist is absent and refuses to open after a build error', { skip: process.platform !== 'darwin' }, async t => {
  const f = await fixture(t);
  await f.launch();
  assert.match(await readFile(join(f.root, 'dist/index.html'), 'utf8'), /assets/);
  await writeFile(join(f.root, 'main.js'), 'import "./missing-file.js";');
  await assert.rejects(f.launch(), /could not update/);
  assert.match(await readFile(join(f.root, 'launcher/build.log'), 'utf8'), /missing-file/);
});

test('the real CLI serializes overlapping builds and recovers after a failed build', { skip: process.platform !== 'darwin' }, async t => {
  const f = await fixture(t);
  await f.launch();
  // This real Vite plugin fails if two builds enter together. It also makes overlap certain.
  await writeFile(join(f.root, 'vite.config.mjs'), `
    import { open, unlink } from 'node:fs/promises';
    export default { plugins: [{ name: 'overlap-guard', async buildStart() {
      const lock = await open('building', 'wx');
      await new Promise(resolve => setTimeout(resolve, 300));
      await lock.close();
      await unlink('building');
    } }] };
  `);
  const results = await Promise.all([
    run(process.execPath, [f.entry, '--check'], f.root),
    run(process.execPath, [f.entry, '--check'], f.root),
  ]);
  for (const result of results) {
    assert.equal(result.code, 0, result.stderr);
    const opened = new URL(result.stdout.trim());
    assert.equal(opened.origin, new URL(f.address).origin);
    assert.ok(opened.searchParams.has('launch'));
  }
  await writeFile(join(f.root, 'main.js'), 'import "./missing-file.js";');
  const failed = await run(process.execPath, [f.entry, '--check'], f.root);
  assert.notEqual(failed.code, 0);
  assert.equal(failed.stdout, '', 'a failed build must not report an opened game');
  await writeFile(join(f.root, 'main.js'), 'document.body.textContent = "recovered game";');
  const recovered = await run(process.execPath, [f.entry, '--check'], f.root);
  assert.equal(recovered.code, 0, recovered.stderr);
  const alias = await run(process.execPath, [f.entry.replace('start-game.mjs', 'Start-Game.mjs'), '--check'], f.root);
  assert.equal(alias.code, 0, alias.stderr);
  assert.match(alias.stdout, /^http:/, 'The CLI must run when macOS resolves a differently capitalized filename.');
});

test('the app bundle points to a complete macOS icon and resolves its project from its own path', async () => {
  const bundle = resolve(project, 'launcher/Co se v Peci peče.app/Contents');
  const plist = await readFile(join(bundle, 'Info.plist'), 'utf8');
  assert.match(plist, /<key>CFBundleIconFile<\/key>\s*<string>GameIcon<\/string>/);
  const icon = await readFile(join(bundle, 'Resources/GameIcon.icns'));
  assert.equal(icon.toString('ascii', 0, 4), 'icns');
  assert.equal(icon.readUInt32BE(4), icon.length);
  const wrapper = await readFile(join(bundle, 'MacOS/play'), 'utf8');
  assert.ok(wrapper.includes('${0:A:h:h:h:h:h}'));
  assert.ok(wrapper.includes('exec node'));
  assert.ok(wrapper.includes('--app'));
});
