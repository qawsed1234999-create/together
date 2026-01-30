// src/services/mockStore.ts

import type { Transfer, TransferPurpose, TransferRiskResult, TransferStatus } from "../core/riskEngine";
import { evaluateTransfer } from "../core/riskEngine";

// 메모리 저장소(데모용)
let transfers: Transfer[] = [];

// pairId별 설정 저장
const settingsByPair: Record<string, { limitOnce: number }> = {};

// pairId별 whitelist 저장(정규화된 이름)
const whitelistByPair: Record<string, Set<string>> = {};

const makeId = () => `${Date.now()}-${Math.random().toString(16).slice(2)}`;

function normalizeName(name: string) {
  return String(name ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[()\-_.]/g, "");
}

export function getSettings(pairId: string) {
  if (!settingsByPair[pairId]) settingsByPair[pairId] = { limitOnce: 300000 };
  return settingsByPair[pairId];
}

export function setLimitOnce(pairId: string, limitOnce: number) {
  const v = Number(limitOnce);
  if (!Number.isFinite(v) || v <= 0) return;
  if (!settingsByPair[pairId]) settingsByPair[pairId] = { limitOnce: 300000 };
  settingsByPair[pairId].limitOnce = v;
}

export function listWhitelist(pairId: string): string[] {
  const set = whitelistByPair[pairId] ?? new Set<string>();
  return Array.from(set.values()).sort();
}

export function addWhitelist(pairId: string, toName: string): void {
  const key = normalizeName(toName);
  if (!key) return;
  if (!whitelistByPair[pairId]) whitelistByPair[pairId] = new Set<string>();
  whitelistByPair[pairId].add(key);
}

export function removeWhitelist(pairId: string, toName: string): void {
  const key = normalizeName(toName);
  const set = whitelistByPair[pairId];
  if (!set) return;
  set.delete(key);
}

export function isWhitelisted(pairId: string, toName: string): boolean {
  const key = normalizeName(toName);
  const set = whitelistByPair[pairId];
  if (!set) return false;
  return set.has(key);
}

// ✅ 입력 risk를 신뢰하지 않고(또는 없어도),
// ✅ createTransfer 내부에서 최신 설정/이력으로 리스크 계산 + status 결정
export function createTransfer(input: {
  pairId: string;
  toName: string;
  amount: number;
  purpose: TransferPurpose;
  purposeNote?: string;

  // 하위호환: 혹시 기존 코드가 risk를 넘기면 받아는 주되, 우선순위 낮게 처리
  risk?: TransferRiskResult | { needsDoubleCheck?: boolean; flags?: any } | any;
}): Transfer {
  const pairId = String(input.pairId ?? "").trim();
  const toName = String(input.toName ?? "").trim();
  const amount = Number(input.amount) || 0;

  const whitelisted = isWhitelisted(pairId, toName);

  const settings = getSettings(pairId);
  const recentTransfers = listTransfers(pairId);

  // ✅ 여기서 리스크를 “정식” 계산
  const computedRisk = evaluateTransfer({
    amount,
    toName,
    recentTransfers,
    limitOnce: settings.limitOnce,
  });

  // 프리패스면 무조건 자동 승인
  const needsDoubleCheck = whitelisted ? false : computedRisk.needsDoubleCheck;
  const status: TransferStatus = needsDoubleCheck ? "PENDING" : "APPROVED";

  const note = input.purpose === "ETC" ? String(input.purposeNote ?? "").trim() : undefined;

  const t: Transfer = {
    id: makeId(),
    pairId,
    toName,
    amount,
    purpose: input.purpose,
    purposeNote: note || undefined,
    status,
    createdAt: new Date().toISOString(),
    decisionAt: status === "PENDING" ? undefined : new Date().toISOString(),

    // ✅ 표시용 플래그는 computedRisk 기준으로 저장
    risk: computedRisk.flags,
    whitelisted,
  };

  transfers = [t, ...transfers];
  return t;
}

export function listTransfers(pairId: string): Transfer[] {
  return transfers.filter((t) => t.pairId === pairId);
}

export function decideTransfer(id: string, decision: "APPROVED" | "REJECTED"): void {
  transfers = transfers.map((t) =>
    t.id === id ? { ...t, status: decision, decisionAt: new Date().toISOString() } : t
  );
}

// 디버그용: 초기화(원하면 쓰세요)
export function __resetAll() {
  transfers = [];
  for (const k of Object.keys(settingsByPair)) delete settingsByPair[k];
  for (const k of Object.keys(whitelistByPair)) delete whitelistByPair[k];
}
