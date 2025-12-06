import { GoogleGenAI, Type } from "@google/genai";
import { DailyStat, AnalysisResponse } from '../types';

export const analyzeHeartRateData = async (stats: DailyStat[]): Promise<AnalysisResponse> => {
  // Initialize AI client lazily to ensure process.env is ready and prevent load-time crashes
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Minimize token usage by sending essential fields
  // Using a sampling strategy for large datasets to fit context
  const samplingRate = Math.ceil(stats.length / 50); // Limit to roughly 50-60 points for context
  const sampledStats = stats.filter((_, i) => i % samplingRate === 0).map(s => ({
    date: s.date,
    avgHR: s.avg,
    maxHR: s.max,
    restingHR: s.resting,
    steps: s.totalSteps,
    calories: s.totalEnergy,
    weight: s.avgWeight
  }));
  
  const statsString = JSON.stringify(sampledStats);

  const prompt = `
    Analyze the following health data (Heart Rate, Steps, Weight, Active Calories) from a user's Apple Watch and Casio DW-H5600.
    
    Data: ${statsString}
    
    Provide a health analysis in JSON format with the following structure:
    - summary: A brief paragraph describing the status. Mention weight trends if noticeable, and correlate heart rate/activity.
    - insights: An array of 3 specific observations linking activity (steps/calories) to heart rate response or weight changes.
    - anomalies: An array of any potential outliers (e.g. high HR with low activity, drastic weight shift, or irregularly high resting HR).
    - recommendations: An array of 3 actionable tips based on recovery, activity balance, and weight management if applicable.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            insights: { type: Type.ARRAY, items: { type: Type.STRING } },
            anomalies: { type: Type.ARRAY, items: { type: Type.STRING } },
            recommendations: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["summary", "insights", "anomalies", "recommendations"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from Gemini");
    
    return JSON.parse(text) as AnalysisResponse;

  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return {
      summary: "Unable to generate analysis at this time.",
      insights: ["Analysis unavailable"],
      anomalies: [],
      recommendations: ["Check connection or API key."]
    };
  }
};