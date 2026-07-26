import Human from '@vladmandic/human';

/**
 * Creates and initializes a Human.js instance with automatic backend failover.
 * Tries 'webgl' first for hardware/GPU acceleration, then 'wasm', and finally 'cpu'.
 * This ensures compatibility on all Macs (M1/M2/M3/M4 Apple Silicon, Intel x86_64, older macOS).
 */
export async function createHumanInstance(customConfig = {}) {
    const backendsToTry = ['webgl', 'wasm', 'cpu'];
    let lastError = null;

    for (const backend of backendsToTry) {
        try {
            const config = {
                backend: backend,
                modelBasePath: 'https://vladmandic.github.io/human/models/',
                face: {
                    enabled: true,
                    detector: { rotation: false },
                    mesh: { enabled: true },
                    iris: { enabled: true },
                    description: { enabled: true },
                    emotion: { enabled: true }
                },
                body: { enabled: false },
                hand: { enabled: false },
                object: { enabled: false },
                gesture: { enabled: false },
                ...customConfig
            };

            const instance = new Human(config);
            await instance.init();
            console.log(`Biometric AI Engine initialized successfully using backend: [${backend.toUpperCase()}]`);
            return {
                human: instance,
                activeBackend: backend,
                backendName: backend === 'webgl' ? 'GPU (WebGL)' : backend === 'wasm' ? 'CPU (WASM Accelerated)' : 'CPU (Standard Fallback)'
            };
        } catch (err) {
            console.warn(`Backend [${backend.toUpperCase()}] failed initialization. Trying next...`, err);
            lastError = err;
        }
    }

    throw new Error(`All biometric hardware backends failed: ${lastError ? lastError.message : 'Unknown error'}`);
}
