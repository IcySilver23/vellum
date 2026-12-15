/** Rules shared by the social forms and kept in step with the backend limits. */

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;
export const PASSWORD_MIN = 10;
export const DISPLAY_NAME_MAX = 40;
export const BIO_MAX = 160;
export const POST_MAX = 500;
export const COMMENT_MAX = 300;
export const MESSAGE_MAX = 1000;
export const IMAGE_MAX_BYTES = 8 * 1024 * 1024;

export const USERNAME_PATTERN = /^[a-z0-9_.]+$/;

/** Convex document ids are long lowercase letters and digits. */
export function looksLikeId(value: string): boolean {
  return /^[a-z0-9]{16,64}$/.test(value);
}

export function validateUsername(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length < USERNAME_MIN) {
    return `Use at least ${USERNAME_MIN} characters for the username.`;
  }
  if (trimmed.length > USERNAME_MAX) {
    return `Use no more than ${USERNAME_MAX} characters for the username.`;
  }
  if (!USERNAME_PATTERN.test(trimmed)) {
    return 'Use only lowercase letters, numbers, dots and underscores in the username.';
  }
  if (trimmed !== value) return 'Remove spaces at the start or end of the username.';
  return null;
}

export function validatePassword(value: string): string | null {
  if (value.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters for the password.`;
  return null;
}

export function validateDisplayName(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) return 'Add a display name.';
  if (trimmed.length > DISPLAY_NAME_MAX) {
    return `Use no more than ${DISPLAY_NAME_MAX} characters for the display name.`;
  }
  return null;
}

export function validateBio(value: string): string | null {
  if (value.trim().length > BIO_MAX) return `Use no more than ${BIO_MAX} characters for the bio.`;
  return null;
}

export function validatePost(body: string, hasImage: boolean): string | null {
  const trimmed = body.trim();
  if (!trimmed && !hasImage) return 'Write something or add a photo.';
  if (trimmed.length > POST_MAX) return `Posts can be up to ${POST_MAX} characters.`;
  return null;
}

export function validateComment(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return 'Write a comment first.';
  if (trimmed.length > COMMENT_MAX) return `Comments can be up to ${COMMENT_MAX} characters.`;
  return null;
}

export function validateMessage(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return 'Write a message first.';
  if (trimmed.length > MESSAGE_MAX) return `Messages can be up to ${MESSAGE_MAX} characters.`;
  return null;
}

export interface AuthProblem {
  error: string;
  minimumLength?: number;
  maximumLength?: number;
  retryAfterMs?: number;
}

/** Turns a Convex Auth user error into one short sentence for the form. */
export function authErrorMessage(problem: AuthProblem): string {
  switch (problem.error) {
    case 'USERNAME_TAKEN':
      return 'That username is already taken.';
    case 'USERNAME_TOO_SHORT':
      return `Use at least ${problem.minimumLength ?? USERNAME_MIN} characters for the username.`;
    case 'USERNAME_TOO_LONG':
      return `Use no more than ${problem.maximumLength ?? USERNAME_MAX} characters for the username.`;
    case 'USERNAME_HAS_SURROUNDING_WHITESPACE':
      return 'Remove spaces at the start or end of the username.';
    case 'USERNAME_HAS_INVALID_CHARACTERS':
      return 'That username has characters that are not allowed.';
    case 'PASSWORD_TOO_SHORT':
      return `Use at least ${problem.minimumLength ?? PASSWORD_MIN} characters for the password.`;
    case 'PASSWORD_TOO_LONG':
      return 'That password is too long.';
    case 'PASSWORD_HAS_SURROUNDING_WHITESPACE':
      return 'Remove spaces at the start or end of the password.';
    case 'PASSWORD_TOO_COMMON':
      return 'That password is too easy to guess. Choose another one.';
    case 'INVALID_CREDENTIALS':
      return 'Incorrect username or password.';
    case 'USER_NOT_FOUND':
      return 'No account has that username.';
    case 'RATE_LIMITED':
      return 'Too many tries. Wait a moment and try again.';
    case 'NOT_LOGGED_IN':
      return 'Sign in first.';
    default:
      return 'Something went wrong. Try again.';
  }
}

/**
 * Reads the plain message of a ConvexError thrown by a mutation, or the short
 * message of a local error (for example an oversized photo).
 */
export function errorMessage(error: unknown, fallback: string): string {
  if (
    error &&
    typeof error === 'object' &&
    'data' in error &&
    typeof (error as { data?: unknown }).data === 'string'
  ) {
    return (error as { data: string }).data;
  }
  if (error instanceof Error && error.message && error.message.length <= 160) {
    return error.message;
  }
  return fallback;
}
