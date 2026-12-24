import { readFile, open, realpath } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const root = fileURLToPath(new URL('../', import.meta.url));
const url = 'http://127.0.0.1:4187/';

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, options);
    child.once('error', reject);
    child.once('exit', (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} failed (${signal || code}).`));
    });
  });
}

export async function startGame(gameRoot, address, check = false) {
  const vite = join(gameRoot, 'node_modules/vite/bin/vite.js');
  const buildLog = await open(join(gameRoot, 'launcher/build.log'), 'w');
  try {
    await run(process.execPath, [vite, 'build'], {
      cwd: gameRoot, stdio: ['ignore', buildLog.fd, buildLog.fd],
    });
  } catch {
    throw new Error('The game could not update. It hasn’t opened. Check launcher/build.log in the game folder, fix the build error, and try again.');
  } finally { await buildLog.close(); }

  const expected = await readFile(join(gameRoot, 'dist/index.html'), 'utf8');
  async function ready() {
    try {
      const response = await fetch(address, { cache: 'no-store', signal: AbortSignal.timeout(500) });
      return response.ok && await response.text() === expected;
    } catch { return false; }
  }

  let server;
  if (!await ready()) {
    const log = await open(join(gameRoot, 'launcher/server.log'), 'w');
    try {
      server = spawn(process.execPath, [
        vite, 'preview', '--host', '127.0.0.1', '--port', new URL(address).port, '--strictPort',
      ], { cwd: gameRoot, detached: true, stdio: ['ignore', log.fd, log.fd] });
      await new Promise((resolve, reject) => {
        server.once('spawn', resolve);
        server.once('error', reject);
      });
      server.unref();
    } finally { await log.close(); }
    for (let attempt = 0; attempt < 60 && !await ready(); attempt++) {
      if (server.exitCode !== null) break;
      await delay(150);
    }
    if (!await ready()) {
      server.kill();
      throw new Error('The game could not start. Check launcher/server.log in the game folder, then try again.');
    }
  }

  // A new page URL avoids an old cached entry page without moving the saved walk.
  const fresh = new URL(address);
  fresh.searchParams.set('launch', Date.now().toString());
  if (check) console.log(fresh.href);
  else await run('/usr/bin/open', [fresh.href], { stdio: 'ignore' });
  return server;
}

if (process.argv[1] && await realpath(fileURLToPath(import.meta.url)) === await realpath(process.argv[1])) {
  try {
    if (process.argv.includes('--locked')) {
      await startGame(root, url, process.argv.includes('--check'));
    } else {
      // macOS releases the lock even after a crash. Keep its inode for waiting launches.
      await run('/usr/bin/lockf', [
        '-k', '-t', '60', join(root, 'launcher/launch.lock'),
        process.execPath, fileURLToPath(import.meta.url), '--locked', ...process.argv.slice(2),
      ], { stdio: 'inherit' });
    }
  } catch (error) {
    console.error(error.message);
    if (process.argv.includes('--app') && !process.argv.includes('--locked')) {
      await run('/usr/bin/osascript', ['-e',
        'display alert "The game couldn’t open" message "The latest version couldn’t build or start. Wait for any other launch to finish, then try again. If it still won’t open, check build.log and server.log in the launcher folder." as critical buttons {"OK"} default button "OK"',
      ]).catch(() => {});
    }
    process.exitCode = 1;
  }
}
