import Decimal from 'decimal.js';

/**
 * Exact monetary calculations using decimal.js returning INTEGER minor units (cents).
 * Floating-point arithmetic is strictly forbidden for financial ledger entries.
 */
export class MoneyUtil {
  static computeCharge(
    subtotalCents: number,
    taxRateBps: number,
    serviceChargeBps = 0,
    discountCents = 0,
  ) {
    const subtotal = new Decimal(subtotalCents);
    const discount = Decimal.min(new Decimal(discountCents), subtotal);
    const taxableBase = subtotal.minus(discount);
    const serviceCharge = taxableBase
      .mul(serviceChargeBps)
      .div(10000)
      .toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
    const tax = taxableBase
      .plus(serviceCharge)
      .mul(taxRateBps)
      .div(10000)
      .toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
    const total = taxableBase.plus(serviceCharge).plus(tax);

    return {
      subtotalCents: subtotal.toNumber(),
      discountCents: discount.toNumber(),
      serviceChargeCents: serviceCharge.toNumber(),
      taxCents: tax.toNumber(),
      totalCents: total.toNumber(),
    };
  }

  static sumCents(values: number[]): number {
    return values.reduce((acc, v) => acc.plus(v), new Decimal(0)).toNumber();
  }

  static multiplyCents(unitPriceCents: number, quantity: number): number {
    return new Decimal(unitPriceCents)
      .mul(quantity)
      .toDecimalPlaces(0, Decimal.ROUND_HALF_UP)
      .toNumber();
  }
}
