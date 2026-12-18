import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { mountAuthModal, mountAdminPanel } from '../src/lib/deferred-markup.js';

// Anti-phishing filters read the HTML the server sends: a hidden password form with a Google button in it, on a young
// domain, got the site blocked as «Phishing». Those forms are written by JavaScript instead.
describe('markup kept out of index.html', () => {
  const html = readFileSync('index.html', 'utf8');
  it('ships no password field, no Google sign-in and no content manager', () => {
    expect(html).not.toMatch(/type="password"/);
    expect(html).not.toContain('auth-google-btn');
    expect(html).not.toContain('id="auth-modal"');
    expect(html).not.toContain('id="admin-ingest-container"');
  });
  it('mounts the sign-in dialog and the manager once, where the app looks for them', () => {
    document.body.innerHTML = new DOMParser().parseFromString(html, 'text/html').body.innerHTML;
    mountAuthModal(); mountAuthModal();
    mountAdminPanel(); mountAdminPanel();
    expect(document.querySelectorAll('#auth-modal')).toHaveLength(1);
    expect(document.getElementById('auth-password')?.type).toBe('password');
    expect(document.querySelectorAll('#admin-ingest-container')).toHaveLength(1);
    expect(document.getElementById('analisis-container').nextElementSibling.id).toBe('admin-ingest-container');
  });
});
