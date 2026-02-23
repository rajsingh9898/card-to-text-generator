// @ts-nocheck
"use client";

import { useState, useEffect } from 'react';
import Tesseract from 'tesseract.js';
import { Copy, Check, FileText, Loader2, RefreshCw, Key, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function TextExtractor({ imageSrc }) {
    const [text, setText] = useState('');
    const [parsedData, setParsedData] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [status, setStatus] = useState('');
    const [copied, setCopied] = useState(false);
    const [groqApiKey, setGroqApiKey] = useState('');
    const [showApiSettings, setShowApiSettings] = useState(false);

    useEffect(() => {
        // Load the stored API key if it exists
        const storedKey = localStorage.getItem('groqApiKey');
        if (storedKey) {
            setGroqApiKey(storedKey);
        }
    }, []);

    const handleKeyChange = (e) => {
        const val = e.target.value;
        setGroqApiKey(val);
        localStorage.setItem('groqApiKey', val);
    };

    useEffect(() => {
        if (imageSrc) {
            handleExtract();
        }
    }, [imageSrc]);

    const handleExtract = async () => {
        if (!imageSrc) return;

        setIsLoading(true);
        setText('');
        setParsedData(null);
        setProgress(0);
        setStatus('Initializing OCR...');

        try {
            const result = await Tesseract.recognize(
                imageSrc,
                'eng',
                {
                    logger: (m) => {
                        if (m.status === 'recognizing text') {
                            setProgress(parseInt(m.progress * 100));
                            setStatus(`Recognizing text... ${parseInt(m.progress * 100)}%`);
                        } else {
                            setStatus(m.status);
                        }
                    },
                }
            );

            const extractedText = result.data.text;
            setText(extractedText);

            setStatus('Parsing with AI (Llama 3.1 8B)...');
            try {
                const response = await fetch('/api/extract', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        text: extractedText,
                        apiKey: groqApiKey // Optional override
                    })
                });

                if (response.ok) {
                    const parsedJson = await response.json();
                    setParsedData(parsedJson);
                } else {
                    const data = await response.json();
                    console.warn('AI Parsing failed, falling back:', data);
                    throw new Error('Server API error');
                }
            } catch (aiErr) {
                console.error("Falling back to basic parser:", aiErr);
                const { parseExtractedText } = await import('@/lib/textParser');
                const data = parseExtractedText(extractedText);
                setParsedData(data);
            }

            setStatus('Completed');
        } catch (err) {
            console.error(err);
            setStatus('Error occurred during extraction');
        } finally {
            setIsLoading(false);
        }
    };

    const handleCopy = () => {
        const textToCopy = parsedData?.fields.length > 0
            ? parsedData.fields.map(f => `${f.label}: ${f.value}`).join('\n')
            : text;

        navigator.clipboard.writeText(textToCopy);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    if (!imageSrc) return null;

    return (
        <div className="w-full max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">

            {/* API Settings Section */}
            <div className="mb-6 bg-gray-900/40 border border-gray-700/50 rounded-2xl overflow-hidden backdrop-blur-md">
                <button
                    onClick={() => setShowApiSettings(!showApiSettings)}
                    className="w-full flex items-center justify-between p-4 text-sm font-medium text-gray-300 hover:text-white transition-colors"
                >
                    <div className="flex items-center gap-2">
                        <Key className="w-4 h-4 text-purple-400" />
                        AI Parsing Settings
                    </div>
                    {showApiSettings ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>

                {showApiSettings && (
                    <div className="p-4 pt-0 border-t border-gray-700/50">
                        <label className="block text-xs text-gray-400 mb-2">Groq API Key (Llama 3.1 8B)</label>
                        <input
                            type="password"
                            value={groqApiKey}
                            onChange={handleKeyChange}
                            placeholder="gsk_..."
                            className="w-full bg-black/50 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all"
                        />
                        <p className="text-[11px] text-gray-500 mt-2">
                            The app natively processes data securely on your server using `.env.local`.
                            Provide an API key here only to temporarily override the global key for this session.
                        </p>
                    </div>
                )}
            </div>

            {/* Progress Section */}
            {isLoading && (
                <div className="mb-6 p-6 rounded-2xl bg-gray-900/40 border border-gray-700/50 backdrop-blur-md">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-blue-300 flex items-center gap-2">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            {status}
                        </span>
                        <span className="text-sm font-bold text-blue-400">{progress}%</span>
                    </div>
                    <div className="w-full h-2 bg-gray-700 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-300 ease-out"
                            style={{ width: `${progress}%` }}
                        />
                    </div>
                </div>
            )}

            {/* Result Section */}
            {!isLoading && (text || parsedData) && (
                <div className="space-y-6">

                    {/* Structured Data Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {parsedData.fields.map((field, index) => (
                            <DataCard key={index} label={field.label} value={field.value} />
                        ))}
                    </div>

                    {/* Raw Text / Actions */}
                    <div className="relative rounded-2xl overflow-hidden border border-gray-700 bg-gray-900/80 shadow-2xl backdrop-blur-xl">
                        <div className="flex items-center justify-between px-4 py-3 bg-gray-800/50 border-b border-gray-700">
                            <div className="flex items-center gap-2 text-gray-300">
                                <FileText className="w-5 h-5 text-blue-400" />
                                <span className="font-medium text-sm">Extracted Details</span>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={handleExtract}
                                    className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-white transition-colors"
                                    title="Re-scan"
                                >
                                    <RefreshCw className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={handleCopy}
                                    className={cn(
                                        "flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200",
                                        copied
                                            ? "bg-green-500/20 text-green-400 ring-1 ring-green-500/50"
                                            : "bg-blue-500 hover:bg-blue-600 text-white shadow-lg shadow-blue-500/20"
                                    )}
                                >
                                    {copied ? (
                                        <>
                                            <Check className="w-4 h-4" /> Copied
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="w-4 h-4" /> Copy
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Raw Text Toggle (Optional or always visible) */}
                        <div className="p-4 bg-black/20">
                            <details className="text-gray-400 text-xs cursor-pointer group">
                                <summary className="hover:text-blue-400 transition-colors select-none font-medium mb-2">View Raw Extracted Text</summary>
                                <p className="whitespace-pre-wrap text-gray-300 font-mono p-3 bg-black/30 rounded-lg border border-white/5 mt-2">
                                    {text}
                                </p>
                            </details>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function DataCard({ label, value }) {
    if (!value) return null;
    return (
        <div className="p-4 rounded-xl bg-gray-800/40 border border-gray-700/50 hover:bg-gray-800/60 transition-colors">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">{label}</h3>
            <p className="text-lg font-medium text-white break-words">{value}</p>
        </div>
    );
}
