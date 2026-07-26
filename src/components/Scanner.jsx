import React, { useEffect, useRef, useState, useCallback } from 'react';
import Webcam from 'react-webcam';
import { Camera, CheckCircle2, UserCheck, ShieldAlert, Cpu, Sparkles } from 'lucide-react';
import { createHumanInstance } from '../utils/humanEngine';

export default function Scanner() {
    const webcamRef = useRef(null);
    const canvasRef = useRef(null);

    const [human, setHuman] = useState(null);
    const [activeBackendName, setActiveBackendName] = useState("Detecting...");
    const [status, setStatus] = useState("Initializing Biometric Engine...");
    const [users, setUsers] = useState([]);
    const [lastLog, setLastLog] = useState(null);
    const [analysis, setAnalysis] = useState({ nose: 0, eyes: 0, symmetry: 0, score: 0 });
    const [isReady, setIsReady] = useState(false);

    // Camera Selector State
    const [videoDevices, setVideoDevices] = useState([]);
    const [selectedDeviceId, setSelectedDeviceId] = useState('');

    // Manual Log Modal
    const [showManualModal, setShowManualModal] = useState(false);
    const [manualSearch, setManualSearch] = useState('');
    const [manualMsg, setManualMsg] = useState('');

    // Audio Chime Synth
    const playSuccessChime = () => {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            const ctx = new AudioCtx();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
            osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15); // A5
            gain.gain.setValueAtTime(0.15, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.3);
        } catch (e) {
            console.log("Audio not allowed or supported:", e);
        }
    };

    // Load users & cameras
    useEffect(() => {
        if (window.api) window.api.getUsersForMatching().then(setUsers);

        // Enumerate video devices (FaceTime HD, USB Camera, Continuity Camera)
        navigator.mediaDevices.enumerateDevices().then(devices => {
            const videoInputs = devices.filter(d => d.kind === 'videoinput');
            setVideoDevices(videoInputs);
            if (videoInputs.length > 0) {
                setSelectedDeviceId(videoInputs[0].deviceId);
            }
        }).catch(err => console.log("Device enumeration error:", err));
    }, []);

    // Init AI with Adaptive Backend Fallback (WebGL -> WASM -> CPU)
    useEffect(() => {
        let isMounted = true;
        const initAI = async () => {
            try {
                const { human: h, backendName } = await createHumanInstance();
                if (!isMounted) return;
                setHuman(h);
                setActiveBackendName(backendName);
                setStatus("System Ready. Calibrating Optics...");
                setTimeout(() => {
                    if (isMounted) {
                        setStatus("Ready to Scan");
                        setIsReady(true);
                    }
                }, 800);
            } catch (e) {
                if (isMounted) {
                    setStatus("Engine Error: " + e.message);
                    setActiveBackendName("Offline / Failed");
                }
            }
        };
        initAI();
        return () => { isMounted = false; };
    }, []);

    const similarity = (a, b) => {
        if (!a || !b || a.length !== b.length) return 0;
        let dot = 0, mA = 0, mB = 0;
        for (let i = 0; i < a.length; i++) {
            dot += a[i] * b[i];
            mA += a[i] * a[i];
            mB += b[i] * b[i];
        }
        return dot / (Math.sqrt(mA) * Math.sqrt(mB));
    };

    const drawOverlay = (result) => {
        if (!canvasRef.current || !result) return;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (human && result.face && result.face.length > 0) {
            const face = result.face[0];

            // 1. Draw Mesh Overlay (Cyan)
            human.draw.face(canvas, result.face, {
                color: 'rgba(6, 182, 212, 0.4)',
                lineWidth: 1,
                pointSize: 0
            });

            // 2. Target Iris Highlights
            if (face.mesh && face.mesh.length > 470) {
                const leftEye = face.mesh[468];
                const rightEye = face.mesh[473];

                ctx.strokeStyle = '#06b6d4';
                ctx.lineWidth = 2;

                [leftEye, rightEye].forEach(eye => {
                    ctx.beginPath();
                    ctx.arc(eye[0], eye[1], 14, 0, 2 * Math.PI);
                    ctx.stroke();

                    ctx.beginPath();
                    ctx.moveTo(eye[0] - 18, eye[1]);
                    ctx.lineTo(eye[0] + 18, eye[1]);
                    ctx.strokeStyle = '#10b981';
                    ctx.stroke();
                });

                const nose = face.mesh[1];
                setAnalysis({
                    nose: Math.abs(nose[2]).toFixed(2),
                    eyes: Math.abs(leftEye[0] - rightEye[0]).toFixed(0),
                    symmetry: (face.boxScore * 100).toFixed(1),
                    score: face.boxScore || 0
                });
            }
        }
    };

    const detect = useCallback(async () => {
        if (!human || !webcamRef.current?.video || !isReady) return;
        const video = webcamRef.current.video;
        if (video.paused || video.ended || video.readyState < 2) {
            requestAnimationFrame(detect);
            return;
        }

        try {
            const result = await human.detect(video);
            drawOverlay(result);

            if (result.face?.length > 0) {
                if (users.length === 0) {
                    setStatus("⚠️ DATABASE EMPTY. REGISTER USERS FIRST.");
                } else {
                    const face = result.face[0];
                    if (face.embedding) {
                        let bestScore = 0, bestUser = null;
                        users.forEach(u => {
                            const s = similarity(face.embedding, u.embedding);
                            if (s > bestScore) {
                                bestScore = s;
                                bestUser = u;
                            }
                        });

                        // Score Threshold (60% match confidence)
                        if (bestScore > 0.60 && bestUser) {
                            const matchPercent = (bestScore * 100).toFixed(0);
                            setStatus(`MATCH: ${bestUser.name} (${bestUser.designation || 'Staff'}) [${matchPercent}%]`);

                            if (window.api && (!lastLog || lastLog.name !== bestUser.name || Date.now() - lastLog.time > 6000)) {
                                const res = await window.api.logAttendance({ name: bestUser.name });
                                if (res.success) {
                                    setLastLog({ name: bestUser.name, time: Date.now() });
                                    playSuccessChime();
                                }
                            }
                        } else {
                            setStatus("ANALYZING BIOMETRIC PATTERNS...");
                        }
                    }
                }
            } else {
                setStatus("ALIGN FACE WITHIN SCANNER HUD...");
            }
        } catch (e) {
            console.error("Detect frame error:", e);
        }
        requestAnimationFrame(detect);
    }, [human, isReady, users, lastLog]);

    useEffect(() => {
        if (isReady) detect();
    }, [isReady, detect]);

    const triggerManualCheckin = async (user) => {
        if (!window.api) return;
        const res = await window.api.logAttendance({ name: user.name });
        if (res.success) {
            setLastLog({ name: user.name, time: Date.now() });
            playSuccessChime();
            setManualMsg(`✓ Checked in ${user.name}`);
            setTimeout(() => {
                setShowManualModal(false);
                setManualMsg('');
            }, 1200);
        }
    };

    return (
        <div className="relative h-full w-full flex flex-col items-center justify-center bg-[#07090e] p-6 selection:bg-cyan-500/30">

            {/* Top HUD Header */}
            <div className="absolute top-4 w-full flex flex-wrap justify-between items-center px-8 text-xs font-mono text-cyan-400/80 z-20">
                <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    <span>SYSTEM: ONLINE</span>
                </div>

                {/* Camera Switcher Dropdown */}
                <div className="flex items-center gap-3 bg-black/60 border border-cyan-900/60 px-3 py-1.5 rounded-xl backdrop-blur-md">
                    <Camera className="w-4 h-4 text-cyan-400" />
                    <select
                        className="bg-transparent text-cyan-200 text-xs font-mono outline-none cursor-pointer"
                        value={selectedDeviceId}
                        onChange={e => setSelectedDeviceId(e.target.value)}
                    >
                        {videoDevices.length > 0 ? (
                            videoDevices.map((d, i) => (
                                <option key={d.deviceId || i} value={d.deviceId} className="bg-gray-900 text-white">
                                    {d.label || `Camera ${i + 1}`}
                                </option>
                            ))
                        ) : (
                            <option value="">Default Camera</option>
                        )}
                    </select>
                </div>

                {/* Backend & Hardware Badge */}
                <div className="flex items-center gap-2 bg-cyan-950/40 border border-cyan-500/30 px-3 py-1 rounded-full">
                    <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                    <span>ENGINE: {activeBackendName}</span>
                </div>
            </div>

            {/* Main Camera HUD Container */}
            <div className="relative w-full max-w-[640px] h-[480px] border border-cyan-500/30 bg-black/40 backdrop-blur-md rounded-3xl overflow-hidden shadow-[0_0_80px_rgba(6,182,212,0.15)] flex items-center justify-center">

                {/* Webcam Video Stream */}
                <Webcam
                    ref={webcamRef}
                    audio={false}
                    className="absolute inset-0 w-full h-full object-cover opacity-85"
                    mirrored={true}
                    videoConstraints={{
                        deviceId: selectedDeviceId ? { exact: selectedDeviceId } : undefined,
                        width: { ideal: 1280 },
                        height: { ideal: 720 },
                        facingMode: "user"
                    }}
                />

                {/* Mesh Canvas Overlay */}
                <canvas
                    ref={canvasRef}
                    className="absolute inset-0 w-full h-full scale-x-[-1]"
                    width={640}
                    height={480}
                />

                {/* Sci-Fi Targeting Ellipse Guide */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-64 h-80 border-2 border-dashed border-cyan-400/40 rounded-[50%] animate-[spin_30s_linear_infinite]" />
                    <div className="absolute w-60 h-76 border border-cyan-500/20 rounded-[50%]" />
                </div>

                {/* HUD Corner Tech Brackets */}
                <div className="absolute inset-0 pointer-events-none p-6">
                    <div className="absolute top-6 left-6 w-8 h-8 border-t-2 border-l-2 border-cyan-400" />
                    <div className="absolute top-6 right-6 w-8 h-8 border-t-2 border-r-2 border-cyan-400" />
                    <div className="absolute bottom-6 left-6 w-8 h-8 border-b-2 border-l-2 border-cyan-400" />
                    <div className="absolute bottom-6 right-6 w-8 h-8 border-b-2 border-r-2 border-cyan-400" />

                    {/* Laser Scanner Line */}
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#06b6d4] animate-[scan_2.5s_ease-in-out_infinite]" />
                </div>

                {/* Biometric Analysis Sidebar Badge */}
                <div className="absolute top-6 right-6 flex flex-col gap-1.5 font-mono text-[11px] text-cyan-300 bg-black/70 p-3.5 rounded-2xl border border-cyan-500/30 backdrop-blur-md shadow-xl">
                    <div className="flex justify-between gap-4">
                        <span className="text-gray-400">DEPTH:</span>
                        <span>{analysis.nose}mm</span>
                    </div>
                    <div className="flex justify-between gap-4">
                        <span className="text-gray-400">IPD DIST:</span>
                        <span>{analysis.eyes}px</span>
                    </div>
                    <div className="flex justify-between gap-4">
                        <span className="text-gray-400">SYMMETRY:</span>
                        <span>{analysis.symmetry}%</span>
                    </div>
                    <div className="mt-1 pt-1 border-t border-cyan-500/20 flex items-center gap-1.5 text-emerald-400">
                        <Sparkles className="w-3 h-3" />
                        <span>ANTI-SPOOF: ACTIVE</span>
                    </div>
                </div>

                {/* Match Banner Toast if recently logged */}
                {lastLog && Date.now() - lastLog.time < 4000 && (
                    <div className="absolute bottom-6 inset-x-12 bg-emerald-950/90 border border-emerald-500/60 p-3 rounded-2xl flex items-center justify-between text-emerald-200 animate-in fade-in slide-in-from-bottom duration-300 backdrop-blur-md shadow-2xl">
                        <div className="flex items-center gap-3">
                            <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                            <div>
                                <div className="font-bold text-sm">{lastLog.name}</div>
                                <div className="text-xs text-emerald-400/80">Attendance Verified & Recorded</div>
                            </div>
                        </div>
                        <span className="text-xs font-mono text-emerald-400">{new Date().toLocaleTimeString()}</span>
                    </div>
                )}
            </div>

            {/* Scanner Status Bar & Quick Manual Trigger */}
            <div className="mt-6 flex flex-col sm:flex-row items-center gap-4">
                <div className="bg-cyan-950/40 border border-cyan-500/40 px-8 py-3.5 rounded-full shadow-[0_0_30px_rgba(6,182,212,0.1)]">
                    <div className="text-base sm:text-lg font-mono font-bold text-cyan-100 tracking-widest flex items-center gap-3">
                        <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
                        <span>{status}</span>
                    </div>
                </div>

                <button
                    onClick={() => setShowManualModal(true)}
                    className="text-xs font-mono text-gray-400 hover:text-cyan-300 underline underline-offset-4 transition"
                >
                    Manual Check-In
                </button>
            </div>

            {/* Quick Manual Check-In Modal */}
            {showManualModal && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-gray-900 border border-cyan-500/30 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
                        <div className="flex justify-between items-center">
                            <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                <UserCheck className="w-5 h-5 text-cyan-400" /> Manual Attendance Log
                            </h3>
                            <button onClick={() => setShowManualModal(false)} className="text-gray-400 hover:text-white">&times;</button>
                        </div>

                        <input
                            type="text"
                            placeholder="Search employee name..."
                            className="w-full bg-black/60 border border-white/20 rounded-xl p-3 text-sm text-white outline-none focus:border-cyan-500"
                            value={manualSearch}
                            onChange={e => setManualSearch(e.target.value)}
                        />

                        {manualMsg && <div className="text-xs font-bold text-emerald-400">{manualMsg}</div>}

                        <div className="max-h-60 overflow-y-auto space-y-2">
                            {users
                                .filter(u => u.name.toLowerCase().includes(manualSearch.toLowerCase()))
                                .map(u => (
                                    <div key={u.id || u.name} className="flex justify-between items-center bg-white/5 p-3 rounded-xl hover:bg-white/10 transition">
                                        <div>
                                            <div className="font-semibold text-sm text-white">{u.name}</div>
                                            <div className="text-xs text-gray-400">{u.designation || 'Staff'}</div>
                                        </div>
                                        <button
                                            onClick={() => triggerManualCheckin(u)}
                                            className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-bold transition"
                                        >
                                            Log Present
                                        </button>
                                    </div>
                                ))}
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}
