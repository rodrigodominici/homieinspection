import { describe, expect, it } from 'vitest';
import { oauthReturnPath } from '@/lib/oauth-return-path';

describe('oauthReturnPath', () => {
  it('preserves valid same-origin consent URLs with query parameters', () => {
    expect(oauthReturnPath('/.lovable/oauth/consent?authorization_id=abc-123')).toBe(
      '/.lovable/oauth/consent?authorization_id=abc-123',
    );
  });

  it('rejects external URLs, protocol-relative paths, backslashes and control characters', () => {
    expect(oauthReturnPath('https://evil.example/steal')).toBe('/');
    expect(oauthReturnPath('//evil.example/steal')).toBe('/');
    expect(oauthReturnPath('/\\evil.example/steal')).toBe('/');
    expect(oauthReturnPath('/.lovable/oauth/consent\nfoo')).toBe('/');
    expect(oauthReturnPath(null)).toBe('/');
  });
});