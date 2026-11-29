import { GoogleGenAI } from '@google/genai';

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets to run AI analysis.'
    );
    (err as Error & { statusCode?: number }).statusCode = 503;
    throw err;
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function formatGeminiError(error: unknown): { statusCode: number; message: string } {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const statusCode =
    typeof (error as { statusCode?: unknown })?.statusCode === 'number'
      ? (error as { statusCode: number }).statusCode
      : 502;

  if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED')) {
    return {
      statusCode: 403,
      message:
        'Gemini API authorization failed. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }

  if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
    return {
      statusCode: 429,
      message: 'Gemini API quota limit reached. Please retry shortly or check your quota in Settings > Secrets.',
    };
  }

  if (rawMessage.includes('NOT_FOUND')) {
    return {
      statusCode: 404,
      message: 'Requested Gemini model is unavailable. Check model configuration.',
    };
  }

  return {
    statusCode,
    message: rawMessage || 'Upstream AI analysis service failed.',
  };
}
