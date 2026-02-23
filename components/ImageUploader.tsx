// @ts-nocheck
"use client";

import { useState, useRef } from 'react';
import { Upload, X, Camera, Aperture, RotateCw, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import Image from 'next/image';

export default function ImageUploader({ onImageSelect, selectedImage, onClear }) {
    const [isDragging, setIsDragging] = useState(false);
    const [isCameraOpen, setIsCameraOpen] = useState(false);
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const hiddenCanvasRef = useRef(null);

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (event) => {
                onImageSelect(event.target.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                onImageSelect(event.target.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const startCamera = async () => {
        setIsCameraOpen(true);
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true });
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
        } catch (err) {
            console.error("Error accessing camera:", err);
            alert("Could not access camera. Please ensure you have granted permission.");
            setIsCameraOpen(false);
        }
    };

    const stopCamera = () => {
        if (videoRef.current && videoRef.current.srcObject) {
            const stream = videoRef.current.srcObject;
            const tracks = stream.getTracks();
            tracks.forEach(track => track.stop());
            videoRef.current.srcObject = null;
        }
        setIsCameraOpen(false);
    };

    const captureImage = () => {
        if (videoRef.current && canvasRef.current) {
            const video = videoRef.current;
            const canvas = canvasRef.current;
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const context = canvas.getContext('2d');
            context.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imageDataUrl = canvas.toDataURL('image/png');
            onImageSelect(imageDataUrl);
            stopCamera();
        }
    };

    const rotateImage = (degree) => {
        if (!selectedImage) return;

        const img = new window.Image();
        img.src = selectedImage;
        img.onload = () => {
            // Create canvas if not exists
            if (!hiddenCanvasRef.current) return;

            const canvas = hiddenCanvasRef.current;
            const ctx = canvas.getContext('2d');

            // Swap dimensions for 90 degree rotations
            if (degree === 90 || degree === -90) {
                canvas.width = img.height;
                canvas.height = img.width;
            } else {
                canvas.width = img.width;
                canvas.height = img.height;
            }

            // Clear and rotate context
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.translate(canvas.width / 2, canvas.height / 2);
            ctx.rotate((degree * Math.PI) / 180);
            ctx.drawImage(img, -img.width / 2, -img.height / 2);

            onImageSelect(canvas.toDataURL());
        };
    };

    return (
        <div className="w-full max-w-xl mx-auto mb-8">
            <canvas ref={canvasRef} className="hidden" />
            <canvas ref={hiddenCanvasRef} className="hidden" />

            {/* Camera Overlay */}
            {isCameraOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4">
                    <div className="relative w-full max-w-2xl bg-gray-900 rounded-3xl overflow-hidden shadow-2xl border border-gray-700">
                        <div className="absolute top-4 right-4 z-10">
                            <button onClick={stopCamera} className="p-2 bg-black/50 hover:bg-black/70 text-white rounded-full">
                                <X className="w-6 h-6" />
                            </button>
                        </div>
                        <div className="relative aspect-video bg-black">
                            <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover transform scale-x-[-1]" />
                        </div>
                        <div className="p-6 flex justify-center bg-gray-900">
                            <button onClick={captureImage} className="p-4 rounded-full bg-white hover:bg-gray-200">
                                <Aperture className="w-8 h-8 text-black" />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {!selectedImage ? (
                <div className="space-y-4">
                    <label
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        className={cn(
                            "flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-2xl cursor-pointer transition-all duration-300 relative overflow-hidden group",
                            isDragging
                                ? "border-blue-500 bg-blue-50/10 scale-[1.02]"
                                : "border-gray-600 hover:border-blue-400 hover:bg-gray-800/30 bg-gray-900/20"
                        )}
                    >
                        <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center z-10">
                            <div className={cn("p-4 rounded-full mb-4 transition-colors", isDragging ? "bg-blue-500/20" : "bg-gray-800")}>
                                <Upload className={cn("w-6 h-6", isDragging ? "text-blue-400" : "text-gray-400")} />
                            </div>
                            <p className="mb-2 text-lg text-gray-300 font-medium">
                                <span className="font-bold text-blue-400">Upload File</span>
                            </p>
                        </div>
                        <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
                    </label>

                    <button
                        onClick={startCamera}
                        className="w-full flex items-center justify-center gap-2 p-4 rounded-2xl bg-gray-800 hover:bg-gray-700 border border-gray-700 hover:border-gray-600 transition-all duration-200 group"
                    >
                        <Camera className="w-5 h-5 text-blue-400" />
                        <span className="font-medium text-gray-200 group-hover:text-white">Open Camera</span>
                    </button>
                </div>
            ) : (
                <div className="space-y-4">
                    {/* Preview & Controls */}
                    <div className="relative group w-full h-[500px] rounded-2xl overflow-hidden border border-gray-700 bg-gray-900/50 backdrop-blur-sm shadow-xl">
                        <Image
                            src={selectedImage}
                            alt="Selected ID Card"
                            fill
                            className="object-contain p-4 transition-all duration-300"
                        />

                        <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/80 to-transparent flex items-center justify-center gap-6 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                                onClick={() => rotateImage(-90)}
                                className="bg-white/10 hover:bg-white/20 text-white p-3 rounded-full backdrop-blur-md transition-all hover:scale-110"
                                title="Rotate Left"
                            >
                                <RotateCcw className="w-6 h-6" />
                            </button>

                            <button
                                onClick={onClear}
                                className="bg-red-500/90 hover:bg-red-600 text-white p-4 rounded-full shadow-lg backdrop-blur-md hover:scale-110 transition-all"
                                title="Remove Image"
                            >
                                <X className="w-6 h-6" />
                            </button>

                            <button
                                onClick={() => rotateImage(90)}
                                className="bg-white/10 hover:bg-white/20 text-white p-3 rounded-full backdrop-blur-md transition-all hover:scale-110"
                                title="Rotate Right"
                            >
                                <RotateCw className="w-6 h-6" />
                            </button>
                        </div>
                    </div>
                    <p className="text-center text-sm text-gray-500">
                        Incorrect orientation? Use the rotate buttons above.
                    </p>
                </div>
            )}
        </div>
    );
}
