const formatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/** "ETB 45,000" from a number or a Decimal string. */
export function formatPrice(value) {
    const n = Number(value);
    return Number.isFinite(n) ? `ETB ${formatter.format(n)}` : '';
}
