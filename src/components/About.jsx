import React from 'react';
import { Github, Linkedin, Code2, Globe, Cpu } from 'lucide-react';

export default function About() {

    const openLink = (url) => {
        // Use Electron shell via simple window.open for now (safest)
        window.open(url, '_blank');
    };

    return (
        <div className="h-full w-full p-10 fade-in flex flex-col items-center justify-center relative overflow-hidden">

            {/* Background Decor */}
            <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-[100px] -translate-x-1/2 -translate-y-1/2" />
            <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-purple-500/10 rounded-full blur-[100px] translate-x-1/2 translate-y-1/2" />

            {/* Profile Card */}
            <div className="bg-white/5 border border-white/10 backdrop-blur-xl p-10 rounded-3xl max-w-2xl w-full shadow-2xl relative z-10 text-center">

                {/* Avatar / Icon */}
                <div className="w-24 h-24 bg-gradient-to-tr from-blue-500 to-purple-600 rounded-full mx-auto mb-6 flex items-center justify-center shadow-lg shadow-blue-500/30">
                    <Code2 className="w-10 h-10 text-white" />
                </div>

                <h1 className="text-4xl font-bold text-white mb-2">BioEntry Pro</h1>
                <p className="text-blue-300 font-mono mb-8">v5.0 Enterprise Edition</p>

                <div className="w-full h-px bg-white/10 mb-8" />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left mb-10">
                    <div>
                        <h3 className="text-gray-400 text-sm font-bold uppercase tracking-wider mb-4">Developed By</h3>
                        <div className="text-xl font-bold text-white">Md. Rofaz Hasan Rafiu</div>
                        <div className="text-sm text-gray-500 mt-1">Full Stack Developer & AI Engineer</div>

                        <div className="flex gap-4 mt-4">
                            <button onClick={() => openLink('https://www.linkedin.com/in/md-rofaz-hasan-rafiu')} className="p-2 bg-blue-600/20 hover:bg-blue-600 text-blue-400 hover:text-white rounded-lg transition-all">
                                <Linkedin className="w-5 h-5" />
                            </button>
                            <button onClick={() => openLink('https://github.com/rofazhasan')} className="p-2 bg-gray-600/20 hover:bg-black text-gray-400 hover:text-white rounded-lg transition-all">
                                <Github className="w-5 h-5" />
                            </button>
                        </div>
                    </div>

                    <div>
                        <h3 className="text-gray-400 text-sm font-bold uppercase tracking-wider mb-4">Tech Stack</h3>
                        <ul className="space-y-2">
                            <li className="flex items-center gap-2 text-gray-300">
                                <Globe className="w-4 h-4 text-green-400" /> Electron & React
                            </li>
                            <li className="flex items-center gap-2 text-gray-300">
                                <Cpu className="w-4 h-4 text-orange-400" /> TensorFlow.js (Human)
                            </li>
                            <li className="flex items-center gap-2 text-gray-300">
                                <div className="w-4 h-4 rounded bg-blue-400 flex items-center justify-center text-[10px] font-bold text-black">JS</div>
                                Pure JavaScript Architecture
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="text-xs text-gray-600 font-mono">
                    © 2024-2025 All Rights Reserved. BioEntry Systems.
                </div>

            </div>
        </div>
    );
}
