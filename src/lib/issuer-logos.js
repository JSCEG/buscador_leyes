/**
 * The authority shown on a document's cover, by its short name. No official logos: the site is an independent
 * project, and government emblems on a non-gob.mx domain read as impersonation to anti-phishing filters.
 */
import { issuerOf } from './issuer.js';

export const ISSUER_LOGOS = Object.freeze({});

/** @returns {{ id: string, short: string, label: string, logo: string|null }|null} null when the document does not say */
export function issuerMark(law, logos = ISSUER_LOGOS) {
    const issuer = issuerOf(law);
    if (!issuer || issuer.id === 'otra') return null;
    return { id: issuer.id, short: issuer.short, label: issuer.label, logo: logos[issuer.id] || null };
}
