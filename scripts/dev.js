const { spawn } = require('node:child_process');
const path = require('node:path');

const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

function runProcess(name, args, cwd, colorCode) {
  const child = spawn(npmCmd, args, {
    cwd,
    stdio: ['inherit', 'pipe', 'pipe'],
    env: { ...process.env },
    shell: isWindows,
  });

  const prefix = `\x1b[${colorCode}m[${name}]\x1b[0m `;
  child.stdout.on('data', (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) {
      if (line.length > 0) process.stdout.write(`${prefix}${line}\n`);
    }
  });
  child.stderr.on('data', (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) {
      if (line.length > 0) process.stderr.write(`${prefix}${line}\n`);
    }
  });
  return child;
}

const server = runProcess('server', ['run', 'dev'], path.join(__dirname, '..', 'server'), '35');
const client = runProcess('client', ['run', 'dev'], path.join(__dirname, '..', 'client'), '36');

function shutdown() {
  if (!server.killed) server.kill('SIGINT');
  if (!client.killed) client.kill('SIGINT');
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
server.on('exit', (code) => {
  if (code !== null && code !== 0) {
    console.error(`Server exited with code ${code}`);
    shutdown();
  }
});
client.on('exit', (code) => {
  if (code !== null && code !== 0) {
    console.error(`Client exited with code ${code}`);
    shutdown();
  }
});
