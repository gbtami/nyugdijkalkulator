/** Corroboration, not an eligibility test. The strict probe remains unchanged.
 * Accept exact nearest-forint rounding at either rate, even for small bases.
 * Otherwise allow up to 3 Ft AND 0.001 percentage points for separately
 * rounded payments. Reject matches to more than one rate. */
export function plausibleFullRate(base:number,paid:number,pensionTenths=39):boolean {
  const b=BigInt(base),p=BigInt(paid);
  return [BigInt(pensionTenths),150n].filter(rate=>{
    const delta=p*1000n-b*rate,abs=delta<0n?-delta:delta;
    return p===(b*rate+500n)/1000n||(abs<=3000n&&abs*100n<=b);
  }).length===1;
}
