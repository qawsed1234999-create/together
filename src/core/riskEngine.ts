// src/core/riskEngine.ts

export type TransferStatus = "PENDING" | "APPROVED" | "REJECTED";

export type TransferPurpose =
  | "ALLOWANCE"
  | "BILLS"
  | "FOOD"
  | "HEALTH"
  | "TRANSPORT"
  | "ETC";

export const PURPOSE_LABEL: Record<TransferPurpose, string> = {
  ALLOWANCE: "용돈",
  BILLS: "공과금",
  FOOD: "식비",
  HEALTH: "의료/약",
  TRANSPORT: "교통",
  ETC: "기타",
};

export type TransferRiskFlags = {
  limitExceeded: boolean;
  smurfing: boolean;
  repeatedRecipient: boolean;
};

export type TransferRiskResult = {
  needsDoubleCheck: boolean;
  flags: TransferRiskFlags;
};

export type Transfer = {
  id: string;
  pairId: string;
  toName: string;
  amount: number;
  purpose: TransferPurpose;
  purposeNote?: string;
  status: TransferStatus;
  createdAt: string;
  decisionAt?: string;

  // 위험 플래그(표시용)
  risk?: TransferRiskFlags;

  // 프리패스 여부(표시용)
  whitelisted?: boolean;
};

// ------------------------------
// Utils
// ------------------------------
function safeNumber(v: unknown, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function safeTimeMs(v: unknown) {
  const t = new Date(String(v ?? "")).getTime();
  return Number.isFinite(t) ? t : 0;
}

function normalizeName(name: unknown) {
  return String(name ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[()\-_.]/g, "");
}

function withinWindow(now: number, createdAt: unknown, windowMs: number) {
  const t = safeTimeMs(createdAt);
  if (!t) return false;
  return now - t <= windowMs;
}

// ------------------------------
// Risk Engine
// ------------------------------
export type EvaluateTransferInput = {
  amount: number;
  toName: string;

  // optional로 바꿔서 호출부가 빼먹어도 절대 안 터지게
  recentTransfers?: Transfer[];

  // optional로 바꿔서 기본값 설정
  limitOnce?: number;

  // 같은 사람 반복 체크 시간창(기본 24시간)
  repeatWindowMs?: number;

  // 스머핑 체크 시간창(기본 10분)
  smurfWindowMs?: number;
};

export function evaluateTransfer(input: EvaluateTransferInput): TransferRiskResult {
  const now = Date.now();

  const amount = safeNumber(input?.amount, 0);
  const toName = String(input?.toName ?? "");

  const recentTransfers: Transfer[] = Array.isArray(input?.recentTransfers) ? input.recentTransfers : [];

  const limitOnce = safeNumber(input?.limitOnce, 0);

  // 기본 시간창
  const smurfWindowMs = safeNumber(input?.smurfWindowMs, 10 * 60 * 1000); // 10분
  const repeatWindowMs = safeNumber(input?.repeatWindowMs, 24 * 60 * 60 * 1000); // 24시간

  // 1) 한도 초과 (limitOnce가 0이면 의미 없으니 false로 처리)
  const limitExceeded = limitOnce > 0 ? amount > limitOnce : false;

  // 2) 스머핑: 짧은 시간 내 합계가 한도 넘는지
  const recentSum = recentTransfers
    .filter((t) => withinWindow(now, t?.createdAt, smurfWindowMs))
    .reduce((sum, t) => sum + safeNumber(t?.amount, 0), 0);

  const smurfing = limitOnce > 0 ? recentSum + amount > limitOnce : false;

  // 3) 같은 수신인 반복(기본 24시간 내)
  const key = normalizeName(toName);

  const repeatedRecipient =
    !!key &&
    recentTransfers.some((t) => {
      if (!withinWindow(now, t?.createdAt, repeatWindowMs)) return false;
      return normalizeName(t?.toName) === key;
    });

  const needsDoubleCheck = limitExceeded || smurfing || repeatedRecipient;

  return {
    needsDoubleCheck,
    flags: { limitExceeded, smurfing, repeatedRecipient },
  };
}
