import re

PATTERNS: list[tuple[str, str, str]] = [
    (r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b", "EMAIL", "<EMAIL>"),
    (r"\b\d{10}\b", "PHONE_10", "<PHONE>"),
    (r"\+91[-\s]?\d{10}\b", "PHONE_IN", "<PHONE_IN>"),
    (r"\b\d{12}\b", "AADHAAR", "<AADHAAR>"),
    (r"\b[A-Z]{5}[0-9]{4}[A-Z]{1}\b", "PAN", "<PAN>"),
    (r"\b\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}[Z]{1}[A-Z\d]{1}\b", "GSTIN", "<GSTIN>"),
    (r"\b(?:4[0-9]{12}(?:[0-9]{3})?|5[1-5][0-9]{14}|3[47][0-9]{13})\b", "CREDIT_CARD", "<CARD>"),
    (r"\b[1-9][0-9]{9,17}\b", "BANK_ACCOUNT", "<ACCT>"),
    (r"\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b", "IP_ADDRESS", "<IP>"),
]


def mask_pii(text: str) -> str:
    masked = text
    for pattern, label, replacement in PATTERNS:
        masked = re.sub(pattern, replacement, masked, flags=re.IGNORECASE)
    return masked


def get_pii_summary(text: str) -> dict[str, list[str]]:
    summary: dict[str, list[str]] = {}
    for pattern, label, _ in PATTERNS:
        matches = re.findall(pattern, text, re.IGNORECASE)
        if matches:
            summary[label] = matches[:5]
    return summary
