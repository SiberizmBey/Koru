const { spawn } = require('node:child_process');
const readline = require('node:readline');

const server = spawn(process.execPath, ['--import', 'tsx', 'server.ts'], {
  env: {
    ...process.env,
    PORT: process.env.PORT || 'auto',
  },
  stdio: ['inherit', 'pipe', 'inherit'],
});

const output = readline.createInterface({ input: server.stdout });
let electron;
let shuttingDown = false;

function stop(exitCode) {
  if (shuttingDown) return;
  shuttingDown = true;
  process.exitCode = exitCode;
  if (electron && electron.exitCode === null) electron.kill();
  if (server.exitCode === null) server.kill();
  output.close();
}

output.on('line', (line) => {
  console.log(`[server] ${line}`);
  const match = line.match(/Koru server listening on http:\/\/localhost:(\d+)/);
  if (!match || electron) return;

  electron = spawn(require('electron'), ['.'], {
    env: {
      ...process.env,
      VITE_DEV_SERVER_URL: `http://127.0.0.1:${match[1]}`,
    },
    stdio: 'inherit',
  });
  electron.once('error', (error) => {
    console.error('Failed to start Electron:', error);
    stop(1);
  });
  electron.once('exit', (code) => stop(code ?? 0));
});

server.once('error', (error) => {
  console.error('Failed to start Koru server:', error);
  stop(1);
});
server.once('exit', (code) => {
  stop(code ?? 1);
});

process.once('SIGINT', () => stop(0));
process.once('SIGTERM', () => stop(0));
