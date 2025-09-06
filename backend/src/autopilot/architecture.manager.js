const { fork } = require('child_process');

let redirectorChildProcess = null;

const scaleOutRedirector = () => {
    if (redirectorChildProcess) {
        console.log('[Manager] Redirector is already scaled out.');
        return false;
    }
    console.log('[Manager] Spawning Redirector child process...');
    redirectorChildProcess = fork('./src/redirector-child-process.js');
    return true;
};

const mergeRedirector = () => {
    if (!redirectorChildProcess) {
        console.log('[Manager] Redirector is already merged.');
        return false;
    }
    console.log('[Manager] Killing Redirector child process...');
    redirectorChildProcess.kill();
    redirectorChildProcess = null;
    return true;
};

const isScaledOut = () => {
    return !!redirectorChildProcess;
};

module.exports = {
    scaleOutRedirector,
    mergeRedirector,
    isScaledOut,
};