export function formatBirr(amount: number): string {
  return amount === 0 ? '00,000 birr' : `${amount.toLocaleString('en-US')} birr`;
}
