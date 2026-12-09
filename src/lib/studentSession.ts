const SESSION_STORAGE_KEY = 'coderush_student_session_token';

export function getStudentSessionToken(): string | null {
  try {
    return localStorage.getItem(SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStudentSessionToken(token: string): void {
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, token);
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStudentSessionToken(): void {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export interface ParsedValidationError {
  field: 'name' | 'roll_number' | 'batch' | 'email' | 'general';
  message: string;
}

export function parseRegistrationRpcError(rawMessage: string): ParsedValidationError {
  const prefix = 'VALIDATION:';
  const idx = rawMessage.indexOf(prefix);
  if (idx !== -1) {
    const body = rawMessage.slice(idx + prefix.length);
    const colonIdx = body.indexOf(':');
    if (colonIdx !== -1) {
      const field = body.slice(0, colonIdx).trim();
      const message = body.slice(colonIdx + 1).trim();
      if (field === 'name' || field === 'roll_number' || field === 'batch' || field === 'email') {
        return { field, message };
      }
      return { field: 'general', message };
    }
  }
  return { field: 'general', message: rawMessage || 'Registration failed. Please try again.' };
}
