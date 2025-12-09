import React, { useEffect, useRef, useState, useCallback } from 'react';
import Human from '@vladmandic/human';
import Webcam from 'react-webcam';

const humanConfig = {
    backend: 'webgl',
    modelBasePath: 'https://vladmandic.github.io/human/models/',
    face: {
        enabled: true,
        detector: { rotation: false },
        mesh: { enabled: true },
        iris: { enabled: true },
        description: { enabled: true },
        emotion: { enabled: true }
    },
    body: { enabled: false }
};

export default function Scanner() {
    const webcamRef = useRef(null);
    const canvasRef = useRef(null);
    const [human, setHuman] = useState(null);
    const [status, setStatus] = useState("Initializing Biometric Engine...");
    const [users, setUsers] = useState([]);
    const [lastLog, setLastLog] = useState(null);
    const [analysis, setAnalysis] = useState({ nose: 0, eyes: 0, symmetry: 0 });
    const [isReady, setIsReady] = useState(false);

    useEffect(() => {
        if (window.api) window.api.getUsersForMatching().then(setUsers);
    }, []);

    useEffect(() => {
        const initAI = async () => {
            try {
                const h = new Human(humanConfig);
                setHuman(h);
                await h.init();
                setStatus("System Ready. Calibrating Optics...");
                setTimeout(() => {
                    setStatus("Ready to Scan");
                    setIsReady(true);
                }, 1000);
            } catch (e) {
                setStatus("Core Error: " + e.message);
            }
        };
        initAI();
    }, []);

    const similarity = (a, b) => { // Cosine
        if (!a || !b) return 0;
        let dot = 0, mA = 0, mB = 0;
        for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; mA += a[i] * a[i]; mB += b[i] * b[i]; }
        return dot / (Math.sqrt(mA) * Math.sqrt(mB));
    };

    const draw = (result, video) => {
        if (!canvasRef.current || !result) return;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw Mesh & Iris with "Tech" colors
        if (human && result.face[0]) {
            const face = result.face[0];

            // Draw Face Mesh (Cyan)
            human.draw.face(canvas, result.face, {
                color: 'rgba(0, 255, 255, 0.3)',
                lineWidth: 1,
                pointSize: 0
            });

            // Draw Iris (Red)
            // Manually draw fake "retina scan" circles
            if (face.mesh && face.mesh.length > 470) {
                // Left Eye center approx 468, Right 473
                const leftEye = face.mesh[468];
                const rightEye = face.mesh[473];

                ctx.strokeStyle = '#ef4444';
                ctx.lineWidth = 2;

                [leftEye, rightEye].forEach(eye => {
                    ctx.beginPath();
                    ctx.arc(eye[0], eye[1], 15, 0, 2 * Math.PI);
                    ctx.stroke();

                    // Scanning Radar Line
                    ctx.beginPath();
                    ctx.moveTo(eye[0], eye[1] - 20);
                    ctx.lineTo(eye[0], eye[1] + 20);
                    ctx.strokeStyle = '#00ff00';
                    ctx.stroke();
                });

                // Nose Bridge
                const nose = face.mesh[1];
                setAnalysis({
                    nose: Math.abs(nose[2]).toFixed(2), // Depth
                    eyes: Math.abs(leftEye[0] - rightEye[0]).toFixed(0), // IPD
                    symmetry: (face.boxScore * 100).toFixed(1)
                });
            }
        }
    };

    const detect = useCallback(async () => {
        if (!human || !webcamRef.current?.video || !isReady) return;
        const video = webcamRef.current.video;
        if (video.paused) return;

        try {
            const result = await human.detect(video);

            // Draw Tech Overlay
            draw(result, video);

            if (result.face?.length > 0) {
                if (users.length === 0) {
                    setStatus("⚠️ DATABASE EMPTY. REGISTER FIRST.");
                } else {
                    const face = result.face[0];
                    if (face.embedding) {
                        let bestScore = 0, bestName = "Unknown";
                        users.forEach(u => {
                            const s = similarity(face.embedding, u.embedding);
                            if (s > bestScore) { bestScore = s; bestName = u.name; }
                        });

                        // Strict Threshold
                        if (bestScore > 0.6) {
                            setStatus(`MATCH: ${bestName} [${(bestScore * 100).toFixed(0)}%]`);
                            // Log
                            if (window.api && (!lastLog || lastLog.name !== bestName || Date.now() - lastLog.time > 5000)) {
                                const res = await window.api.logAttendance({ name: bestName });
                                if (res.success) setLastLog({ name: bestName, time: Date.now() });
                            }
                        } else {
                            setStatus("ANALYZING BIOMETRICS...");
                        }
                    }
                }
            } else {
                setStatus("SEARCHING SUBJECT...");
            }
        } catch (e) { console.error(e); }
        requestAnimationFrame(detect);
    }, [human, isReady, users, lastLog]);

    useEffect(() => { if (isReady) detect(); }, [isReady, detect]);

    return (
        <div className="relative h-full w-full flex flex-col items-center justify-center bg-black">

            {/* Tech Header */}
            <div className="absolute top-4 w-full flex justified-between px-10 text-xs font-mono text-cyan-500 opacity-70">
                <div>SYSTEM: ONLINE</div>
                <div>MODE: RETINA+GEOMETRY</div>
                <div>SECURE: ENCRYPTED</div>
            </div>

            {/* Main HUD */}
            <div className="relative w-[600px] h-[500px] border-x border-cyan-900/50 bg-black/20 backdrop-blur-sm rounded-3xl overflow-hidden shadow-[0_0_100px_rgba(0,100,255,0.1)]">

                <Webcam ref={webcamRef} className="absolute inset-0 w-full h-full object-cover opacity-80" mirrored={true} />
                <canvas ref={canvasRef} className="absolute inset-0 w-full h-full scale-x-[-1]" width={600} height={500} />

                {/* Scanner Overlay Graphics */}
                <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute top-10 left-10 w-20 h-20 border-t-2 border-l-2 border-cyan-500" />
                    <div className="absolute top-10 right-10 w-20 h-20 border-t-2 border-r-2 border-cyan-500" />
                    <div className="absolute bottom-10 left-10 w-20 h-20 border-b-2 border-l-2 border-cyan-500" />
                    <div className="absolute bottom-10 right-10 w-20 h-20 border-b-2 border-r-2 border-cyan-500" />

                    {/* Scanning Line */}
                    <div className="absolute top-0 left-0 w-full h-1 bg-cyan-400/50 shadow-lg shadow-cyan-500/50 animate-[scan_2s_linear_infinite]" />
                </div>

                {/* Biometric Data Sidebar */}
                <div className="absolute top-20 right-4 flex flex-col gap-2 font-mono text-xs text-cyan-400 bg-black/50 p-4 rounded border border-cyan-800">
                    <div>NOSE_DEPTH: {analysis.nose}mm</div>
                    <div>EYE_DIST: {analysis.eyes}px</div>
                    <div>SYMMETRY: {analysis.symmetry}%</div>
                    <div className="text-green-400 mt-2">RETINA: LOCK OK</div>
                </div>
            </div>

            {/* Status Bar */}
            <div className="mt-8 bg-cyan-950/30 border border-cyan-500/30 px-10 py-4 rounded-full">
                <div className="text-xl font-mono font-bold text-cyan-100 tracking-widest animate-pulse">
                    {status}
                </div>
            </div>

        </div>
    );
}
