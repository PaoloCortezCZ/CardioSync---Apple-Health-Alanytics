import React, { useState } from 'react';
import { Button } from './Button';
import { parseAppleHealthExport } from '../services/appleHealthService';
import { HeartRateRecord, StepRecord, WeightRecord, EnergyRecord } from '../types';

interface ConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  // Legacy support for basic HR load or extended load
  onDataLoaded?: (data: HeartRateRecord[], source: string) => void;
  onDataLoadedExtended?: (
      hr: HeartRateRecord[], 
      steps: StepRecord[], 
      weight: WeightRecord[], 
      energy: EnergyRecord[], 
      source: string
  ) => void;
}

export const ConnectModal: React.FC<ConnectModalProps> = ({ isOpen, onClose, onDataLoaded, onDataLoadedExtended }) => {
  const [activeTab, setActiveTab] = useState<'cloud' | 'file'>('cloud');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCloudConnect = () => {
    setIsLoading(true);
    setError(null);
    setTimeout(() => {
      setIsLoading(false);
      setError("Unable to establish direct HealthKit bridge from browser. Please use the File Import method for real data, or continue to see the demo.");
    }, 2000);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    setError(null);

    try {
      const { hrRecords, stepRecords, weightRecords, energyRecords } = await parseAppleHealthExport(file);
      
      if (onDataLoadedExtended) {
          onDataLoadedExtended(hrRecords, stepRecords, weightRecords, energyRecords, 'Apple Health (Import)');
      } else if (onDataLoaded) {
          onDataLoaded(hrRecords, 'Apple Health (Import)');
      }
      onClose();
    } catch (err: any) {
      setError(err.message || "Failed to parse file. Please ensure it is a valid export.xml");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="bg-slate-800/50 p-6 border-b border-slate-700/50 flex justify-between items-center">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
                <svg viewBox="0 0 38 33" fill="none" className="w-6 h-6">
                    <path d="M11.967 7.746c.148-.466.726-2.227 1.76-3.414C15.118 2.72 17.07 2 18.995 2c2.043 0 3.737.669 5.093 1.942.33.296.64.63.928.986.643-1.048 1.558-1.928 2.656-2.52C28.908 1.745 30.56 1.666 32.12 2.19c2.81.94 4.88 3.515 5.253 6.556.12.98.026 2.062-.27 3.238-.934 3.737-3.666 7.647-7.614 11.235-3.328 3.025-7.14 5.385-10.493 7.792-3.353-2.407-7.165-4.767-10.492-7.792-3.95-3.588-6.68-7.498-7.615-11.235-.296-1.176-.39-2.258-.27-3.238C1.037 4.545 3.996 1.748 7.37 1.88c1.685.066 3.275.766 4.597 2.022l.002-.002z" fill="#fa2a55"/>
                </svg>
             </div>
             <div>
               <h2 className="text-xl font-bold text-white">Connect Apple Health</h2>
               <p className="text-xs text-slate-400">Sync with iCloud or Import Data</p>
             </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-700/50">
          <button 
            className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === 'cloud' ? 'text-rose-400 border-b-2 border-rose-500 bg-slate-800/30' : 'text-slate-400 hover:text-white'}`}
            onClick={() => setActiveTab('cloud')}
          >
            Cloud Sync
          </button>
          <button 
             className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === 'file' ? 'text-rose-400 border-b-2 border-rose-500 bg-slate-800/30' : 'text-slate-400 hover:text-white'}`}
             onClick={() => setActiveTab('file')}
          >
            File Import
          </button>
        </div>

        <div className="p-6 min-h-[250px] flex flex-col justify-between">
           {activeTab === 'cloud' ? (
             <div className="space-y-4">
                <div className="text-center space-y-2 mb-6">
                   <div className="w-16 h-16 bg-slate-800 rounded-full mx-auto flex items-center justify-center mb-4">
                      <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
                      </svg>
                   </div>
                   <p className="text-sm text-slate-300">
                     Connect directly to your iCloud Health container. <br/>
                     <span className="text-xs text-slate-500">Requires HealthKit Entitlement (Native Only)</span>
                   </p>
                </div>
                {error && (
                  <div className="bg-amber-900/20 text-amber-200 text-xs p-3 rounded border border-amber-900/50">
                    ⚠️ {error}
                  </div>
                )}
                <Button 
                  onClick={handleCloudConnect} 
                  isLoading={isLoading} 
                  className="w-full justify-center"
                >
                  Continue with Apple ID
                </Button>
             </div>
           ) : (
              <div className="space-y-4">
                 <div className="text-center mb-4">
                    <p className="text-sm text-slate-300 mb-2">
                      Import your <strong>export.xml</strong> file from the Health app.
                    </p>
                    <p className="text-xs text-slate-500">
                      Supports: Heart Rate, Step Count, Weight, Active Energy
                    </p>
                 </div>

                 <div className="relative group cursor-pointer">
                    <div className="border-2 border-dashed border-slate-700 rounded-xl p-8 text-center hover:border-rose-500/50 transition-colors bg-slate-800/20">
                       <input 
                         type="file" 
                         accept=".xml" 
                         onChange={handleFileChange}
                         disabled={isLoading}
                         className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                       />
                       {isLoading ? (
                         <div className="flex flex-col items-center">
                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-rose-500 mb-2"></div>
                            <span className="text-sm text-slate-400">Parsing XML...</span>
                         </div>
                       ) : (
                         <>
                            <svg className="w-8 h-8 text-slate-500 mx-auto mb-2 group-hover:text-rose-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <span className="text-sm text-slate-400 group-hover:text-slate-200">
                               Click to select file
                            </span>
                         </>
                       )}
                    </div>
                 </div>
                 {error && (
                   <p className="text-xs text-red-400 text-center">{error}</p>
                 )}
              </div>
           )}
        </div>
      </div>
    </div>
  );
};