import React, { useRef, useState, useEffect } from 'react';
import Human from '@vladmandic/human';
import Webcam from 'react-webcam';
import SignatureCanvas from 'react-signature-canvas';

export default function Registration() {
    const webcamRef = useRef(null);
    const sigRef = useRef(null);
    const [step, setStep] = useState(0); // 0=Info, 1=Face, 2=Sign
    const [form, setForm] = useState({ name: '', designation: '' });
    const [embedding, setEmbedding] = useState(null);
    const [status, setStatus] = useState("");
    const [human, setHuman] = useState(null);

    // Init Human for Feature Extraction
    useEffect(() => {
        const h = new Human({ backend: 'webgl', modelBasePath: 'https://vladmandic.github.io/human/models/' });
        h.init().then(() => {
            setHuman(h);
            console.log("Human Init for Reg");
        });
    }, []);

    const captureFace = async () => {
        if (!human || !webcamRef.current) return;

        setStatus("Analyzing...");
        const video = webcamRef.current.video;
        const result = await human.detect(video);

        if (result.face && result.face.length > 0) {
            const face = result.face[0];
            if (face.embedding) {
                // Ensure good quality? (Optional)
                if (face.boxScore > 0.6) {
                    setEmbedding(Array.from(face.embedding)); // Convert Float32Array to regular array for IPC
                    setStatus("Face Captured Successfully!");
                    setTimeout(() => setStep(2), 1000);
                } else {
                    setStatus("Low confidence. Move closer.");
                }
            }
        } else {
            setStatus("No face detected. Try again.");
        }
    };

    const finishRegistration = async () => {
        if (sigRef.current.isEmpty()) {
            setStatus("Please sign before saving.");
            return;
        }

        const sigData = sigRef.current.getTrimmedCanvas().toDataURL('image/png');

        if (!form.name) return;

        setStatus("Saving...");

        if (window.api) {
            const res = await window.api.registerUser({
                name: form.name,
                designation: form.designation,
                embedding: embedding,
                signature: sigData
            });

            if (res.success) {
                setStatus("Complete! User Registered.");
                setTimeout(() => {
                    // Reset
                    setStep(0);
                    setForm({ name: '', designation: '' });
                    setEmbedding(null);
                    setStatus("");
                }, 2000);
            } else {
                setStatus("Error: " + res.message);
            }
        }
    };

    return (
        <div className="h-full w-full flex items-center justify-center p-10 fade-in">
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-10 rounded-3xl w-full max-w-2xl shadow-2xl">

                <h2 className="text-3xl font-bold mb-8 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                    {step === 0 ? "1. User Details" : step === 1 ? "2. Face ID" : "3. Signature"}
                </h2>

                {/* STEP 0: FORM */}
                {step === 0 && (
                    <div className="flex flex-col gap-6">
                        <div>
                            <label className="block text-gray-400 mb-2">Full Name</label>
                            <input
                                className="w-full bg-black/50 border border-white/20 rounded-xl p-4 text-xl focus:border-blue-500 outline-none transition-colors"
                                value={form.name}
                                onChange={e => setForm({ ...form, name: e.target.value })}
                                placeholder="e.g. John Doe"
                            />
                        </div>
                        <div>
                            <label className="block text-gray-400 mb-2">Designation</label>
                            <input
                                className="w-full bg-black/50 border border-white/20 rounded-xl p-4 text-xl focus:border-blue-500 outline-none transition-colors"
                                value={form.designation}
                                onChange={e => setForm({ ...form, designation: e.target.value })}
                                placeholder="e.g. Manager"
                            />
                        </div>
                        <button
                            className="bg-blue-600 hover:bg-blue-500 p-4 rounded-xl font-bold text-lg transition-all mt-4 disabled:opacity-50"
                            disabled={!form.name}
                            onClick={() => setStep(1)}
                        >
                            Continue &rarr;
                        </button>
                    </div>
                )}

                {/* STEP 1: FACE */}
                {step === 1 && (
                    <div className="flex flex-col items-center gap-6">
                        <div className="w-64 h-64 rounded-full overflow-hidden border-4 border-blue-500/50 shadow-[0_0_50px_rgba(37,99,235,0.3)] relative">
                            <Webcam
                                ref={webcamRef}
                                className="w-full h-full object-cover scale-x-[-1]"
                                mirrored={true}
                            />
                        </div>
                        <p className="text-gray-400 font-mono text-center">{status || "Look straight at the camera"}</p>
                        <button
                            className="bg-blue-600 hover:bg-blue-500 px-8 py-3 rounded-xl font-bold transition-all"
                            onClick={captureFace}
                        >
                            Capture Face ID
                        </button>
                        <button className="text-sm text-gray-500 hover:text-white" onClick={() => setStep(0)}>Back</button>
                    </div>
                )}

                {/* STEP 2: SIGNATURE */}
                {step === 2 && (
                    <div className="flex flex-col gap-6">
                        <div className="bg-white rounded-xl overflow-hidden p-1">
                            <SignatureCanvas
                                ref={sigRef}
                                penColor="black"
                                canvasProps={{ className: 'w-full h-64 bg-white', width: 600, height: 250 }}
                            />
                        </div>
                        <p className="text-red-400 text-sm">{status}</p>
                        <div className="flex gap-4">
                            <button
                                className="flex-1 bg-gray-700 hover:bg-gray-600 p-4 rounded-xl font-bold"
                                onClick={() => sigRef.current.clear()}
                            >
                                Clear
                            </button>
                            <button
                                className="flex-[2] bg-green-600 hover:bg-green-500 p-4 rounded-xl font-bold"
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
