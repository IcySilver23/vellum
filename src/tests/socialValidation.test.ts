import {
  authErrorMessage,
  BIO_MAX,
  errorMessage,
  looksLikeId,
  USERNAME_MAX,
  validateBio,
  validateComment,
  validateDisplayName,
  validateMessage,
  validatePassword,
  validatePost,
  validateUsername,
} from '@/features/social/validation';

describe('social form rules', () => {
  it('checks usernames for length, characters and outer spaces', () => {
    expect(validateUsername('mira.k_1')).toBeNull();
    expect(validateUsername('ab')).toMatch(/at least 3/);
    expect(validateUsername('a'.repeat(USERNAME_MAX + 1))).toMatch(/no more than/);
    expect(validateUsername('mira moon')).toMatch(/lowercase letters, numbers, dots and underscores/);
    expect(validateUsername('Mira')).toMatch(/lowercase/);
    expect(validateUsername(' mira')).toMatch(/spaces at the start or end/);
  });

  it('requires a password of at least ten characters', () => {
    expect(validatePassword('short')).toMatch(/at least 10/);
    expect(validatePassword('longenough1')).toBeNull();
  });

  it('checks display names and bios', () => {
    expect(validateDisplayName('   ')).toBe('Add a display name.');
    expect(validateDisplayName('Mira')).toBeNull();
    expect(validateBio('x'.repeat(BIO_MAX + 1))).toMatch(/no more than/);
    expect(validateBio('  Pinkie Pie fan.  ')).toBeNull();
  });

  it('allows a post with only a photo, but not an empty one', () => {
    expect(validatePost('   ', false)).toBe('Write something or add a photo.');
    expect(validatePost('', true)).toBeNull();
    expect(validatePost('Hello collectors', false)).toBeNull();
    expect(validateComment('  ')).toBe('Write a comment first.');
    expect(validateMessage('  ')).toBe('Write a message first.');
  });

  it('turns auth errors into short sentences', () => {
    expect(authErrorMessage({ error: 'USERNAME_TAKEN' })).toBe('That username is already taken.');
    expect(authErrorMessage({ error: 'INVALID_CREDENTIALS' })).toBe('Incorrect username or password.');
    expect(authErrorMessage({ error: 'PASSWORD_TOO_SHORT', minimumLength: 10 })).toMatch(/at least 10/);
    expect(authErrorMessage({ error: 'SOMETHING_NEW' })).toBe('Something went wrong. Try again.');
  });

  it('accepts only id-shaped values for route lookups', () => {
    expect(looksLikeId('jx7ektbrbewhr0x7fwrm8jppqd8m4tyn')).toBe(true);
    expect(looksLikeId('not-an-id')).toBe(false);
    expect(looksLikeId('../other')).toBe(false);
    expect(looksLikeId('')).toBe(false);
  });

  it('reads the message from a mutation error', () => {
    expect(errorMessage({ data: 'You cannot follow this collector.' }, 'Fallback')).toBe(
      'You cannot follow this collector.',
    );
    expect(errorMessage(new Error('That photo is too large.'), 'Fallback')).toBe(
      'That photo is too large.',
    );
    const long = new Error('x'.repeat(300));
    expect(errorMessage(long, 'Fallback')).toBe('Fallback');
    expect(errorMessage(null, 'Fallback')).toBe('Fallback');
  });
});
