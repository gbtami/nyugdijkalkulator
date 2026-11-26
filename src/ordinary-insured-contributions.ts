import {roundProduct} from './rounding.js';

/** Independently classified, ordinary insured income. Not a benefit or a
 * deduction inferred from a registry label or the actual paid contribution. */
export interface ReviewedOrdinaryIncome {
  kind: 'primary-sole-proprietor'|'primary-company-member';
  /** Payment interval, not the insured relationship dates. */
  paymentFrom: string;
  paymentTo: string;
  /** Eligible taxable statutory gross, all applicable ceilings already resolved. */
  gross: number;
  /** Confirmed primary occupation, standard personal contributions on this
   * same base, no employee levy, exemptions, other concurrent occupation,
   * conditional benefit or other special regime. */
  regimeConfirmed: true;
}
function validDate(date:string):boolean {
  return typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date;
}

/** Documented experimental historical deductions, not independently validated
 * pension examples. See ORDINARY-INSURED-INCOME.md for evidence and limits. */
export function ordinaryInsuredContribution(input:ReviewedOrdinaryIncome) {
  const {kind,paymentFrom,paymentTo,gross}=input;
  if(input.regimeConfirmed!==true||!validDate(paymentFrom)||!validDate(paymentTo)||paymentFrom>paymentTo||
    paymentFrom.slice(0,4)!==paymentTo.slice(0,4)||!Number.isSafeInteger(gross)||gross<=0||gross>1e12) throw new RangeError('Unconfirmed ordinary insured income');
  const year=Number(paymentFrom.slice(0,4));
  if(!((kind==='primary-sole-proprietor'&&paymentFrom>='1995-04-01'&&paymentTo<='1995-12-31')||
    (kind==='primary-company-member'&&paymentFrom>='1996-01-01'&&paymentTo<='1996-12-31'))) throw new RangeError('Unsupported ordinary insured contribution regime');
  // 4% personal health + 6% personal pension; no employee levy. Do not
  // deduct the employer/business social-insurance charge. Annual rounding
  // convention is provisional, as in the existing employee engine.
  const rate=10;
  const afterContributions=roundProduct(gross,100-rate,100);
  return {year,kind,gross,rate,afterContributions,contributions:gross-afterContributions};
}
