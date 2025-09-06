const { fork } = require('child_process');
const path = require('path');

let redirectorChildProcess = null;

// --- Private function to handle process events ---
const monitorChildProcess = (onExitCallback) => {
    redirectorChildProcess.on('exit', (code) => {
        console.error(`[Manager] Redirector child process exited unexpectedly with code ${code}.`);
        redirectorChildProcess = null;
        if (onExitCallback) onExitCallback();
    });

    redirectorChildProcess.on('message', (message) => {
        if (message.status === 'SHUTDOWN_ACK') {
            console.log('[Manager] Child acknowledged shutdown. Killing process.');
            if (redirectorChildProcess) redirectorChildProcess.kill('SIGKILL');
        }
    });
};

// --- Public API for the manager ---
const scaleOut = (onExitCallback) => {
    if (redirectorChildProcess) {
        console.log('[Manager] Scale out request ignored, redirector already running.');
        return false;
    }
    console.log('[Manager] Spawning Redirector child process...');
    const childProcessPath = path.resolve(__dirname, '../../redirector-child-process.js');
    redirectorChildProcess = fork(childProcessPath);
    monitorChildProcess(onExitCallback);
    return true;
};

const merge = () => {
    if (!redirectorChildProcess) {
        console.log('[Manager] Merge request ignored, redirector is already merged.');
        return false;
    }
    console.log('[Manager] Initiating graceful shutdown of Redirector...');
    redirectorChildProcess.send({ type: 'SHUTDOWN' });

    // Fallback: Force kill after a timeout
    setTimeout(() => {
        if (redirectorChildProcess) {
            console.warn('[Manager] Shutdown timeout reached. Force killing child process.');
            redirectorChildProcess.kill('SIGKILL');
        }
    }, 5000);

    redirectorChildProcess = null;
    return true;
};

const isScaledOut = () => !!redirectorChildProcess;

module.exports = {
    scaleOut,
    merge,
    isScaledOut
};