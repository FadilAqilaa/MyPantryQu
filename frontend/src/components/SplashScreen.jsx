import React from 'react';
import { Leaf, Check } from 'lucide-react';

export default function SplashScreen({ isFading }) {
  return (
    <div
      className={`fixed inset-0 z-50 bg-[#2D7A53] flex flex-col items-center justify-center max-w-md mx-auto transition-opacity duration-500 ${
        isFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Kotak Logo dengan animasi pop-in */}
      <div className="animate-logo-pop flex flex-col items-center">
        <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center relative shadow-lg mb-4">
          <Leaf className="text-[#2D7A53]" size={40} />
          <Check className="text-white absolute" size={16} strokeWidth={3.5} />
          <span className="w-2.5 h-2.5 bg-[#A7E399] rounded-full absolute bottom-3.5 right-3.5"></span>
        </div>

        <h1 className="text-2xl font-bold text-white tracking-tight">MyPantryQ</h1>
        <p className="text-xs text-emerald-100 mt-1">Kelola bahan, kurangi terbuang</p>

        {/* Indikator titik loading */}
        <div className="flex gap-1.5 mt-8">
          <span className="w-2 h-2 bg-white/80 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
          <span className="w-2 h-2 bg-white/80 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
          <span className="w-2 h-2 bg-white/80 rounded-full animate-bounce"></span>
        </div>
      </div>
    </div>
  );
}
