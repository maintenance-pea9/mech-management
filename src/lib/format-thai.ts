export type AgingTone = "fresh" | "mid" | "warn" | "crit";

export type AgingBucket = {
  tone: AgingTone;
  label: string;
  className: string;
};

const thaiDateFormatter = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const thbFormatter = new Intl.NumberFormat("th-TH", {
  style: "currency",
  currency: "THB",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const thaiNumberText = [
  "ศูนย์",
  "หนึ่ง",
  "สอง",
  "สาม",
  "สี่",
  "ห้า",
  "หก",
  "เจ็ด",
  "แปด",
  "เก้า",
] as const;

const thaiPlaceText = ["", "สิบ", "ร้อย", "พัน", "หมื่น", "แสน"] as const;

export function formatThaiDate(date: Date | string | null | undefined) {
  if (!date) {
    return "—";
  }

  return thaiDateFormatter
    .format(new Date(date))
    .replace(/\s/g, " ")
    .replace("พ.ศ. ", "");
}

export function formatTHB(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  return thbFormatter.format(Number(value));
}

export function calculateAgingMonths(receivedDate: Date, now = new Date()) {
  let months =
    (now.getUTCFullYear() - receivedDate.getUTCFullYear()) * 12 +
    (now.getUTCMonth() - receivedDate.getUTCMonth());

  if (now.getUTCDate() < receivedDate.getUTCDate()) {
    months -= 1;
  }

  return Math.max(0, months);
}

export function getAgingBucket(months: number): AgingBucket {
  if (months < 3) {
    return {
      tone: "fresh",
      label: "<3 เดือน",
      className: "bg-aging-fresh/10 text-aging-fresh",
    };
  }

  if (months < 6) {
    return {
      tone: "mid",
      label: "3-6 เดือน",
      className: "bg-aging-mid/10 text-aging-mid",
    };
  }

  if (months < 12) {
    return {
      tone: "warn",
      label: "6-12 เดือน",
      className: "bg-aging-warn/10 text-aging-warn",
    };
  }

  return {
    tone: "crit",
    label: ">12 เดือน",
    className: "bg-aging-crit/10 text-aging-crit",
  };
}

export function bahtText(value: number | string) {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return "";
  }

  const rounded = Math.round(amount * 100);
  const baht = Math.floor(rounded / 100);
  const satang = rounded % 100;

  if (baht === 0 && satang === 0) {
    return "ศูนย์บาทถ้วน";
  }

  const bahtPart = baht > 0 ? `${readThaiNumber(baht)}บาท` : "";
  const satangPart = satang > 0 ? `${readThaiNumber(satang)}สตางค์` : "ถ้วน";

  return `${bahtPart}${satangPart}`;
}

function readThaiNumber(value: number): string {
  if (value === 0) {
    return thaiNumberText[0];
  }

  const million = 1_000_000;
  const chunks: string[] = [];
  let remaining = value;

  while (remaining >= million) {
    const head = Math.floor(remaining / million);
    chunks.push(`${readThaiNumber(head)}ล้าน`);
    remaining %= million;
  }

  if (remaining > 0) {
    chunks.push(readThaiNumberUnderMillion(remaining));
  }

  return chunks.join("");
}

function readThaiNumberUnderMillion(value: number): string {
  const digits = String(value).split("").map(Number);

  return digits
    .map((digit, index) => {
      if (digit === 0) {
        return "";
      }

      const position = digits.length - index - 1;

      if (position === 1 && digit === 1) {
        return "สิบ";
      }

      if (position === 1 && digit === 2) {
        return "ยี่สิบ";
      }

      if (position === 0 && digit === 1 && digits.length > 1) {
        return "เอ็ด";
      }

      return `${thaiNumberText[digit]}${thaiPlaceText[position]}`;
    })
    .join("");
}
