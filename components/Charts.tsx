import React from 'react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  BarChart, 
  Bar, 
  Legend,
  ComposedChart,
  Line,
  Cell
} from 'recharts';
import { DailyStat, HeartRateRecord, StepRecord } from '../types';

interface ChartProps {
  data: DailyStat[];
  rawHR: HeartRateRecord[];
  rawSteps: StepRecord[];
  timeRange: 'Today' | 'Week' | 'Month' | 'Year' | '5 Years';
  isDark: boolean;
}

export const Charts: React.FC<ChartProps> = ({ data, rawHR, rawSteps, timeRange, isDark }) => {
  
  // Theme-aware colors
  const colors = {
    grid: isDark ? "#334155" : "#e2e8f0",
    text: isDark ? "#94a3b8" : "#64748b",
    tooltipBg: isDark ? "#0f172a" : "#ffffff",
    tooltipBorder: isDark ? "#334155" : "#e2e8f0",
    tooltipText: isDark ? "#e2e8f0" : "#1e293b",
    hrMain: "#f43f5e",
    stepsMain: "#10b981",
    restingMain: "#38bdf8"
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div style={{ backgroundColor: colors.tooltipBg, borderColor: colors.tooltipBorder }} className="border p-3 rounded shadow-xl z-50">
          <p style={{ color: colors.tooltipText, borderColor: colors.tooltipBorder }} className="font-medium mb-1 border-b pb-1">{label}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center gap-2 text-sm py-0.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color || entry.payload.fill }}></span>
              <span style={{ color: colors.text }}>{entry.name}:</span>
              <span style={{ color: colors.tooltipText }} className="font-mono font-semibold">
                {entry.value.toLocaleString()} {entry.unit}
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  const isToday = timeRange === 'Today';

  // --- Data Preparation Logic ---
  let chartData: any[] = [];
  let xAxisFormatter = (val: string) => val.split('-').slice(1).join('/'); 
  
  if (isToday) {
     const hourlyMap: Record<string, { time: string, hrSum: number, hrCount: number, steps: number }> = {};
     rawHR.forEach(r => {
        const d = new Date(r.timestamp);
        const key = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }).substring(0,2) + ":00"; 
        if (!hourlyMap[key]) hourlyMap[key] = { time: key, hrSum: 0, hrCount: 0, steps: 0 };
        hourlyMap[key].hrSum += r.value;
        hourlyMap[key].hrCount += 1;
     });
     rawSteps.forEach(r => {
        const d = new Date(r.timestamp);
        const key = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }).substring(0,2) + ":00";
        if (!hourlyMap[key]) hourlyMap[key] = { time: key, hrSum: 0, hrCount: 0, steps: 0 };
        hourlyMap[key].steps += r.value;
     });
     chartData = Object.values(hourlyMap)
        .sort((a, b) => a.time.localeCompare(b.time))
        .map(d => ({
            time: d.time,
            hrAvg: d.hrCount > 0 ? Math.round(d.hrSum / d.hrCount) : null,
            steps: d.steps
        }));
  } else if (timeRange === 'Year') {
      const weeklyMap: Record<string, DailyStat & { count: number, hrSum: number }> = {};
      data.forEach(d => {
         const date = new Date(d.date);
         const day = date.getDay();
         const diff = date.getDate() - day + (day === 0 ? -6 : 1);
         const monday = new Date(date.setDate(diff));
         const key = monday.toISOString().split('T')[0];
         if (!weeklyMap[key]) weeklyMap[key] = { ...d, date: key, count: 0, hrSum: 0, totalSteps: 0 };
         const ref = weeklyMap[key];
         ref.max = Math.max(ref.max, d.max);
         ref.min = (ref.count === 0) ? d.min : Math.min(ref.min, d.min);
         ref.hrSum += d.avg;
         ref.resting = ((ref.resting || 0) * ref.count + (d.resting || 0)) / (ref.count + 1);
         ref.totalSteps = (ref.totalSteps || 0) + (d.totalSteps || 0);
         ref.count++;
      });
      chartData = Object.values(weeklyMap).sort((a,b) => a.date.localeCompare(b.date)).map(w => ({
          ...w,
          avg: Math.round(w.hrSum / w.count),
          resting: Math.round(w.resting || 0)
      }));
      xAxisFormatter = (val: string) => val.split('-').slice(1).join('/');
  } else if (timeRange === '5 Years') {
      const monthlyMap: Record<string, DailyStat & { count: number, hrSum: number }> = {};
      data.forEach(d => {
         const key = d.date.substring(0, 7);
         if (!monthlyMap[key]) monthlyMap[key] = { ...d, date: key, count: 0, hrSum: 0, totalSteps: 0 };
         const ref = monthlyMap[key];
         ref.max = Math.max(ref.max, d.max);
         ref.min = (ref.count === 0) ? d.min : Math.min(ref.min, d.min);
         ref.hrSum += d.avg;
         ref.resting = ((ref.resting || 0) * ref.count + (d.resting || 0)) / (ref.count + 1);
         ref.totalSteps = (ref.totalSteps || 0) + (d.totalSteps || 0);
         ref.count++;
      });
      chartData = Object.values(monthlyMap).sort((a,b) => a.date.localeCompare(b.date)).map(m => ({
          ...m,
          avg: Math.round(m.hrSum / m.count),
          resting: Math.round(m.resting || 0)
      }));
      xAxisFormatter = (val: string) => val;
  } else {
      chartData = data;
  }

  // --- Raw HR Sampling for Sparkline ---
  // Target roughly 300 points for the sparkline to look good without lag
  const targetPoints = 300;
  const samplingStep = Math.max(1, Math.floor(rawHR.length / targetPoints));
  const sampledHR = rawHR.filter((_, i) => i % samplingStep === 0).map(r => ({
      time: new Date(r.timestamp).getTime(), // Numeric time for XAxis
      formattedTime: new Date(r.timestamp).toLocaleDateString(undefined, {month:'short', day:'numeric'}) + ' ' + new Date(r.timestamp).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}),
      value: r.value
  }));

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Main Chart */}
      <div className="flex-1 min-h-[250px] w-full">
        <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">
          {isToday ? 'Activity & Heart Rate (Hourly)' : `Activity & Heart Rate (${timeRange})`}
        </h4>
        <ResponsiveContainer width="100%" height="90%">
          {isToday ? (
            <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
               <defs>
                <linearGradient id="colorHr" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={colors.hrMain} stopOpacity={0.3}/>
                  <stop offset="95%" stopColor={colors.hrMain} stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} vertical={false} />
              <XAxis dataKey="time" stroke={colors.text} fontSize={10} tickLine={false} />
              <YAxis yAxisId="left" orientation="left" stroke={colors.hrMain} fontSize={10} domain={['dataMin - 10', 'dataMax + 10']} tickLine={false} />
              <YAxis yAxisId="right" orientation="right" stroke={colors.stepsMain} fontSize={10} domain={[0, 'auto']} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: '12px' }}/>
              <Bar yAxisId="right" dataKey="steps" name="Steps" fill={colors.stepsMain} opacity={0.6} barSize={20} radius={[4, 4, 0, 0]} unit="" />
              <Area yAxisId="left" type="monotone" dataKey="hrAvg" name="Avg HR" stroke={colors.hrMain} strokeWidth={3} fill="url(#colorHr)" unit="bpm" />
            </ComposedChart>
          ) : (
            <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
               <defs>
                <linearGradient id="colorMax" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={colors.hrMain} stopOpacity={0.4}/>
                  <stop offset="95%" stopColor={colors.hrMain} stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} vertical={false} />
              <XAxis dataKey="date" stroke={colors.text} fontSize={10} tickFormatter={xAxisFormatter} tickLine={false} interval={timeRange === 'Year' ? 4 : timeRange === '5 Years' ? 3 : 'preserveEnd'} />
              <YAxis yAxisId="left" orientation="left" stroke={colors.hrMain} fontSize={10} tickLine={false} />
              <YAxis yAxisId="right" orientation="right" stroke={colors.stepsMain} fontSize={10} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: '12px' }}/>
              <Bar yAxisId="right" dataKey="totalSteps" name="Total Steps" fill={colors.stepsMain} opacity={0.5} radius={[4, 4, 0, 0]} barSize={timeRange === 'Month' ? 8 : timeRange === 'Year' ? 4 : 10} unit="" />
              <Area yAxisId="left" type="monotone" dataKey="max" name="Max HR" stroke={colors.hrMain} strokeWidth={2} fill="url(#colorMax)" unit="bpm" />
              <Line yAxisId="left" type="monotone" dataKey="resting" name="Avg Resting HR" stroke={colors.restingMain} strokeWidth={2} dot={false} unit="bpm" />
            </ComposedChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* Sub Charts Row */}
      <div className="h-[140px] grid grid-cols-2 gap-4">
         {/* Raw Signal Chart */}
         <div className="w-full bg-slate-100/50 dark:bg-slate-800/30 rounded-lg p-3 border border-slate-200 dark:border-slate-700/30">
             <h4 className="text-[10px] font-bold text-slate-400 dark:text-slate-500 mb-1 flex justify-between uppercase">
                <span>Raw Heart Rate Stream (Sampled)</span>
                {sampledHR.length > 0 && <span className="text-slate-400">{sampledHR.length} pts</span>}
             </h4>
             <ResponsiveContainer width="100%" height="80%">
                <AreaChart data={sampledHR}>
                  <defs>
                    <linearGradient id="colorRaw" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={colors.hrMain} stopOpacity={0.3}/>
                      <stop offset="95%" stopColor={colors.hrMain} stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <Tooltip 
                     content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                           const d = payload[0].payload;
                           return (
                             <div style={{ backgroundColor: colors.tooltipBg, borderColor: colors.tooltipBorder }} className="border p-2 rounded shadow text-xs">
                                <div className="font-bold mb-1" style={{ color: colors.tooltipText }}>{d.formattedTime}</div>
                                <div style={{ color: colors.hrMain }}>{d.value} BPM</div>
                             </div>
                           )
                        }
                        return null;
                    }}
                  />
                  <XAxis dataKey="time" type="number" domain={['dataMin', 'dataMax']} hide />
                  <YAxis domain={['dataMin - 5', 'dataMax + 5']} hide />
                  <Area type="monotone" dataKey="value" stroke={colors.hrMain} strokeWidth={1.5} fill="url(#colorRaw)" animationDuration={1000} />
                </AreaChart>
             </ResponsiveContainer>
         </div>

         {/* Step Intensity Chart */}
         <div className="w-full bg-slate-100/50 dark:bg-slate-800/30 rounded-lg p-3 border border-slate-200 dark:border-slate-700/30">
            <h4 className="text-[10px] font-bold text-slate-400 dark:text-slate-500 mb-1 uppercase">
               {isToday ? 'Step Intensity' : 'Step Volume'}
            </h4>
            <ResponsiveContainer width="100%" height="80%">
              {isToday ? (
                 <BarChart data={[
                    { name: 'Sed.', value: chartData.filter(d => d.steps < 100).length },
                    { name: 'Light', value: chartData.filter(d => d.steps >= 100 && d.steps < 500).length },
                    { name: 'Active', value: chartData.filter(d => d.steps >= 500).length }
                 ]}>
                    <Tooltip cursor={{fill: colors.grid, opacity: 0.2}} content={<CustomTooltip />} />
                    <Bar dataKey="value" fill="#fbbf24" radius={[2, 2, 0, 0]} name="Hours" />
                 </BarChart>
              ) : (
                <BarChart data={chartData}>
                    <Tooltip content={<CustomTooltip />} cursor={{fill: colors.grid, opacity: 0.2}} />
                    <Bar dataKey="totalSteps" fill={colors.stepsMain} radius={[2, 2, 0, 0]} name="Steps" unit="" />
                </BarChart>
              )}
            </ResponsiveContainer>
         </div>
      </div>
    </div>
  );
};