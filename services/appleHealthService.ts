import { HeartRateRecord, StepRecord, WeightRecord, EnergyRecord } from '../types';

/**
 * Parses Apple Health export.xml file.
 * Uses Regex for performance as these files can be hundreds of MBs.
 */
export const parseAppleHealthExport = async (file: File): Promise<{ hrRecords: HeartRateRecord[], stepRecords: StepRecord[], weightRecords: WeightRecord[], energyRecords: EnergyRecord[] }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (!text) {
        reject(new Error("File is empty"));
        return;
      }

      const hrRecords: HeartRateRecord[] = [];
      const stepRecords: StepRecord[] = [];
      const weightRecords: WeightRecord[] = [];
      const energyRecords: EnergyRecord[] = [];
      
      // regex to capture type, source, startDate, and value
      const regex = /<Record[^>]+type="(HKQuantityTypeIdentifierHeartRate|HKQuantityTypeIdentifierStepCount|HKQuantityTypeIdentifierBodyMass|HKQuantityTypeIdentifierActiveEnergyBurned)"[^>]+sourceName="([^"]*)"[^>]+startDate="([^"]*)"[^>]+value="([^"]*)"/g;

      let match;
      
      try {
        while ((match = regex.exec(text)) !== null) {
          const type = match[1];
          const sourceName = match[2];
          const startDate = match[3];
          const valueStr = match[4];
          const value = parseFloat(valueStr);

          if (!isNaN(value)) {
            const timestamp = new Date(startDate).toISOString();
            
            if (type === 'HKQuantityTypeIdentifierHeartRate') {
              hrRecords.push({
                timestamp,
                value,
                sourceName: sourceName || "Unknown Device"
              });
            } else if (type === 'HKQuantityTypeIdentifierStepCount') {
              stepRecords.push({
                timestamp,
                value: Math.round(value),
                sourceName: sourceName || "Unknown Device"
              });
            } else if (type === 'HKQuantityTypeIdentifierBodyMass') {
              weightRecords.push({
                timestamp,
                value: value, // Assuming KG as standard or normalized later. XML usually has unit="kg"
                sourceName: sourceName || "Scale"
              });
            } else if (type === 'HKQuantityTypeIdentifierActiveEnergyBurned') {
              energyRecords.push({
                timestamp,
                value: value,
                sourceName: sourceName || "Unknown Device"
              });
            }
          }
        }
        
        if (hrRecords.length === 0 && stepRecords.length === 0 && weightRecords.length === 0) {
            reject(new Error("No health records found. Ensure this is a valid Apple Health export.xml"));
        } else {
            // Sort by date ascending
            const sortFn = (a: {timestamp: string}, b: {timestamp: string}) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
            hrRecords.sort(sortFn);
            stepRecords.sort(sortFn);
            weightRecords.sort(sortFn);
            energyRecords.sort(sortFn);
            
            resolve({ hrRecords, stepRecords, weightRecords, energyRecords });
        }
      } catch (err) {
        reject(err);
      }
    };

    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsText(file);
  });
};