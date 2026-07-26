import React, { useRef, useState, useEffect } from 'react';
import Webcam from 'react-webcam';
import SignatureCanvas from 'react-signature-canvas';
import { Camera, Check, ArrowRight, ArrowLeft, Cpu } from 'lucide-react';
import { createHumanInstance } from '../utils/humanEngine';

export default function Registration() {
    const webcamRef = useRef(null);
    const sigRef = useRef(null);

    const [step, setStep] = useState(0); // 0=Info, 1=Face, 2=Sign
    const [form, setForm] = useState({ name: '', designation: '' });
    const [embedding, setEmbedding] = useState(null);
    const [status, setStatus] = useState("");
    const [human, setHuman] = useState(null);
    const [engineBackend, setEngineBackend] = useState("Initializing...");

    // Camera Selector State
    const [videoDevices, setVideoDevices] = useState([]);
    const [selectedDeviceId, setSelectedDeviceId] = useState('');

    useEffect(() => {
        // Enumerate camera devices
        navigator.mediaDevices.enumerateDevices().then(devices => {
            const inputs = devices.filter(d => d.kind === 'videoinput');
            setVideoDevices(inputs);
            if (inputs.length > 0) setSelectedDeviceId(inputs[0].deviceId);
        }).catch(err => console.log("Camera enumeration error:", err));
    }, []);

    // Init Human for Feature Extraction using adaptive failover
    useEffect(() => {
        let isMounted = true;
        createHumanInstance().then(({ human: h, backendName }) => {
            if (isMounted) {
                setHuman(h);
                setEngineBackend(backendName);
                console.log("Human AI initialized for Registration on:", backendName);
            }
        }).catch(err => {
            if (isMounted) {
                setStatus("AI Engine Initialization Error: " + err.message);
            }
        });
        return () => { isMounted = false; };
    }, []);

    const captureFace = async () => {
        if (!human || !webcamRef.current?.video) {
            setStatus("Camera or AI engine not ready.");
            return;
        }

        setStatus("Analyzing Facial Geometry...");
        const video = webcamRef.current.video;

        try {
            const result = await human.detect(video);

            if (result.face && result.face.length > 0) {
                const face = result.face[0];
                if (face.embedding) {
                    if (face.boxScore > 0.55) {
                        setEmbedding(Array.from(face.embedding));
                        setStatus("✓ Face Vector Captured Successfully!");
                        setTimeout(() => setStep(2), 800);
                    } else {
                        setStatus("⚠️ Low confidence scan. Please align your face directly.");
                    }
                }
            } else {
                setStatus("⚠️ No face detected. Position yourself in front of the camera.");
            }
        } catch (e) {
            console.error("Capture Error:", e);
            setStatus("Capture error: " + e.message);
        }
    };

    const finishRegistration = async () => {
        if (sigRef.current && sigRef.current.isEmpty()) {
            setStatus("Please provide a digital signature before completing.");
            return;
        }

        const sigData = sigRef.current ? sigRef.current.getTrimmedCanvas().toDataURL('image/png') : "";

        if (!form.name.trim()) return;

        setStatus("Saving Employee Data...");

        if (window.api) {
            const res = await window.api.registerUser({
                name: form.name,
                designation: form.designation,
                embedding: embedding,
                signature: sigData
            });

            if (res.success) {
                setStatus("✓ Registration Complete!");
                setTimeout(() => {
                    setStep(0);
                    setForm({ name: '', designation: '' });
                    setEmbedding(null);
                    setStatus("");
                }, 1500);
            } else {
                setStatus("Error: " + res.message);
            }
        }
    };

    return (
        <div className="h-full w-full flex items-center justify-center p-6 fade-in overflow-y-auto">
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-8 sm:p-10 rounded-3xl w-full max-w-2xl shadow-2xl space-y-6">

                {/* Header & Steps Indicator */}
                <div className="flex justify-between items-center border-b border-white/10 pb-6">
                    <div>
                        <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                            Employee Registration
                        </h2>
                        <p className="text-xs text-gray-400 font-mono mt-1 flex items-center gap-2">
                            <Cpu className="w-3.5 h-3.5 text-cyan-400" /> AI Engine: {engineBackend}
                        </p>
                    </div>

                    <div className="flex gap-2">
                        {[0, 1, 2].map((s) => (
                            <div
                                key={s}
                                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-all ${step === s
                                    ? 'bg-blue-600 text-white ring-4 ring-blue-500/20'
                                    : step > s
                                        ? 'bg-emerald-500 text-white'
                                        : 'bg-white/10 text-gray-400'
                                    }`}
                            >
                                {step > s ? <Check className="w-4 h-4" /> : s + 1}
                            </div>
                        ))}
                    </div>
                </div>

                {/* STEP 0: DETAILS FORM */}
                {step === 0 && (
                    <div className="space-y-5 animate-in fade-in duration-300">
                        <div>
                            <label className="block text-gray-400 text-sm mb-2 font-medium">Full Name *</label>
                            <input
                                className="w-full bg-black/60 border border-white/20 rounded-xl p-4 text-white text-lg focus:border-blue-500 outline-none transition-colors"
                                value={form.name}
                                onChange={e => setForm({ ...form, name: e.target.value })}
                                placeholder="e.g. Sarah Jenkins"
                            />
                        </div>

                        <div>
                            <label className="block text-gray-400 text-sm mb-2 font-medium">Designation / Role</label>
                            <input
                                className="w-full bg-black/60 border border-white/20 rounded-xl p-4 text-white text-lg focus:border-blue-500 outline-none transition-colors"
                                value={form.designation}
                                onChange={e => setForm({ ...form, designation: e.target.value })}
                                placeholder="e.g. Senior Software Engineer"
                            />
                        </div>

                        <button
                            className="w-full bg-blue-600 hover:bg-blue-500 p-4 rounded-xl font-bold text-base transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                            disabled={!form.name.trim()}
                            onClick={() => setStep(1)}
                        >
                            Proceed to Biometric Capture <ArrowRight className="w-5 h-5" />
                        </button>
                    </div>
                )}

                {/* STEP 1: FACE CAPTURE */}
                {step === 1 && (
                    <div className="flex flex-col items-center gap-6 animate-in fade-in duration-300">

                        {/* Camera Selector Dropdown */}
                        {videoDevices.length > 1 && (
                            <div className="flex items-center gap-2 bg-black/50 border border-white/20 px-3 py-1.5 rounded-xl text-xs">
                                <Camera className="w-4 h-4 text-blue-400" />
                                <select
                                    className="bg-transparent text-gray-200 outline-none cursor-pointer"
                                    value={selectedDeviceId}
                                    onChange={e => setSelectedDeviceId(e.target.value)}
                                >
                                    {videoDevices.map((d, i) => (
                                        <option key={d.deviceId || i} value={d.deviceId} className="bg-gray-900 text-white">
                                            {d.label || `Camera ${i + 1}`}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div className="w-64 h-64 rounded-full overflow-hidden border-4 border-blue-500/60 shadow-[0_0_60px_rgba(59,130,246,0.3)] relative bg-black">
                            <Webcam
                                ref={webcamRef}
                                className="w-full h-full object-cover scale-x-[-1]"
                                mirrored={true}
                                videoConstraints={{
                                    deviceId: selectedDeviceId ? { exact: selectedDeviceId } : undefined,
                                    facingMode: "user"
                                }}
                            />
                        </div>

                        <p className="text-sm font-mono text-cyan-300 text-center">{status || "Look straight into the camera"}</p>

                        <div className="flex gap-4 w-full">
                            <button
                                className="flex-1 bg-gray-800 hover:bg-gray-700 py-3.5 rounded-xl font-bold transition flex items-center justify-center gap-2"
                                onClick={() => setStep(0)}
                            >
                                <ArrowLeft className="w-4 h-4" /> Back
                            </button>
                            <button
                                className="flex-[2] bg-blue-600 hover:bg-blue-500 py-3.5 rounded-xl font-bold transition shadow-lg shadow-blue-600/30"
                                onClick={captureFace}
                            >
                                Capture Face ID
                            </button>
                        </div>
                    </div>
                )}

                {/* STEP 2: SIGNATURE */}
                {step === 2 && (
                    <div className="space-y-6 animate-in fade-in duration-300">
                        <div>
                            <label className="block text-gray-400 text-sm mb-2 font-medium">Digital Signature (Draw below)</label>
                            <div className="bg-white rounded-2xl overflow-hidden p-1 border border-white/20">
                                <SignatureCanvas
                                    ref={sigRef}
                                    penColor="black"
                                    canvasProps={{ className: 'w-full h-56 bg-white', width: 600, height: 220 }}
                                />
                            </div>
                        </div>

                        {status && <p className="text-cyan-400 text-sm font-mono">{status}</p>}

                        <div className="flex gap-4">
                            <button
                                className="flex-1 bg-gray-800 hover:bg-gray-700 py-3.5 rounded-xl font-bold text-gray-300 transition"
                                onClick={() => sigRef.current && sigRef.current.clear()}
                            >
                                Clear Signature
                            </button>
                            <button
                                className="flex-[2] bg-emerald-600 hover:bg-emerald-500 py-3.5 rounded-xl font-bold transition text-white shadow-lg shadow-emerald-600/30"
                                onClick={finishRegistration}
                            >
                                Complete Registration
                            </button>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
}
