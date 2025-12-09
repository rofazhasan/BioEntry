import React, { useState } from 'react';
import { Camera, UserPlus, ShieldCheck, BarChart3, Info } from 'lucide-react';
import Scanner from './components/Scanner';
import Registration from './components/Registration';
import Admin from './components/Admin';
import Analytics from './components/Analytics';
import About from './components/About';

function App() {
    const [activeTab, setActiveTab] = useState('scan');

    return (
        <div className="flex h-screen w-screen bg-[#0a0a0a] text-white overflow-hidden font-sans selection:bg-blue-500/30">

            {/* SIDEBAR */}
            <nav className="w-20 lg:w-64 bg-black/40 backdrop-blur-md border-r border-white/5 flex flex-col justify-between py-6 transition-all duration-300 z-50">

                <div>
                    {/* Logo */}
                    <div className="flex items-center justify-center lg:justify-start px-0 lg:px-8 mb-10 gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
                            <Camera className="w-6 h-6 text-white" />
                        </div>
                        <div className="hidden lg:block">
                            <h1 className="font-bold text-xl tracking-tight">BioEntry</h1>
                            <p className="text-xs text-gray-500 font-mono">PRO V5.0</p>
                        </div>
                    </div>

                    {/* Menu */}
                    <div className="space-y-2 px-2">
                        <NavItem id="scan" icon={<Camera />} label="Scanner" active={activeTab} set={setActiveTab} />
                        <NavItem id="register" icon={<UserPlus />} label="Register" active={activeTab} set={setActiveTab} />
                        <NavItem id="analytics" icon={<BarChart3 />} label="Analytics" active={activeTab} set={setActiveTab} />
                        <NavItem id="admin" icon={<ShieldCheck />} label="Admin" active={activeTab} set={setActiveTab} />
                    </div>
                </div>

                {/* Bottom */}
                <div className="px-2">
                    <NavItem id="about" icon={<Info />} label="About" active={activeTab} set={setActiveTab} />
                </div>
            </nav>

            {/* MAIN CONTENT */}
            <main className="flex-1 relative overflow-hidden bg-gradient-to-br from-gray-900 to-black">
                {/* Ambient Glow */}
                <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-[100px] -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
                <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-purple-500/10 rounded-full blur-[100px] translate-x-1/2 translate-y-1/2 pointer-events-none" />

                {activeTab === 'scan' && <Scanner />}
                {activeTab === 'register' && <Registration />}
                {activeTab === 'analytics' && <Analytics />}
                {activeTab === 'admin' && <Admin />}
                {activeTab === 'about' && <About />}
            </main>

        </div>
    );
}

function NavItem({ id, icon, label, active, set }) {
    const isActive = active === id;
    return (
        <button
            onClick={() => set(id)}
            className={`relative w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-300 group ${isActive ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-white hover:bg-white/5'}`}
        >
            {isActive && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-blue-500 rounded-r-full shadow-[0_0_10px_#3b82f6]" />}

            <div className={`transition-transform duration-300 ${isActive ? 'scale-110 text-blue-400' : ''}`}>
                {icon}
            </div>

            <span className="hidden lg:block font-medium">{label}</span>

            {/* Tooltip for small sidebar */}
            <div className="lg:hidden absolute left-full ml-4 px-2 py-1 bg-gray-800 text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-50">
                {label}
            </div>
        </button>
    );
}

export default App;
