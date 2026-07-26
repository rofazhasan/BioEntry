import React, { useEffect, useState } from 'react';
import { Github, Linkedin, Code2, Globe, Cpu, Laptop, ShieldCheck } from 'lucide-react';

export default function About() {
    const [sysInfo, setSysInfo] = useState(null);

    useEffect(() => {
        if (window.api && window.api.getSystemInfo) {
            window.api.getSystemInfo().then(setSysInfo);
        }
    }, []);

    const openLink = (url) => {
        window.open(url, '_blank');
    };

    return (
        <div className="h-full w-full p-8 fade-in flex flex-col items-center justify-center relative overflow-y-auto">

            {/* Ambient Background Glow */}
            <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-[120px] -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
            <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-purple-500/10 rounded-full blur-[120px] translate-x-1/2 translate-y-1/2 pointer-events-none" />

            {/* Profile & System Card */}
            <div className="bg-white/5 border border-white/10 backdrop-blur-2xl p-8 sm:p-10 rounded-3xl max-w-2xl w-full shadow-2xl relative z-10 text-center space-y-6">

                {/* Avatar / Icon */}
                <div className="w-20 h-20 bg-gradient-to-tr from-blue-500 to-purple-600 rounded-2xl mx-auto flex items-center justify-center shadow-xl shadow-blue-500/20">
                    <Code2 className="w-10 h-10 text-white" />
                </div>

                <div>
                    <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">BioEntry Pro</h1>
                    <p className="text-cyan-400 font-mono text-xs sm:text-sm mt-1">v6.0 Enterprise Universal Edition</p>
                </div>

                <div className="w-full h-px bg-white/10" />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
                    <div>
                        <h3 className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-3">Developer</h3>
                        <div className="text-lg font-bold text-white">Md. Rofaz Hasan Rafiu</div>
                        <div className="text-xs text-gray-400 mt-0.5">Full Stack Developer & AI Engineer</div>

                        <div className="flex gap-3 mt-4">
                            <button
                                onClick={() => openLink('https://www.linkedin.com/in/md-rofaz-hasan-rafiu')}
                                className="p-2.5 bg-blue-600/20 hover:bg-blue-600 text-blue-400 hover:text-white rounded-xl transition-all"
                                title="LinkedIn Profile"
                            >
                                <Linkedin className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => openLink('https://github.com/rofazhasan')}
                                className="p-2.5 bg-gray-600/20 hover:bg-black text-gray-300 hover:text-white rounded-xl transition-all"
                                title="GitHub Profile"
                            >
                                <Github className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    <div>
                        <h3 className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-3">System Environment</h3>
                        {sysInfo ? (
                            <ul className="space-y-2 text-xs font-mono text-gray-300">
                                <li className="flex items-center gap-2">
                                    <Laptop className="w-4 h-4 text-cyan-400" /> Platform: <span className="text-white font-bold">{sysInfo.platform.toUpperCase()} ({sysInfo.arch})</span>
                                </li>
                                <li className="flex items-center gap-2">
                                    <Cpu className="w-4 h-4 text-emerald-400" /> Cores: <span className="text-white font-bold">{sysInfo.cpus} CPU Cores ({sysInfo.totalMemGB} GB RAM)</span>
                                </li>
                                <li className="flex items-center gap-2">
                                    <ShieldCheck className="w-4 h-4 text-purple-400" /> Electron: <span className="text-white font-bold">v{sysInfo.electronVersion}</span>
                                </li>
                                <li className="flex items-center gap-2">
                                    <Globe className="w-4 h-4 text-blue-400" /> Chromium: <span className="text-white font-bold">v{sysInfo.chromeVersion}</span>
                                </li>
                            </ul>
                        ) : (
                            <div className="text-xs text-gray-500 font-mono">Loading system parameters...</div>
                        )}
                    </div>
                </div>

                <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center text-[11px] text-gray-500 font-mono gap-2">
                    <div>© 2024-2026 BioEntry Systems. All Rights Reserved.</div>
                    <div className="text-emerald-400 font-bold">Universal macOS & Multi-GPU Ready</div>
                </div>

            </div>
        </div>
    );
}
