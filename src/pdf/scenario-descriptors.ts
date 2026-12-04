import type { BaselineYear } from './estimate-types.js';
import type { PreparationProposalKind } from './preparation-proposals.js';

/** Selected annual component families. These descriptors describe an already
 * prepared row, not eligibility. Inventory discovery and record-scoped consent
 * remain the only entry to conditional preparation. Order is significant:
 * a composed family takes precedence over its auxiliary monthly-floor trace. */
interface ScenarioDescriptor {
    readonly kind: PreparationProposalKind;
    matches(year: BaselineYear): boolean;
}

const selectedFamilies: readonly ScenarioDescriptor[] = [
    { kind: 'mixed', matches: (y) => y.status === 'mixed-regime-scenario' },
    { kind: 'ekho', matches: (y) => y.status === 'ekho-scenario' },
    { kind: 'cooperative', matches: (y) => y.status === 'cooperative-scenario' },
    { kind: 'missing', matches: (y) => y.status === 'missing-earnings-scenario' },
    { kind: 'sequential', matches: (y) => y.status === 'sequential-1996-scenario' },
    { kind: 'historicalUnemployment', matches: (y) => y.status === 'historical-unemployment-scenario' },
    { kind: 'mixed1998', matches: (y) => y.status === 'mixed-1998-scenario' },
    { kind: 'mandate', matches: (y) => y.status === 'composed-mandate-scenario' },
    { kind: 'taxableUnemploymentEfo', matches: (y) => y.status === 'taxable-unemployment-efo-scenario' },
    { kind: 'efo', matches: (y) => y.status === 'concurrent-efo-scenario' },
    { kind: 'wage', matches: (y) => y.status === 'overlapping-wage-scenario' },
    { kind: 'jenyi', matches: (y) => y.status === 'jenyi-baseline' && y.trace.assumedSicknessDays !== undefined },
    {
        kind: 'absence',
        matches: (y) =>
            y.status === 'partial-insurance-baseline' &&
            (y.trace.historicalCeiling !== undefined ||
                y.trace.transitionCeiling !== undefined ||
                !!y.trace.modernFloor),
    },
    { kind: 'monthly', matches: (y) => !!y.monthlyContributionFloor },
];

export function selectedProposalKind(year: BaselineYear): PreparationProposalKind | undefined {
    return selectedFamilies.find((d) => d.matches(year))?.kind;
}
