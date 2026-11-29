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

function isRetryableError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('high demand') ||
    msg.includes('504') ||
    msg.includes('DEADLINE_EXCEEDED')
  );
}

export async function withGeminiRetry<T>(
  operation: () => Promise<T>,
  maxAttempts = 3
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt < maxAttempts && isRetryableError(error)) {
        const delayMs = 750 * attempt;
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

function extractReadableMessage(rawMessage: string): string {
  const trimmed = rawMessage.trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as {
        error?: { message?: string; code?: number };
        message?: string;
      };
      if (parsed?.error?.message) return parsed.error.message;
      if (parsed?.message) return parsed.message;
    } catch {
      // fall through to rawMessage
    }
  }
  if (trimmed.startsWith('<')) {
    return 'Upstream AI service returned an invalid HTML response. Please retry shortly.';
  }
  return rawMessage || 'Upstream AI analysis service failed.';
}

export function formatGeminiError(error: unknown): { statusCode: number; message: string } {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const readable = extractReadableMessage(rawMessage);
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
      message:
        'Gemini API quota limit reached. Please retry shortly or check your quota in Settings > Secrets.',
    };
  }

  if (rawMessage.includes('503') || rawMessage.includes('UNAVAILABLE') || rawMessage.includes('high demand')) {
    return {
      statusCode: 503,
      message:
        'The AI model is temporarily experiencing high demand. Please retry in a few seconds.',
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
    message: readable,
  };
}
