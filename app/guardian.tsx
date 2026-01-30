// app/guardian.tsx
// ✅ Paper + 토스 느낌(밝은 배경, 카드, 하단 고정 CTA, 칩/배지)로 전체 교체용

import { useLocalSearchParams } from "expo-router";
import * as React from "react";
import { Platform, ScrollView, View } from "react-native";
import {
  Button,
  Card,
  Chip,
  Divider,
  Snackbar,
  Text,
  TextInput,
  useTheme
} from "react-native-paper";

import Screen from "../components/Screen";
import { PURPOSE_LABEL, type Transfer } from "../src/core/riskEngine";
import {
  addWhitelist,
  decideTransfer,
  getSettings,
  listTransfers,
  listWhitelist,
  removeWhitelist,
  setLimitOnce,
} from "../src/services/mockStore";

const onlyNumber = (s: string) => s.replace(/[^\d]/g, "");
const toWon = (n: number) => `${n.toLocaleString("ko-KR")}원`;

async function confirmOnAllPlatforms(title: string, message: string): Promise<boolean> {
  if (Platform.OS === "web") {
    // eslint-disable-next-line no-restricted-globals
    return confirm(`${title}\n\n${message}`);
  }
  // react-native-paper Dialog까지 넣고 싶으면 추가 가능하지만,
  // 지금은 최소 의존으로 web=confirm, native=confirm 대체 없이 바로 진행
  // native는 실제 배포 기준이면 Dialog 권장
  return new Promise((resolve) => {
    // Alert는 Paper 톤이랑 안 맞지만, 최소 수정용
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { Alert } = require("react-native");
    Alert.alert(title, message, [
      { text: "취소", style: "cancel", onPress: () => resolve(false) },
      { text: "확인", onPress: () => resolve(true) },
    ]);
  });
}

function StatusChip({ status }: { status: Transfer["status"] }) {
  if (status === "PENDING") return <Chip compact>대기</Chip>;
  if (status === "APPROVED") return <Chip compact>승인</Chip>;
  return <Chip compact>거절</Chip>;
}

function RiskBadges({ t }: { t: Transfer }) {
  const flags = t.risk;
  if (t.whitelisted) return <Chip compact>프리패스</Chip>;

  const arr: React.ReactNode[] = [];
  if (flags?.limitExceeded) arr.push(<Chip key="limit" compact>한도초과</Chip>);
  if (flags?.smurfing) arr.push(<Chip key="smurf" compact>스머핑</Chip>);
  if (flags?.repeatedRecipient) arr.push(<Chip key="repeat" compact>동일수취인</Chip>);

  if (arr.length === 0) return <Chip compact>정상</Chip>;
  return <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>{arr}</View>;
}

export default function Guardian() {
  const theme = useTheme();
  const params = useLocalSearchParams<{ pairId?: string }>();
  const pairId = String(params.pairId ?? "demo-pair-1");

  const [items, setItems] = React.useState<Transfer[]>([]);
  const [snack, setSnack] = React.useState({ visible: false, text: "" });

  const refresh = React.useCallback(() => setItems(listTransfers(pairId)), [pairId]);

  React.useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 1500);
    return () => clearInterval(timer);
  }, [refresh]);

  // 설정 / 입력
  const settings = getSettings(pairId);
  const limitOnce = settings.limitOnce;

  const [limitInput, setLimitInput] = React.useState(String(limitOnce));
  const [wlInput, setWlInput] = React.useState("");
  const [whitelist, setWhitelist] = React.useState<string[]>(() => listWhitelist(pairId));

  React.useEffect(() => {
    // pairId 변경되면 현재값으로 입력 갱신
    setLimitInput(String(getSettings(pairId).limitOnce));
    setWhitelist(listWhitelist(pairId));
  }, [pairId]);

  const pending = React.useMemo(() => items.filter((t) => t.status === "PENDING"), [items]);
  const done = React.useMemo(() => items.filter((t) => t.status !== "PENDING"), [items]);

  const onSaveLimit = () => {
    const v = Number(onlyNumber(limitInput) || "0");
    if (!Number.isFinite(v) || v <= 0) {
      setSnack({ visible: true, text: "한도를 올바르게 입력해 주세요." });
      return;
    }
    setLimitOnce(pairId, v);
    setSnack({ visible: true, text: `한도 저장: ${toWon(v)}` });
  };

  const quickSet = (v: number) => setLimitInput(String(v));

  const onAddWhitelist = () => {
    const raw = wlInput.trim();
    if (!raw) return;
    addWhitelist(pairId, raw);
    setWhitelist(listWhitelist(pairId));
    setWlInput("");
    setSnack({ visible: true, text: "프리패스 추가 완료" });
  };

  const onRemoveWhitelist = (name: string) => {
    removeWhitelist(pairId, name);
    setWhitelist(listWhitelist(pairId));
    setSnack({ visible: true, text: "프리패스 삭제 완료" });
  };

  const onDecide = async (id: string, decision: "APPROVED" | "REJECTED") => {
    const ok = await confirmOnAllPlatforms(
      decision === "APPROVED" ? "승인하시겠어요?" : "거절하시겠어요?",
      "결정 후 상태가 변경됩니다."
    );
    if (!ok) return;

    decideTransfer(id, decision);
    refresh();
    setSnack({ visible: true, text: decision === "APPROVED" ? "승인 처리됨" : "거절 처리됨" });
  };

  const TransferRow = ({ t }: { t: Transfer }) => (
    <Card
      style={{
        borderRadius: 18,
        backgroundColor: theme.colors.surface,
        borderWidth: 1,
        borderColor: theme.colors.outlineVariant ?? theme.colors.outline,
      }}
    >
      <Card.Content style={{ gap: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View style={{ gap: 2 }}>
            <Text style={{ fontWeight: "800", fontSize: 16 }}>{t.toName}</Text>
            <Text style={{ opacity: 0.7 }}>
              {(PURPOSE_LABEL as any)?.[t.purpose] ?? t.purpose}
              {t.purpose === "ETC" && t.purposeNote ? ` · ${t.purposeNote}` : ""}
            </Text>
          </View>

          <View style={{ alignItems: "flex-end", gap: 6 }}>
            <Text style={{ fontWeight: "900", fontSize: 16 }}>{toWon(t.amount)}</Text>
            <StatusChip status={t.status} />
          </View>
        </View>

        <RiskBadges t={t} />

        {t.status === "PENDING" && (
          <View style={{ flexDirection: "row", gap: 10, marginTop: 2 }}>
            <Button
              mode="contained"
              onPress={() => onDecide(t.id, "APPROVED")}
              style={{ flex: 1, borderRadius: 14 }}
              contentStyle={{ height: 46 }}
            >
              승인
            </Button>
            <Button
              mode="outlined"
              onPress={() => onDecide(t.id, "REJECTED")}
              style={{ flex: 1, borderRadius: 14 }}
              contentStyle={{ height: 46 }}
            >
              거절
            </Button>
          </View>
        )}
      </Card.Content>
    </Card>
  );

  return (
    <Screen title="보호자">
      {/* Scroll + 하단 고정 버튼 영역 확보 */}
      <ScrollView
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 120,
          gap: 12,
        }}
      >
        {/* 상단 요약 카드 */}
        <Card style={{ borderRadius: 20 }}>
          <Card.Content style={{ gap: 6 }}>
            <Text variant="titleLarge" style={{ fontWeight: "800" }}>
              보호자
            </Text>
            <Text style={{ opacity: 0.7 }}>pairId · {pairId}</Text>

            <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 6 }}>
              <View style={{ gap: 2 }}>
                <Text style={{ opacity: 0.7 }}>1회 한도</Text>
                <Text style={{ fontWeight: "900", fontSize: 18 }}>{toWon(limitOnce)}</Text>
              </View>
              <View style={{ alignItems: "flex-end", gap: 2 }}>
                <Text style={{ opacity: 0.7 }}>프리패스</Text>
                <Text style={{ fontWeight: "900", fontSize: 16 }}>{whitelist.length}명</Text>
              </View>
            </View>

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
              <Chip compact>대기 {pending.length}</Chip>
              <Chip compact>전체 {items.length}</Chip>
            </View>
          </Card.Content>
        </Card>

        {/* 한도 설정 */}
        <Card style={{ borderRadius: 20 }}>
          <Card.Content style={{ gap: 10 }}>
            <Text variant="titleMedium" style={{ fontWeight: "800" }}>
              1회 안전 한도
            </Text>
            <Text style={{ opacity: 0.7 }}>
              {toWon(limitOnce)} 이하: 자동 승인 · 초과/동일수취인 반복: 승인 필요
            </Text>

            <TextInput
              label="한도"
              mode="outlined"
              value={limitInput}
              onChangeText={(t) => setLimitInput(onlyNumber(t))}
              keyboardType={Platform.OS === "web" ? "numeric" : "number-pad"}
              outlineStyle={{ borderRadius: 14 }}
              right={<TextInput.Affix text="원" />}
            />

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              <Button mode="outlined" compact onPress={() => quickSet(300000)} style={{ borderRadius: 999 }}>
                30만
              </Button>
              <Button mode="outlined" compact onPress={() => quickSet(500000)} style={{ borderRadius: 999 }}>
                50만
              </Button>
              <Button mode="outlined" compact onPress={() => quickSet(1000000)} style={{ borderRadius: 999 }}>
                100만
              </Button>
            </View>

            <Button mode="contained" onPress={onSaveLimit} style={{ borderRadius: 14 }} contentStyle={{ height: 52 }}>
              한도 저장
            </Button>
          </Card.Content>
        </Card>

        {/* 프리패스 */}
        <Card style={{ borderRadius: 20 }}>
          <Card.Content style={{ gap: 10 }}>
            <Text variant="titleMedium" style={{ fontWeight: "800" }}>
              프리패스(신뢰 대상)
            </Text>
            <Text style={{ opacity: 0.7 }}>등록된 대상은 한도/위험 조건과 무관하게 자동 승인됩니다.</Text>

            <TextInput
              label="이름(또는 메모)"
              mode="outlined"
              value={wlInput}
              onChangeText={setWlInput}
              outlineStyle={{ borderRadius: 14 }}
              placeholder="예: 김00 / 전기요금"
            />

            <Button mode="contained" onPress={onAddWhitelist} style={{ borderRadius: 14 }} contentStyle={{ height: 52 }}>
              프리패스 추가
            </Button>

            <Divider />

            <Text style={{ fontWeight: "800" }}>등록 목록 ({whitelist.length})</Text>

            {whitelist.length === 0 ? (
              <Text style={{ opacity: 0.7 }}>아직 등록된 프리패스가 없습니다.</Text>
            ) : (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {whitelist.map((name) => (
                  <Chip key={name} onClose={() => onRemoveWhitelist(name)}>
                    {name}
                  </Chip>
                ))}
              </View>
            )}
          </Card.Content>
        </Card>

        {/* 승인대기 */}
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text variant="titleMedium" style={{ fontWeight: "800" }}>
              승인 대기
            </Text>
            <Button mode="text" compact onPress={refresh}>
              새로고침
            </Button>
          </View>

          {pending.length === 0 ? (
            <Card style={{ borderRadius: 18 }}>
              <Card.Content>
                <Text style={{ opacity: 0.7 }}>승인 대기 요청이 없습니다.</Text>
              </Card.Content>
            </Card>
          ) : (
            pending.map((t) => <TransferRow key={t.id} t={t} />)
          )}
        </View>

        {/* 처리 완료 */}
        <View style={{ gap: 8, marginTop: 6 }}>
          <Text variant="titleMedium" style={{ fontWeight: "800" }}>
            처리 완료
          </Text>
          {done.length === 0 ? (
            <Card style={{ borderRadius: 18 }}>
              <Card.Content>
                <Text style={{ opacity: 0.7 }}>처리된 요청이 없습니다.</Text>
              </Card.Content>
            </Card>
          ) : (
            done.slice(0, 20).map((t) => <TransferRow key={t.id} t={t} />)
          )}
        </View>
      </ScrollView>

      {/* 하단 고정 CTA */}
      <View style={{ position: "absolute", left: 16, right: 16, bottom: 16, gap: 10 }}>
        <Button mode="contained" onPress={refresh} style={{ borderRadius: 14 }} contentStyle={{ height: 54 }}>
          새로고침
        </Button>
      </View>

      <Snackbar visible={snack.visible} onDismiss={() => setSnack({ visible: false, text: "" })} duration={1800}>
        {snack.text}
      </Snackbar>
    </Screen>
  );
}
