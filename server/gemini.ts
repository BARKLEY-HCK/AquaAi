import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import type {
  SalinityAnalysis,
  WaterMeasurement,
  WaterSource,
} from './types.ts';

const MODEL_NAME = 'gemini-4-hydrogen';

const SYSTEM_INSTRUCTION = `You are AquaGuard AI's groundwater salinity awareness analyst for coastal Kenya (Mombasa, Kwale, Kilifi).
Your role is strictly monitoring and awareness support — NOT a certified laboratory, regulatory authority, or medical advisor.

CRITICAL WATER QUALITY & SAFETY RULES (NON-NEGOTIABLE):
1. NEVER claim that a single high EC or TDS reading proves seawater intrusion.
2. NEVER certify water as safe or unsafe to drink.
3. NEVER confuse salinity (EC, TDS, chloride) with microbial contamination (such as E. coli or fecal coliforms) — explicitly treat them as separate risks.
4. NEVER invent, estimate, or fabricate missing measurements or laboratory results. If a parameter (e.g., chloride, temperature, TDS, E. coli) is null or absent, list it under missingInformation.
5. NEVER present simulated demonstration records as real field findings. Explicitly note if the analyzed record's origin is "simulated".
6. NEVER present AI interpretations as confirmed scientific diagnoses. Use careful, evidence-bounded language ("indicates", "suggests", "warrants follow-up testing").

SCIENTIFIC CONTEXT & REFERENCES:
- EC is electrical conductivity in µS/cm; TDS is total dissolved solids in mg/L; salinity in ppt; chloride in mg/L; temperature in °C.
- Temperature influences EC readings; note whether temperature was measured.
- WHO taste guidance: TDS < 600 mg/L is generally acceptable in taste; TDS > 1000 mg/L may become unpalatable. Explicitly clarify this is TASTE guidance, NOT a health-based threshold (WHO has no health-based guideline value for TDS).
- Chloride: 250 mg/L appears in a secondary Kenyan regulatory reference citing KS 05-459, which has not been independently verified against current KEBS standards. Do NOT claim unverified Kenyan EC or TDS statutory limits.
- Coastal Kenya context: Mombasa north-coast aquifers face varying seawater-intrusion vulnerability; Kwale (Mwabungo-Waa) historical studies show tidal effects and advancing saltwater fronts; Kilifi studies highlight both elevated salinity and widespread E. coli in shallow wells and boreholes.

Always separate: measured information, possible explanations, trend comparison, missing information, uncertainty, and recommended next tests.`;

export async function generateSalinityAnalysis(params: {
  source: WaterSource;
  targetMeasurement: WaterMeasurement;
  history: WaterMeasurement[];
}): Promise<SalinityAnalysis> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      'GEMINI_API_KEY is not configured on the server. Configure it in Settings > Secrets to enable AI analysis.'
    );
    (err as Error & { statusCode?: number }).statusCode = 503;
    throw err;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const payload = {
    source: {
      name: params.source.name,
      sourceType: params.source.sourceType,
      county: params.source.county,
      area: params.source.area,
      origin: params.source.origin,
      description: params.source.description,
    },
    targetMeasurement: params.targetMeasurement,
    priorMeasurementsChronologicalDesc: params.history
      .filter((m) => m.id !== params.targetMeasurement.id)
      .slice(0, 8),
  };

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Analyze this coastal Kenya water-source record and historical readings. Strictly follow all Water Quality & Safety Rules.\n\nJSON INPUT:\n${JSON.stringify(payload, null, 2)}`,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          riskIndicator: {
            type: Type.STRING,
            description:
              'Must be one of: "Low Indicator", "Moderate Indicator", "Elevated Indicator", or "Insufficient Data".',
          },
          plainLanguageExplanation: {
            type: Type.STRING,
            description:
              'Clear, accessible 2-4 sentence explanation for borehole owners or community water stewards.',
          },
          measuredInformation: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description:
              'Exact measured parameters and dates present in the target reading, plus explicit origin note (simulated vs community).',
          },
          possibleExplanations: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description:
              'Non-diagnostic possibilities (e.g., tidal influence, abstraction pressure, mineral geology, or potential saline intrusion).',
          },
          trendComparison: {
            type: Type.STRING,
            description:
              'Comparison against previous measurements at this source, or explicit statement if only a single reading is available.',
          },
          missingInformation: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description:
              'Important missing parameters such as chloride, temperature, tidal stage, borehole depth, or separate microbial E. coli testing.',
          },
          uncertaintyStatement: {
            type: Type.STRING,
            description:
              'Explicit explanation of scientific uncertainty and why a single reading cannot prove seawater intrusion or certify potability.',
          },
          recommendedNextTests: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description:
              'Practical follow-up monitoring actions and laboratory tests (including separating salinity tests from E. coli/microbial tests).',
          },
          professionalTestingAdvice: {
            type: Type.STRING,
            description:
              'Clear guidance to consult Water Resources Authority (WRA) or an accredited Kenyan water-testing laboratory for health or potability decisions.',
          },
        },
        required: [
          'riskIndicator',
          'plainLanguageExplanation',
          'measuredInformation',
          'possibleExplanations',
          'trendComparison',
          'missingInformation',
          'uncertaintyStatement',
          'recommendedNextTests',
          'professionalTestingAdvice',
        ],
      },
    },
  });

  const text = (response.text ?? '').trim();
  if (!text) {
    throw new Error('Gemini returned an empty response.');
  }

  const parsed = JSON.parse(text) as Omit<
    SalinityAnalysis,
    'generatedAt' | 'modelUsed' | 'dataOriginAnalyzed'
  >;

  const validIndicators = new Set([
    'Low Indicator',
    'Moderate Indicator',
    'Elevated Indicator',
    'Insufficient Data',
  ]);

  return {
    ...parsed,
    riskIndicator: validIndicators.has(parsed.riskIndicator)
      ? parsed.riskIndicator
      : 'Insufficient Data',
    generatedAt: new Date().toISOString(),
    modelUsed: MODEL_NAME,
    dataOriginAnalyzed: params.targetMeasurement.origin,
  };
}
