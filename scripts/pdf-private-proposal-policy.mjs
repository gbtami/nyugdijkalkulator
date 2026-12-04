// Local developer-only consumer policy. Discovery is shared with the engine,
// but neither discovery nor a calculated result establishes export eligibility.
import { annualProposalInventory } from '../dist/pdf/preparation-proposals.js';
import { missingPreparationAssumptions } from '../dist/pdf/preparation-contracts.js';

import { selectedProposalKind } from '../dist/pdf/scenario-descriptors.js';
export { selectedProposalKind };

// Keep both eligibility policies explicit and fail closed for an unknown
// consumer or a selected family not admitted by that consumer.
const allowed = {
    comparison: new Set(['mixed', 'ekho', 'cooperative', 'missing', 'sequential', 'mixed1998', 'jenyi']),
    mak: new Set(['missing', 'sequential', 'mixed1998']),
};

/** Validate exact issued confirmations for the actually selected components.
 * Call only after successful preparation and any earlier consumer-specific
 * rejection guards. This neither issues consent nor checks representability. */
export function requirePrivateProposalConfirmations(review, years, acceptance, consumer) {
    const policy = allowed[consumer];
    const selected = years.flatMap((y) => {
        const kind = selectedProposalKind(y);
        return kind ? [{ year: y.year, kind }] : [];
    });
    if (!policy || selected.some((p) => !policy.has(p.kind))) throw Error('Unmatched confirmation');
    const scopes = [];
    for (const { year, kind } of selected) {
        const entry = review.years.find((e) => e.year === year);
        const proposal = entry && annualProposalInventory(review, entry).get(kind);
        if (!proposal) throw Error('Unmatched confirmation');
        scopes.push(...proposal.scopes);
    }
    if (
        !Array.isArray(acceptance.confirmations) ||
        Object.keys(acceptance).some((k) => k !== 'confirmations') ||
        acceptance.confirmations.length !== scopes.length ||
        missingPreparationAssumptions(review, scopes, acceptance).length
    )
        throw Error('Unmatched confirmation');
    return selected;
}
