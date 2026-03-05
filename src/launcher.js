const { spawn } = require('child_process');
const path = require('path');

let child = null;

const startChild = () => {
  child = spawn('node', [path.join(__dirname, 'server.js')], {
    stdio: 'inherit',
    env: { ...process.env, CHILD_PROCESS: '1' }
  });

  child.on('exit', (code, signal) => {
    console.log(`Server process exited with code ${code}`);
    setTimeout(startChild, 2000);
  });

  child.on('error', (err) => {
    console.error('Failed to start server:', err);
    setTimeout(startChild, 2000);
  });
};

startChild();
