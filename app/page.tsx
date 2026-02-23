// @ts-nocheck
"use client";

import { useState } from 'react';
import ImageUploader from '@/components/ImageUploader';
import TextExtractor from '@/components/TextExtractor';
import { ScanFace, Sparkles } from 'lucide-react';

export default function Home() {
    const [image, setImage] = useState(null);

    const handleImageSelect = (imageDataUrl) => {
        setImage(imageDataUrl);
    };

    const handleClear = () => {
        setImage(null);
    };

    return (
        <main className="min-h-screen bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#0f172a] text-white selection:bg-blue-500/30">
            {/* Background Effects */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-[20%] -left-[10%] w-[700px] h-[700px] rounded-full bg-blue-600/10 blur-[100px]" />
                <div className="absolute -bottom-[20%] -right-[10%] w-[600px] h-[600px] rounded-full bg-purple-600/10 blur-[100px]" />
            </div>

            <div className="relative z-10 container mx-auto px-4 py-16 flex flex-col items-center">

                {/* Header */}
                <div className="text-center mb-12 space-y-4 animate-in fade-in slide-in-from-top-4 duration-700">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-300 text-sm font-medium mb-4 backdrop-blur-sm">
                        <Sparkles className="w-4 h-4" />
                        AI-Powered OCR Technology
                    </div>

                    <h1 className="text-5xl md:text-7xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-blue-100 to-gray-400 pb-2">
                        ID Card to Text
                    </h1>

                    <p className="text-lg text-gray-400 max-w-2xl mx-auto leading-relaxed">
                        Instantly extract information from any ID card, driver's license, or document using advanced optical character recognition.
                        <span className="block mt-2 text-gray-500 text-sm">Privately processed in your browser. No data uploaded.</span>
                    </p>
                </div>

                {/* Main Interface */}
                <div className="w-full max-w-3xl">
                    <div className="bg-gray-900/30 backdrop-blur-xl border border-white/5 rounded-3xl p-1 shadow-2xl ring-1 ring-white/10">
                        <div className="bg-gray-950/50 rounded-[22px] p-6 md:p-8 min-h-[400px]">
                            <ImageUploader
                                selectedImage={image}
                                onImageSelect={handleImageSelect}
                                onClear={handleClear}
                            />

                            <TextExtractor imageSrc={image} />

                            {!image && (
                                <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
                                    {[
                                        { icon: ScanFace, title: "Smart Scanning", desc: "Auto-detects text blocks" },
                                        { icon: Sparkles, title: "High Accuracy", desc: "Powered by Tesseract.js" },
                                        { icon: Sparkles, title: "100% Private", desc: "Processing stays on device" },
                                    ].map((item, i) => (
                                        <div key={i} className="p-4 rounded-xl bg-gray-800/20 border border-gray-700/30">
                                            <item.icon className="w-8 h-8 text-blue-400 mx-auto mb-3" />
                                            <h3 className="font-semibold text-gray-200 mb-1">{item.title}</h3>
                                            <p className="text-sm text-gray-500">{item.desc}</p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
}
