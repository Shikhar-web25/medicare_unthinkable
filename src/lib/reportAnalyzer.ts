import { OpenRouter } from '@openrouter/sdk';
import { PDFParse } from 'pdf-parse';
import Tesseract from 'tesseract.js';
import { z } from 'zod';
import { MODEL_TIERS } from './gemini.js';

export const ExtractedTestResultSchema = z.object({
  testName: z.string().min(1),
  extractedValue: z.string().min(1),
  unit: z.string().nullable().optional().default(null),
  referenceRange: z.string().nullable().optional().default('Unavailable'),
  flag: z.enum(['low', 'normal', 'high', 'unknown']).default('unknown'),
  confidence: z.enum(['high', 'medium', 'low']).optional().default('medium'),
});

export const MedicalReportAnalysisSchema = z.object({
  summary: z.object({
    reportType: z.string().min(1),
    testDate: z.string().nullable().optional().default(null),
    importantFindings: z.array(z.string()).default([]),
    generalExplanation: z.string().min(1),
  }),
  extractedResults: z.array(ExtractedTestResultSchema).default([]),
  simpleExplanation: z.string().min(1),
  questionsForDoctor: z.array(z.string()).default([]),
  limitations: z.string().nullable().optional().default(''),
  criticalAlert: z.boolean().default(false),
});

export type MedicalReportAnalysisOutput = z.infer<typeof MedicalReportAnalysisSchema>;

const DEFAULT_LIMITATIONS =
  'This AI-generated analysis is for informational purposes only. It is not a medical diagnosis, does not prescribe or alter treatment, and does not replace professional medical consultation. Abnormal or flagged results require interpretation by a qualified clinician.';

function extractTextContent(content: any): string {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part: any) => (typeof part === 'string' ? part : part?.text || ''))
      .join('');
  }
  return '';
}

export async function extractTextFromMedicalDocument(
  buffer: Buffer,
  mimeType: string
): Promise<string> {
  if (mimeType === 'application/pdf') {
    const parser = new PDFParse({ data: buffer });
    try {
      const parsed = await parser.getText();
      const text = (parsed?.text || '').trim();
      if (!text) {
        throw new Error('No readable text found in PDF. If this is a scanned image PDF, please upload a JPG or PNG image.');
      }
      return text.slice(0, 18000);
    } finally {
      await parser.destroy().catch(() => {});
    }
  }

  if (mimeType === 'image/jpeg' || mimeType === 'image/png') {
    const { data } = await Tesseract.recognize(buffer, 'eng');
    const text = (data?.text || '').trim();
    if (!text) {
      throw new Error('OCR could not detect readable text in the uploaded image.');
    }
    return text.slice(0, 18000);
  }

  throw new Error(`Unsupported MIME type for extraction: ${mimeType}`);
}

export function parseAndValidateReportAnalysis(rawText: string): MedicalReportAnalysisOutput {
  let cleaned = rawText.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(cleaned);
  } catch {
    const first = cleaned.indexOf('{');
    const last = cleaned.lastIndexOf('}');
    if (first !== -1 && last > first) {
      parsedJson = JSON.parse(cleaned.substring(first, last + 1));
    } else {
      throw new Error('AI response did not contain valid JSON.');
    }
  }

  const validated = MedicalReportAnalysisSchema.parse(parsedJson);

  // Enforce medical safety defaults on missing reference ranges and limitations
  const normalizedResults = validated.extractedResults.map(item => {
    const hasRange =
      item.referenceRange &&
      item.referenceRange.trim().length > 0 &&
      item.referenceRange.trim().toLowerCase() !== 'n/a';
    const referenceRange = hasRange ? item.referenceRange.trim() : 'Unavailable';
    const flag = referenceRange === 'Unavailable' && item.flag === 'normal' ? 'unknown' : item.flag;
    return {
      ...item,
      referenceRange,
      flag,
    };
  });

  return {
    ...validated,
    extractedResults: normalizedResults,
    limitations: validated.limitations?.trim() ? validated.limitations.trim() : DEFAULT_LIMITATIONS,
  };
}

export async function analyzeMedicalReportText(
  extractedText: string,
  context?: { category?: string; title?: string; patientAge?: string }
): Promise<{
  analysis: MedicalReportAnalysisOutput;
  model: string;
  aiProvider: string;
}> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY is not configured on the server.');
  }

  const openrouter = new OpenRouter({ apiKey });

  const systemPrompt = `You are a clinical medical report extraction and patient-education assistant.
STRICT SAFETY RULES:
1. NEVER diagnose a disease based only on a report.
2. NEVER prescribe medicines, recommend changing medication dosages, or tell a patient to stop prescribed treatment.
3. NEVER invent missing values or reference ranges. If a reference range is not printed in the text, set "referenceRange": "Unavailable" and "flag": "unknown".
4. Distinguish extracted facts from generated explanations.
5. If any value appears potentially critical, set "criticalAlert": true and recommend prompt clinical review using qualified language.
6. Return ONLY valid JSON matching this exact schema:
{
  "summary": {
    "reportType": "string",
    "testDate": "string or null",
    "importantFindings": ["string"],
    "generalExplanation": "string"
  },
  "extractedResults": [
    {
      "testName": "string",
      "extractedValue": "string",
      "unit": "string or null",
      "referenceRange": "string (or 'Unavailable' if not printed)",
      "flag": "low | normal | high | unknown",
      "confidence": "high | medium | low"
    }
  ],
  "simpleExplanation": "string",
  "questionsForDoctor": ["string"],
  "limitations": "string",
  "criticalAlert": boolean
}`;

  const userPrompt = `Report Title: ${context?.title || 'Medical Report'}
Category: ${context?.category || 'General'}
${context?.patientAge ? `Patient Context: ${context.patientAge}\n` : ''}
Extracted Report Text:
"""
${extractedText}
"""`;

  let lastError: any = null;

  for (let tierIdx = 0; tierIdx < MODEL_TIERS.length; tierIdx++) {
    const tierModels = MODEL_TIERS[tierIdx];
    try {
      const response = await openrouter.chat.send({
        chatRequest: {
          model: tierModels[0],
          models: tierModels,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          responseFormat: { type: 'json_object' },
          stream: false,
        },
      });

      const answeredModel = (response as any).model || tierModels[0];
      const rawContent = (response as any).choices?.[0]?.message?.content;
      const text = extractTextContent(rawContent);
      if (!text) throw new Error('Empty response from OpenRouter');

      const analysis = parseAndValidateReportAnalysis(text);
      return { analysis, model: answeredModel, aiProvider: 'openrouter' };
    } catch (err: any) {
      lastError = err;
      const status = err?.statusCode || err?.status;
      if (status === 400 || status === 401 || status === 403) {
        throw new Error(`AI provider error (${status}): ${err?.message || err}`);
      }
    }
  }

  throw new Error(`AI report analysis failed: ${lastError?.message || lastError}`);
}
