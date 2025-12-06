import React, { useState } from 'react';
import { Button } from './Button';
import { parseAppleHealthExport } from '../services/appleHealthService';
import { HeartRateRecord, StepRecord, WeightRecord, EnergyRecord } from '../types';

interface WelcomeProps {
  onDemoStart: () => void;
  onFileLoaded: (hr: HeartRateRecord[], steps: StepRecord[], weight: WeightRecord[], energy: EnergyRecord[], sourceName: string) => void;
  isDark: boolean;
  toggleTheme: () => void;
}

export const Welcome: React.FC<WelcomeProps> = ({ onDemoStart, onFileLoaded, isDark, toggleTheme }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const processFile = async (file: File) => {
    setIsLoading(true);
    setError(null);
    try {
      const { hrRecords, stepRecords, weightRecords, energyRecords } = await parseAppleHealthExport(file);
      onFileLoaded(hrRecords, stepRecords, weightRecords, energyRecords, 'Apple Health Import');
    } catch (err: any) {
      setError(err.message || "Failed to parse file.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden transition-colors duration-300">
      {/* Background Ambience */}
      <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-rose-500/20 rounded-full blur-[100px] -translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-blue-500/20 rounded-full blur-[100px] translate-x-1/2 translate-y-1/2 pointer-events-none"></div>
      
      {/* Theme Toggle in Corner */}
      <button 
        onClick={toggleTheme}
        className="absolute top-6 right-6 p-2 rounded-full bg-white/10 hover:bg-black/5 dark:bg-black/20 dark:hover:bg-white/10 backdrop-blur-sm transition-all"
      >
        {isDark ? (
           <svg className="w-5 h-5 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
           </svg>
        ) : (
           <svg className="w-5 h-5 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
           </svg>
        )}
      </button>

      <div className="w-full max-w-2xl px-6 relative z-10 flex flex-col items-center">
        
        {/* Branding */}
        <div className="text-center mb-8">
           <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-tr from-rose-500 to-orange-500 shadow-xl shadow-rose-500/20 mb-6">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
           </div>
           <h1 className="text-4xl font-extrabold text-slate-900 dark:text-white mb-3 tracking-tight">CardioSync</h1>
           <p className="text-lg text-slate-600 dark:text-slate-400 max-w-md mx-auto">
             Unified Analytics for your Apple Watch & Casio G-Shock. <br/>
             <span className="text-sm opacity-75">Powered by Gemini 2.5</span>
           </p>
        </div>

        {/* Action Area */}
        <div className="w-full bg-white/50 dark:bg-slate-800/50 backdrop-blur-xl rounded-3xl border border-slate-200 dark:border-slate-700 shadow-2xl p-2">
            <div 
              className={`
                relative rounded-2xl border-2 border-dashed transition-all duration-300 p-10 text-center
                ${isDragging 
                  ? 'border-rose-500 bg-rose-50/50 dark:bg-rose-900/10' 
                  : 'border-slate-300 dark:border-slate-600 hover:border-rose-400 dark:hover:border-slate-500'
                }
              `}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
               {isLoading ? (
                 <div className="py-8">
                    <div className="w-12 h-12 border-4 border-rose-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-lg font-medium text-slate-700 dark:text-slate-200">Processing Health Data...</p>
                 </div>
               ) : (
                 <>
                   <div className="w-16 h-16 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl">
                      📂
                   </div>
                   <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Drop your Apple Health XML</h3>
                   <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
                      Drag and drop your <code className="bg-slate-200 dark:bg-slate-800 px-1 py-0.5 rounded text-rose-500">export.xml</code> file here to analyze your history instantly.
                   </p>
                   
                   <div className="flex flex-col sm:flex-row gap-3 justify-center">
                      <div className="relative overflow-hidden inline-block">
                        <Button variant="primary">
                          Select File
                        </Button>
                        <input 
                          type="file" 
                          accept=".xml" 
                          onChange={handleFileSelect}
                          className="absolute inset-0 opacity-0 cursor-pointer" 
                        />
                      </div>
                      <Button variant="secondary" onClick={onDemoStart}>
                        View Demo Dashboard
                      </Button>
                   </div>
                 </>
               )}
            </div>
            
            {error && (
              <div className="mt-4 mx-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-600 dark:text-red-300 text-sm text-center">
                {error}
              </div>
            )}
        </div>
        
        <p className="mt-8 text-xs text-slate-400 text-center">
          Data is processed locally in your browser. No personal health data is stored on our servers.
        </p>

      </div>
    </div>
  );
};