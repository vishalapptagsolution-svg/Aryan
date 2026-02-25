"""Currency conversion utilities — port of src/lib/currency.ts
and the edge function's convertToINR."""

EXCHANGE_RATES = {
    "USD": 83, "$": 83,
    "EUR": 90, "€": 90,
    "GBP": 105, "£": 105,
    "AED": 23,
    "JPY": 0.56, "¥": 0.56,
    "CAD": 61,
    "AUD": 54,
    "SGD": 62,
    "CHF": 94,
    "INR": 1, "₹": 1,
}


def convert_to_inr(amount: float, currency: str) -> float:
    """Convert a monetary amount from the given currency to INR."""
    rate = EXCHANGE_RATES.get(currency.upper(), 1)
    return round(amount * rate * 100) / 100
