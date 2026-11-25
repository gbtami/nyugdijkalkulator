# 2027 pension-law changes — research note (2026-11-25)

## Status and sources

Parliament adopted bill T/932 on 2026-11-24 (189 votes in favour, one against). The [government announcement](https://kormany.hu/hirek/megszavazta-az-orszaggyules-a-csaladi-potlek-es-a-nyugdijminimum-emeleset) confirms the new minimum. [Vote record and bill summary](https://ogykarzat.hu/ckl43/iromany/932.html). The [government draft](https://kormany.hu/application/documents/eebeb3d2-0c16-4f75-9ef4-6045618c6b9f/download), p. 2, §§4 and 8, supplies the proposed wording. The parliamentary PDF at https://www.parlament.hu/irom43/00932/00932.pdf was blocked by CAPTCHA during this review; the promulgated final act and implementing amendments have not been verified. Treat detailed draft wording as provisional, not a production specification.

## Changes relevant to new awards

- Draft §4 replaces Tny §20(3–4): full old-age pension floor of 120,000 HUF for 2027 commencement dates, and annual adjustment from 2028 under Tny §62(1). This removes the existing low-average exception in the draft wording.
- Draft §8(a) amends Tny §21(1) to make the earnings-basis cap subject to the full-pension minimum. §8(b) narrows Tny §39(1)'s reference to §20(2), so proportionally reduced amount-service time would no longer disqualify a full pension from the floor. Verify final wording, Vhr amendments and sequencing including delayed retirement.
- The new-award minimum is distinct from separate increases for existing pension recipients; those increases remain outside project scope.
- The same day's [government tax announcement](https://kormany.hu/hirek/megszavazta-az-orszaggyules-megduplazott-csaladi-potlek-adojovairas-az-alacsonyabb-keresetueknek-kibovitett-kata-vagyonado-nyugdijemeles) describes a 2027 low-earner tax credit and KATA changes. Review whether and how they affect statutory notional pension taxation and eligible income, rather than assuming actual payroll deductions equal the pension deductions.

## Implementation gates

Keep the 2026 engine and test fixtures unchanged. In particular, do not apply 120,000 HUF to a 2026 award, or just substitute the new amount into the current minimum formula. `calculatePension` must continue rejecting 2027 awards until a verified rule/data pack exists.

Before enabling 2027:

1. Obtain the promulgated act, effective dates and implementing regulations. Confirm the final Tny §§20, 21 and 39 wording; check Vhr §§11, 14–17 and annexes and any transitional provisions.
2. Separate award-year rules (minimum amount, eligibility, low-average cap, proportional service) from historical earnings-year parameters. Extend the service multiplier input range only when special cases are verified.
3. Obtain official 2027 valorisation coefficients, contribution/tax rules, minimum wages and degression parameters. Do not silently reuse 2026 factors or approximate them as official figures.
4. Add isolated minimum-rule tests using a fixed earnings basis, covering full/partial status, low basis, reduced amount-service time, and the year boundary. Keep official 2026 observations immutable. Add end-to-end 2027 reference fixtures when available.

All sources are developer references only. No runtime fetching or personal data transfer.
