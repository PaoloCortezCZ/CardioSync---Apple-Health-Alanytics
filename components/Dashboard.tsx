import React, { useEffect, useState, useMemo } from 'react';
import { Card } from './Card';
import { Button } from './Button';
import { Charts } from './Charts';
import { Notification, NotificationType } from './Notification';
import { ConnectModal } from './ConnectModal'; 
import { HeartRateRecord, DailyStat, AnalysisResponse, StepRecord, WeightRecord, EnergyRecord } from '../types';
import { generateMockData, aggregateDailyStats } from '../services/mockData';
import { analyzeHeartRateData } from '../services/geminiService';

type TimeRange = 'Today' | 'Week' | 'Month' | 'Year' | '5 Years';

interface DashboardProps {
  initialHR?: HeartRateRecord[];
  initialSteps?: StepRecord[];
  initialWeight?: WeightRecord[];
  initialEnergy?: EnergyRecord[];
  initialSource?: string;
  isDark: boolean;
  toggleTheme: () => void;
  onLogout: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ 
  initialHR, 
  initialSteps, 
  initialWeight,
  initialEnergy,
  initialSource, 
  isDark, 
  toggleTheme,
  onLogout 
}) => {
  const [hrData, setHrData] = useState<HeartRateRecord[]>([]);
  const [stepData, setStepData] = useState<StepRecord[]>([]);
  const [weightData, setWeightData] = useState<WeightRecord[]>([]);
  const [energyData, setEnergyData] = useState<EnergyRecord[]>([]);
  
  // Removed explicit stats state, now derived from memo
  
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  const [timeRange, setTimeRange] = useState<TimeRange>('Month');
  const [currentViewDate, setCurrentViewDate] = useState<Date>(new Date());
  const [dataSource, setDataSource] = useState<string>(initialSource || 'Demo Data');
  
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState<string>('All');

  const [notification, setNotification] = useState<{message: string, type: NotificationType, isVisible: boolean}>({ 
    message: '', type: 'info', isVisible: false 
  });

  const showNotification = (message: string, type: NotificationType) => {
    setNotification({ message, type, isVisible: true });
  };

  useEffect(() => {
    if (initialHR && initialHR.length > 0) {
      setHrData(initialHR);
      setStepData(initialSteps || []);
      setWeightData(initialWeight || []);
      setEnergyData(initialEnergy || []);
      // currentViewDate will be updated by the selection effect below
    } else {
      const { hrRecords, stepRecords, weightRecords, energyRecords } = generateMockData(365 * 5);
      setHrData(hrRecords);
      setStepData(stepRecords);
      setWeightData(weightRecords);
      setEnergyData(energyRecords);
    }
  }, [initialHR, initialSteps, initialWeight, initialEnergy]);

  // Extract unique devices from the full dataset
  const devices = useMemo(() => {
    const sources = new Set<string>();
    const collect = (data: {sourceName: string}[]) => {
      data.forEach(r => {
        if (r.sourceName && !r.sourceName.toLowerCase().includes('unknown') && !r.sourceName.toLowerCase().includes('iphone')) {
           sources.add(r.sourceName);
        }
      });
    };
    collect(hrData);
    collect(stepData);
    return Array.from(sources).sort();
  }, [hrData, stepData]);

  // Derived filtered data and stats based on selectedDevice
  const { sourceFilteredHR, sourceFilteredSteps, sourceFilteredStats } = useMemo(() => {
    const filterFn = (r: { sourceName: string }) => selectedDevice === 'All' || r.sourceName === selectedDevice;
    
    const fHR = hrData.filter(filterFn);
    const fSteps = stepData.filter(filterFn);
    const fWeight = weightData.filter(filterFn);
    const fEnergy = energyData.filter(filterFn);
    
    // Re-aggregate daily stats based on the source-filtered data
    const fStats = aggregateDailyStats(fHR, fSteps, fWeight, fEnergy);
    
    return {
        sourceFilteredHR: fHR,
        sourceFilteredSteps: fSteps,
        sourceFilteredStats: fStats
    };
  }, [hrData, stepData, weightData, energyData, selectedDevice]);

  // Reset view to latest data when device changes or data loads
  useEffect(() => {
      if (sourceFilteredHR.length > 0) {
          setCurrentViewDate(new Date(sourceFilteredHR[sourceFilteredHR.length - 1].timestamp));
      }
  }, [sourceFilteredHR, selectedDevice]);

  const handleNavigate = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentViewDate);
    const multiplier = direction === 'next' ? 1 : -1;
    switch (timeRange) {
      case 'Today': newDate.setDate(newDate.getDate() + multiplier); break;
      case 'Week': newDate.setDate(newDate.getDate() + (multiplier * 7)); break;
      case 'Month': newDate.setMonth(newDate.getMonth() + multiplier); break;
      case 'Year': newDate.setFullYear(newDate.getFullYear() + multiplier); break;
      case '5 Years': newDate.setFullYear(newDate.getFullYear() + (multiplier * 5)); break;
    }
    setCurrentViewDate(newDate);
    setAnalysis(null);
  };

  const getFilteredData = () => {
    if (sourceFilteredHR.length === 0 && sourceFilteredSteps.length === 0) {
        return { filteredHR: [], filteredSteps: [], filteredStats: [], startDate: new Date(), endDate: new Date() };
    }

    const endDate = new Date(currentViewDate);
    endDate.setHours(23, 59, 59, 999);
    let startDate = new Date(endDate);
    
    switch (timeRange) {
      case 'Today': startDate.setHours(0, 0, 0, 0); break;
      case 'Week': startDate.setDate(endDate.getDate() - 6); startDate.setHours(0, 0, 0, 0); break;
      case 'Month': startDate.setDate(endDate.getDate() - 29); startDate.setHours(0, 0, 0, 0); break;
      case 'Year': startDate.setFullYear(endDate.getFullYear() - 1); startDate.setHours(0, 0, 0, 0); break;
      case '5 Years': startDate.setFullYear(endDate.getFullYear() - 5); startDate.setHours(0, 0, 0, 0); break;
    }

    const filteredHR = sourceFilteredHR.filter(r => {
      const d = new Date(r.timestamp);
      return d >= startDate && d <= endDate;
    });
    const filteredSteps = sourceFilteredSteps.filter(r => {
      const d = new Date(r.timestamp);
      return d >= startDate && d <= endDate;
    });
    const filteredStats = sourceFilteredStats.filter(s => {
       const [y, m, d] = s.date.split('-').map(Number);
       const sDate = new Date(y, m - 1, d, 12, 0, 0);
       return sDate >= startDate && sDate <= endDate;
    });
    return { filteredHR, filteredSteps, filteredStats, startDate, endDate };
  };

  const { filteredHR, filteredSteps, filteredStats, startDate, endDate } = getFilteredData();

  const handleAnalysis = async () => {
    setIsAnalyzing(true);
    try {
      const result = await analyzeHeartRateData(filteredStats);
      setAnalysis(result);
      if (result.anomalies && result.anomalies.length > 0) {
        showNotification(`${result.anomalies.length} Anomalies detected.`, 'warning');
      }
    } catch (e) {
      showNotification("Analysis failed.", 'error');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleImportData = (hr: HeartRateRecord[], steps: StepRecord[], weight: WeightRecord[], energy: EnergyRecord[], source: string) => {
      setHrData(hr);
      setStepData(steps || []);
      setWeightData(weight || []);
      setEnergyData(energy || []);
      // Memo will handle stats update
      setDataSource(source);
      setAnalysis(null);
      showNotification("New dataset loaded.", 'success');
  };

  const currentStat = filteredStats.length > 0 
    ? {
        resting: Math.round(filteredStats.reduce((acc, curr) => acc + (curr.resting || 0), 0) / filteredStats.length),
        max: Math.max(...filteredStats.map(s => s.max)),
        totalSteps: filteredStats.reduce((acc, curr) => acc + (curr.totalSteps || 0), 0),
        totalEnergy: filteredStats.reduce((acc, curr) => acc + (curr.totalEnergy || 0), 0),
        avgWeight: filteredStats[filteredStats.length-1].avgWeight 
      }
    : { resting: '--', max: '--', totalSteps: 0, totalEnergy: 0, avgWeight: 0 };
    
  const avgSteps = filteredStats.length > 0 ? Math.round(currentStat.totalSteps / filteredStats.length) : 0;

  const getDateLabel = () => {
    const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: '2-digit' };
    return `${startDate.toLocaleDateString(undefined, opts)} - ${endDate.toLocaleDateString(undefined, opts)}`;
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-gray-50 dark:bg-slate-900 transition-colors duration-300">
      <Notification message={notification.message} type={notification.type} isVisible={notification.isVisible} onClose={() => setNotification(p => ({...p, isVisible: false}))} />
      
      {/* 1. Header (Compact) */}
      <header className="h-14 shrink-0 border-b border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between px-6 z-20">
         <div className="flex items-center gap-3 overflow-hidden">
             <div className="w-8 h-8 shrink-0 rounded-lg bg-gradient-to-br from-rose-500 to-orange-500 flex items-center justify-center shadow-sm">
                <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
             </div>
             <span className="font-bold text-lg text-slate-800 dark:text-slate-100 hidden sm:block shrink-0">CardioSync</span>
             
             {/* Data Source Badge */}
             <div className="ml-4 px-2 py-1 bg-gray-100 dark:bg-slate-800 rounded text-xs text-slate-500 border border-gray-200 dark:border-slate-700 flex items-center gap-2 shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                {dataSource}
             </div>

             {/* Devices List (Interactive Filter) */}
             <div className="hidden md:flex items-center gap-2 ml-2 overflow-x-auto no-scrollbar pl-2 border-l border-slate-200 dark:border-slate-700">
                 <button 
                    onClick={() => setSelectedDevice('All')}
                    className={`whitespace-nowrap px-2 py-0.5 rounded-md border text-[10px] font-medium transition-colors ${
                        selectedDevice === 'All' 
                        ? 'bg-rose-500 border-rose-500 text-white' 
                        : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                 >
                    All Sources
                 </button>
                 {devices.map((device, idx) => (
                     <button 
                        key={idx} 
                        onClick={() => setSelectedDevice(device)}
                        className={`whitespace-nowrap px-2 py-0.5 rounded-md border text-[10px] font-medium transition-colors ${
                            selectedDevice === device
                            ? 'bg-rose-500 border-rose-500 text-white'
                            : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
                        }`}
                     >
                        {device}
                     </button>
                 ))}
             </div>
         </div>
         <div className="flex items-center gap-3 shrink-0">
             <button onClick={toggleTheme} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400">
                {isDark ? '☀️' : '🌙'}
             </button>
             <Button variant="secondary" onClick={() => setIsConnectModalOpen(true)} className="!py-1.5 !text-xs hidden sm:flex">Import New</Button>
             <button onClick={onLogout} className="text-xs text-rose-500 hover:underline ml-1">Exit</button>
         </div>
      </header>

      {/* 2. Main Content Grid - Auto Height */}
      <main className="flex-1 overflow-hidden p-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-full">
            
            {/* Left Column: Visuals (Stats + Charts) */}
            <div className="lg:col-span-9 flex flex-col h-full gap-4">
                
                {/* A. Top Stats Row */}
                <div className="grid grid-cols-4 gap-4 shrink-0 h-20">
                    <Card className="flex flex-col justify-center !p-3">
                      <span className="text-xs text-slate-500 uppercase">Resting HR</span>
                      <span className="text-xl font-bold text-rose-500">{currentStat.resting}<span className="text-xs text-slate-400 ml-1">bpm</span></span>
                    </Card>
                    <Card className="flex flex-col justify-center !p-3">
                      <span className="text-xs text-slate-500 uppercase">Peak HR</span>
                      <span className="text-xl font-bold text-slate-800 dark:text-white">{currentStat.max}<span className="text-xs text-slate-400 ml-1">bpm</span></span>
                    </Card>
                    <Card className="flex flex-col justify-center !p-3">
                      <div className="flex justify-between items-center">
                          <span className="text-xs text-slate-500 uppercase">{timeRange === 'Today' ? 'Steps' : 'Avg Steps'}</span>
                          <span className="text-[10px] text-slate-400 bg-slate-100 dark:bg-slate-700 px-1 rounded">{Math.round(currentStat.totalEnergy).toLocaleString()} kcal</span>
                      </div>
                      <span className="text-xl font-bold text-emerald-500">{timeRange === 'Today' ? currentStat.totalSteps.toLocaleString() : avgSteps.toLocaleString()}</span>
                    </Card>
                    <Card className="flex flex-col justify-center !p-3">
                      <span className="text-xs text-slate-500 uppercase">Weight</span>
                      <span className="text-xl font-bold text-blue-500">{currentStat.avgWeight || '--'}<span className="text-xs text-slate-400 ml-1">kg</span></span>
                    </Card>
                </div>

                {/* B. Main Chart Area */}
                <Card className="flex-1 min-h-0 flex flex-col !p-4 !pb-2">
                    {/* Toolbar */}
                    <div className="flex justify-between items-center mb-2 shrink-0">
                       <div className="flex items-center gap-2">
                          <button onClick={() => handleNavigate('prev')} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-slate-700 text-slate-400"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg></button>
                          <span className="text-sm font-medium text-slate-700 dark:text-slate-200 min-w-[140px] text-center">{getDateLabel()}</span>
                          <button onClick={() => handleNavigate('next')} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-slate-700 text-slate-400"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg></button>
                       </div>
                       <div className="flex bg-gray-100 dark:bg-slate-800 p-0.5 rounded-lg">
                          {(['Today', 'Week', 'Month', 'Year', '5 Years'] as TimeRange[]).map(range => (
                              <button key={range} onClick={() => { setTimeRange(range); setAnalysis(null); }} 
                                className={`px-2 py-0.5 text-[10px] sm:text-xs rounded font-medium transition-all ${timeRange === range ? 'bg-white dark:bg-slate-600 shadow text-slate-900 dark:text-white' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'}`}>
                                {range}
                              </button>
                          ))}
                       </div>
                    </div>
                    
                    {/* Charts Component consumes remaining height */}
                    <div className="flex-1 min-h-0">
                       <Charts data={filteredStats} rawHR={filteredHR} rawSteps={filteredSteps} timeRange={timeRange} isDark={isDark} />
                    </div>
                </Card>
            </div>

            {/* Right Column: AI Insights */}
            <div className="lg:col-span-3 flex flex-col h-full">
                <Card className="h-full flex flex-col !p-0 overflow-hidden border-rose-100 dark:border-rose-900/30 shadow-none">
                    <div className="p-4 border-b border-gray-100 dark:border-slate-700 flex justify-between items-center bg-rose-50/50 dark:bg-rose-900/10">
                        <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                           <span className="text-rose-500">✦</span> Gemini AI
                        </h3>
                        {analysis ? (
                           <button onClick={handleAnalysis} disabled={isAnalyzing} className="text-xs font-medium text-rose-500 hover:underline">Refresh</button>
                        ) : (
                           <Button onClick={handleAnalysis} isLoading={isAnalyzing} className="!py-1 !px-3 !text-xs">Analyze</Button>
                        )}
                    </div>
                    
                    <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                        {!analysis && !isAnalyzing && (
                            <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 p-4 opacity-60">
                                <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3">✨</div>
                                <p className="text-sm">Tap Analyze to detect anomalies and correlations.</p>
                            </div>
                        )}
                        
                        {isAnalyzing && (
                            <div className="space-y-4 p-2">
                                <div className="h-20 bg-gray-100 dark:bg-slate-800 rounded animate-pulse"></div>
                                <div className="h-32 bg-gray-100 dark:bg-slate-800 rounded animate-pulse"></div>
                                <div className="h-20 bg-gray-100 dark:bg-slate-800 rounded animate-pulse"></div>
                            </div>
                        )}

                        {analysis && (
                            <div className="space-y-5">
                                <div>
                                    <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Summary</h4>
                                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed bg-gray-50 dark:bg-slate-800/50 p-3 rounded-lg border border-gray-100 dark:border-slate-700">
                                        {analysis.summary}
                                    </p>
                                </div>

                                {analysis.anomalies.length > 0 && (
                                    <div>
                                        <h4 className="text-[10px] font-bold text-amber-500 uppercase tracking-wider mb-2">Anomalies</h4>
                                        <ul className="space-y-2">
                                            {analysis.anomalies.map((a, i) => (
                                                <li key={i} className="text-xs bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-200 p-2 rounded border border-amber-100 dark:border-amber-900/30">
                                                    ⚠️ {a}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                <div>
                                    <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Insights</h4>
                                    <ul className="space-y-2">
                                        {analysis.insights.map((insight, i) => (
                                            <li key={i} className="text-xs text-slate-600 dark:text-slate-400 flex gap-2">
                                                <span className="text-rose-400 shrink-0">•</span>
                                                {insight}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                                
                                <div>
                                    <h4 className="text-[10px] font-bold text-emerald-500 uppercase tracking-wider mb-2">Recommendations</h4>
                                    <ul className="space-y-2">
                                        {analysis.recommendations.map((rec, i) => (
                                            <li key={i} className="text-xs text-slate-600 dark:text-slate-400 flex gap-2">
                                                <span className="text-emerald-500 shrink-0">✓</span>
                                                {rec}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        )}
                    </div>
                </Card>
            </div>
        </div>
      </main>
      
      <ConnectModal 
        isOpen={isConnectModalOpen} 
        onClose={() => setIsConnectModalOpen(false)}
        onDataLoadedExtended={(hr, steps, weight, energy, src) => handleImportData(hr, steps, weight, energy, src)}
      />
    </div>
  );
};