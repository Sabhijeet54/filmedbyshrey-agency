export const enquiryTone = (s: string): "neutral" | "good" | "warn" | "bad" | "info" =>
  (({ Received: "info", "Under review": "info", "In discussion": "info", "Checking availability": "info", "Quotation sent": "warn", "Awaiting payment": "warn", Confirmed: "good", "In progress": "good", Completed: "good", Cancelled: "bad" }) as Record<string, any>)[s] || "neutral";
