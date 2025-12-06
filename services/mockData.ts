import { HeartRateRecord, StepRecord, WeightRecord, EnergyRecord, DailyStat } from '../types';

const generateRandomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1) + min);

// Generate 5 years of data by default for comprehensive demo
export const generateMockData = (days: number = 365 * 5): { hrRecords: HeartRateRecord[], stepRecords: StepRecord[], weightRecords: WeightRecord[], energyRecords: EnergyRecord[] } => {
  const hrRecords: HeartRateRecord[] = [];
  const stepRecords: StepRecord[] = [];
  const weightRecords: WeightRecord[] = [];
  const energyRecords: EnergyRecord[] = [];
  
  const now = new Date();
  
  // Base weight trend (sine wave)
  let currentWeight = 75; 

  for (let i = days; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    
    // Weight update (once per day or few days)
    if (i % generateRandomInt(1, 3) === 0) {
       // Slow fluctuation
       currentWeight = 75 + Math.sin(i / 180) * 3 + (Math.random() - 0.5); 
       weightRecords.push({
         timestamp: new Date(date.setHours(8, 0, 0, 0)).toISOString(),
         value: Number(currentWeight.toFixed(1)),
         sourceName: "Smart Scale"
       });
    }

    // Simulate day activity: 6AM to 11PM
    let dailySteps = 0;

    for (let hour = 6; hour <= 23; hour++) {
      
      // --- Heart Rate Logic ---
      const entriesPerHour = generateRandomInt(2, 4); 
      for (let j = 0; j < entriesPerHour; j++) {
        const minute = generateRandomInt(0, 59);
        const timestamp = new Date(date);
        timestamp.setHours(hour, minute, 0, 0);

        let baseHR = 70;
        if (hour >= 6 && hour <= 9) baseHR = 65; // Morning
        if (hour >= 17 && hour <= 19) baseHR = 95; // Workout/Commute
        if (hour >= 22) baseHR = 60; // Winding down

        const value = baseHR + generateRandomInt(-10, 40);
        const sourceName = Math.random() > 0.3 ? 'Apple Watch' : 'Casio DW-H5600';

        hrRecords.push({
          timestamp: timestamp.toISOString(),
          value,
          sourceName
        });
      }

      // --- Steps & Energy Logic ---
      // Step counts usually logged in chunks.
      // High activity hours (commute, workout) have more steps.
      let stepsInHour = 0;
      if (hour === 8 || hour === 17 || hour === 18) {
         // Commute/Workout
         stepsInHour = generateRandomInt(800, 2000);
      } else if (hour > 9 && hour < 17) {
         // Office work / light movement
         stepsInHour = generateRandomInt(50, 300);
      } else {
         stepsInHour = generateRandomInt(0, 50);
      }

      // Distribute steps in a couple of chunks per hour
      if (stepsInHour > 0) {
        dailySteps += stepsInHour;
        const chunks = generateRandomInt(1, 3);
        for(let k=0; k<chunks; k++) {
           const minute = generateRandomInt(0, 55);
           const timestamp = new Date(date);
           timestamp.setHours(hour, minute, 0, 0);
           const steps = Math.floor(stepsInHour / chunks);
           
           stepRecords.push({
             timestamp: timestamp.toISOString(),
             value: steps,
             sourceName: 'Apple Watch'
           });

           // Energy (Active Calories) roughly steps * 0.04
           energyRecords.push({
             timestamp: timestamp.toISOString(),
             value: Number((steps * 0.045).toFixed(2)), 
             sourceName: 'Apple Watch'
           });
        }
      }
    }
  }

  const sortFn = (a: {timestamp: string}, b: {timestamp: string}) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();

  return {
    hrRecords: hrRecords.sort(sortFn),
    stepRecords: stepRecords.sort(sortFn),
    weightRecords: weightRecords.sort(sortFn),
    energyRecords: energyRecords.sort(sortFn)
  };
};

export const aggregateDailyStats = (
    hrRecords: HeartRateRecord[], 
    stepRecords: StepRecord[],
    weightRecords: WeightRecord[],
    energyRecords: EnergyRecord[]
): DailyStat[] => {
  const groupedHR: Record<string, number[]> = {};
  const groupedSteps: Record<string, number> = {};
  const groupedWeight: Record<string, number[]> = {};
  const groupedEnergy: Record<string, number> = {};

  // Group HR
  hrRecords.forEach(r => {
    const dateKey = r.timestamp.split('T')[0];
    if (!groupedHR[dateKey]) groupedHR[dateKey] = [];
    groupedHR[dateKey].push(r.value);
  });

  // Group Steps
  stepRecords.forEach(r => {
    const dateKey = r.timestamp.split('T')[0];
    if (!groupedSteps[dateKey]) groupedSteps[dateKey] = 0;
    groupedSteps[dateKey] += r.value;
  });

  // Group Weight
  weightRecords.forEach(r => {
    const dateKey = r.timestamp.split('T')[0];
    if (!groupedWeight[dateKey]) groupedWeight[dateKey] = [];
    groupedWeight[dateKey].push(r.value);
  });

  // Group Energy
  energyRecords.forEach(r => {
    const dateKey = r.timestamp.split('T')[0];
    if (!groupedEnergy[dateKey]) groupedEnergy[dateKey] = 0;
    groupedEnergy[dateKey] += r.value;
  });

  // Merge keys
  const allDates = Array.from(new Set([
      ...Object.keys(groupedHR), 
      ...Object.keys(groupedSteps),
      ...Object.keys(groupedWeight),
      ...Object.keys(groupedEnergy)
  ])).sort();

  // Fill sparse weight data (carry forward previous value)
  let lastKnownWeight = 0;
  if (weightRecords.length > 0) lastKnownWeight = weightRecords[0].value;

  return allDates.map(date => {
    const hrValues = groupedHR[date] || [];
    const totalSteps = groupedSteps[date] || 0;
    const totalEnergy = groupedEnergy[date] || 0;
    
    // Weight logic: if records exist for day, avg them. If not, use last known.
    let avgWeight = lastKnownWeight;
    if (groupedWeight[date]) {
        const sum = groupedWeight[date].reduce((a,b) => a+b, 0);
        avgWeight = Number((sum / groupedWeight[date].length).toFixed(1));
        lastKnownWeight = avgWeight;
    }

    let min = 0, max = 0, avg = 0, resting = 0;

    if (hrValues.length > 0) {
        const sum = hrValues.reduce((a, b) => a + b, 0);
        min = Math.min(...hrValues);
        max = Math.max(...hrValues);
        avg = Math.round(sum / hrValues.length);
        
        const sorted = [...hrValues].sort((a, b) => a - b);
        const lowest10Pct = sorted.slice(0, Math.ceil(sorted.length * 0.1));
        resting = lowest10Pct.length > 0 
            ? Math.round(lowest10Pct.reduce((a, b) => a + b, 0) / lowest10Pct.length)
            : min;
    }

    return {
      date,
      min,
      max,
      avg,
      resting,
      totalSteps,
      totalEnergy: Math.round(totalEnergy),
      avgWeight
    };
  });
};