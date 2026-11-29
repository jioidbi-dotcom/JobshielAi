export async function apiRequest<T>(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(input, init);
  const rawText = await res.text();
  const trimmed = rawText.trim();

  let parsed: unknown = null;
  let isJson = false;

  if (trimmed.length > 0 && !trimmed.startsWith('<')) {
    try {
      parsed = JSON.parse(trimmed);
      isJson = true;
    } catch {
      isJson = false;
    }
  }

  if (!res.ok) {
    if (isJson && parsed && typeof parsed === 'object' && 'error' in parsed) {
      const errMsg = (parsed as { error?: unknown }).error;
      if (typeof errMsg === 'string' && errMsg.trim()) {
        throw new Error(errMsg);
      }
    }

    if (trimmed.startsWith('<')) {
      if (res.status === 413) {
        throw new Error('The uploaded file is too large. Keep images and PDFs under 8 MB.');
      }
      if (res.status === 502 || res.status === 503 || res.status === 504) {
        throw new Error(
          'The AI analysis server is temporarily busy or timed out. Please retry in a few seconds.'
        );
      }
      throw new Error(
        `Unexpected HTML response from server (HTTP ${res.status}). Please retry or refresh.`
      );
    }

    throw new Error(trimmed || `Request failed with status ${res.status}.`);
  }

  if (!isJson) {
    if (trimmed.startsWith('<')) {
      throw new Error(
        'The API endpoint returned an HTML page instead of JSON. Refresh the app or verify the backend server is running.'
      );
    }
    throw new Error('Server returned an invalid non-JSON response.');
  }

  return parsed as T;
}
