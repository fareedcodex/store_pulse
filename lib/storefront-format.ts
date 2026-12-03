export function formatStorePrice(value: number, currency: string): string {
  const supportedCurrency = currency === "NGN" ? "NGN" : "USD";
  return new Intl.NumberFormat(
    supportedCurrency === "NGN" ? "en-NG" : "en-US",
    { style: "currency", currency: supportedCurrency },
  ).format(value);
}
