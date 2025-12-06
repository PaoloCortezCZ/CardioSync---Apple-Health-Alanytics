import React, { useState, useEffect } from 'react';
import { Welcome } from './components/Welcome';
import { Dashboard } from './components/Dashboard';
import { AppState, HeartRateRecord, StepRecord, WeightRecord, EnergyRecord } from './types';
import { generateMockData } from './services/mockData';

function App() {
  const [appState, setAppState] = useState<AppState>(AppState.LOGIN); 
  const [isDark, setIsDark] = useState(true);
  
  const [initialHR, setInitialHR] = useState<HeartRateRecord[]>([]);
  const [initialSteps, setInitialSteps] = useState<StepRecord[]>([]);
  const [initialWeight, setInitialWeight] = useState<WeightRecord[]>([]);
  const [initialEnergy, setInitialEnergy] = useState<EnergyRecord[]>([]);
  const [dataSource, setDataSource] = useState<string>('');

  useEffect(() => {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
       setIsDark(false);
    }
  }, []);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  const toggleTheme = () => setIsDark(!isDark);

  const handleDemoStart = () => {
    const { hrRecords, stepRecords, weightRecords, energyRecords } = generateMockData(365 * 5);
    setInitialHR(hrRecords);
    setInitialSteps(stepRecords);
    setInitialWeight(weightRecords);
    setInitialEnergy(energyRecords);
    setDataSource('Demo Data');
    setAppState(AppState.DASHBOARD);
  };

  const handleFileLoaded = (hr: HeartRateRecord[], steps: StepRecord[], weight: WeightRecord[], energy: EnergyRecord[], source: string) => {
    setInitialHR(hr);
    setInitialSteps(steps);
    setInitialWeight(weight);
    setInitialEnergy(energy);
    setDataSource(source);
    setAppState(AppState.DASHBOARD);
  };

  const handleLogout = () => {
    setAppState(AppState.LOGIN);
    setInitialHR([]);
    setInitialSteps([]);
    setInitialWeight([]);
    setInitialEnergy([]);
  };

  return (
    <>
      {appState === AppState.LOGIN ? (
        <Welcome 
           onDemoStart={handleDemoStart} 
           onFileLoaded={handleFileLoaded} 
           isDark={isDark}
           toggleTheme={toggleTheme}
        />
      ) : (
        <Dashboard 
           initialHR={initialHR}
           initialSteps={initialSteps}
           initialWeight={initialWeight}
           initialEnergy={initialEnergy}
           initialSource={dataSource}
           isDark={isDark}
           toggleTheme={toggleTheme}
           onLogout={handleLogout}
        />
      )}
    </>
  );
}

export default App;