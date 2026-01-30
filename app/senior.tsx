// app/senior.tsx

import { useLocalSearchParams, useRouter } from "expo-router";
import * as React from "react";
import { Platform, ScrollView, View } from "react-native";
import {
  Button,
  Card,
  Chip,
  Divider,
  HelperText,
  IconButton,
  Modal,
  Portal,
  RadioButton,
  Snackbar,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";

import Screen from "../components/Screen";
import { evaluateTransfer, PURPOSE_LABEL, type TransferPurpose } from "../src/core/riskEngine";
import { createTransfer, getSettings, isWhitelisted, listTransfers } from "../src/services/mockStore";
import { useScale } from "../src/ui/scale";

const PURPOSES: TransferPurpose[] = ["ALLOWANCE", "BILLS", "FOOD", "HEALTH", "TRANSPORT", "ETC"];

const onlyNumber = (s: string) => s.replace(/[^\d]/g, "");
const toWon = (n: number) => `${n.toLocaleString("ko-KR")}원`;

export default function Senior() {
  const theme = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ pairId?: string }>();
  const pairId = String(params.pairId ?? "demo-pair-1");

  // ✅ 돋보기(앱 내 확대)
  const { scale, setScale, s } = useScale();
  const [zoomOpen, setZoomOpen] = React.useState(false);

  // 폼
  const [toName, setToName] = React.useState("김00");
  const [amountText, setAmountText] = React.useState("100000");
  const [purpose, setPurpose] = React.useState<TransferPurpose>("ALLOWANCE");
  const [purposeNote, setPurposeNote] = React.useState("");

  const [snack, setSnack] = React.useState({ visible: false, text: "" });

  // 리스트
  const [items, setItems] = React.useState(() => listTransfers(pairId));
  const refresh = React.useCallback(() => setItems(listTransfers(pairId)), [pairId]);

  React.useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 1500);
    return () => clearInterval(timer);
  }, [refresh]);

  const settings = getSettings(pairId);
  const limitOnce = settings.limitOnce;

  const amount = React.useMemo(() => Number(onlyNumber(amountText) || "0"), [amountText]);
  const whitelisted = React.useMemo(() => isWhitelisted(pairId, toName), [pairId, toName]);

  // 목적이 기타가 아니면 note 비우기
  React.useEffect(() => {
    if (purpose !== "ETC") setPurposeNote("");
  }, [purpose]);

  // 입력 검증
  const toNameOk = toName.trim().length > 0;
  const amountOk = amount > 0;
  const overLimit = amount > limitOnce && !whitelisted;
  const canSubmit = toNameOk && amountOk;

  // 금액 입력/퀵액션
  const onChangeAmount = (t: string) => setAmountText(onlyNumber(t));
  const setAmountBy = (delta: number) => setAmountText(String(Math.max(0, amount + delta)));
  const setAmountMax = () => setAmountText(String(limitOnce));

  const submit = () => {
    // ✅ riskEngine은 “요청 생성 전에 판단”만 하면 됨
    // (mockStore가 needsDoubleCheck면 PENDING 처리)
    const risk = evaluateTransfer({
      amount,
      toName,
      recentTransfers: listTransfers(pairId),
      limitOnce,
    });

    createTransfer({
      pairId,
      toName,
      amount,
      purpose,
      purposeNote,
      risk,
    });

    setSnack({ visible: true, text: risk.needsDoubleCheck ? "보호자 승인 요청을 보냈어요." : "요청이 승인되었어요." });
    refresh();
  };

  return (
    <Screen title="">
      <ScrollView
        contentContainerStyle={{
          padding: s(16),
          paddingBottom: s(120),
          gap: s(12),
          backgroundColor: theme.colors.background,
        }}
      >
        {/* ✅ 상단 헤더(시니어 + 돋보기) */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text
            style={{
              fontSize: s(36),
              fontWeight: "900",
              letterSpacing: -0.8,
            }}
          >
            시니어
          </Text>

          <IconButton
            icon="magnify-plus-outline"
            size={s(26)}
            onPress={() => setZoomOpen(true)}
            style={{ margin: 0 }}
          />
        </View>

        {/* 상단 상태 카드 */}
        <Card
          style={{
            borderRadius: s(22),
            backgroundColor: theme.colors.surface,
            borderWidth: 1,
            borderColor: theme.colors.outlineVariant ?? theme.colors.outline,
          }}
        >
          <Card.Content style={{ gap: s(6), paddingVertical: s(14) }}>
            <Text style={{ fontSize: s(26), fontWeight: "900", letterSpacing: -0.4 }}>
              송금 요청
            </Text>

            <Text style={{ opacity: 0.7, fontSize: s(14) }}>pairId · {pairId}</Text>

            <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: s(8) }}>
              <View style={{ gap: s(2) }}>
                <Text style={{ opacity: 0.7, fontSize: s(14) }}>1회 한도</Text>
                <Text style={{ fontSize: s(22), fontWeight: "900" }}>{toWon(limitOnce)}</Text>
              </View>

              <View style={{ alignItems: "flex-end", gap: s(2) }}>
                <Text style={{ opacity: 0.7, fontSize: s(14) }}>프리패스</Text>
                <Text style={{ fontSize: s(18), fontWeight: "900" }}>{whitelisted ? "적용됨" : "없음"}</Text>
              </View>
            </View>
          </Card.Content>
        </Card>

        {/* 입력 카드 */}
        <Card
          style={{
            borderRadius: s(22),
            backgroundColor: theme.colors.surface,
            borderWidth: 1,
            borderColor: theme.colors.outlineVariant ?? theme.colors.outline,
          }}
        >
          <Card.Content style={{ gap: s(12), paddingVertical: s(14) }}>
            <TextInput
              label="받는 사람"
              mode="outlined"
              value={toName}
              onChangeText={setToName}
              outlineStyle={{ borderRadius: s(16) }}
              style={{ backgroundColor: theme.colors.surface }}
              contentStyle={{ fontSize: s(18), paddingVertical: s(8) }}
            />
            {!toNameOk && <HelperText type="error">받는 사람을 입력해 주세요.</HelperText>}

            <TextInput
              label="금액"
              mode="outlined"
              value={amountText ? Number(amountText).toLocaleString("ko-KR") : ""}
              onChangeText={onChangeAmount}
              keyboardType={Platform.OS === "web" ? "numeric" : "number-pad"}
              outlineStyle={{ borderRadius: s(16) }}
              style={{ backgroundColor: theme.colors.surface }}
              contentStyle={{ fontSize: s(18), paddingVertical: s(8) }}
              right={<TextInput.Affix text="원" />}
            />
            {!amountOk && <HelperText type="error">0원보다 큰 금액을 입력해 주세요.</HelperText>}

            {/* 퀵 버튼 */}
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: s(8) }}>
              <Button
                mode="outlined"
                compact
                onPress={() => setAmountBy(10000)}
                style={{ borderRadius: 999 }}
                contentStyle={{ height: s(40) }}
                labelStyle={{ fontSize: s(14), fontWeight: "800" }}
              >
                +1만
              </Button>
              <Button
                mode="outlined"
                compact
                onPress={() => setAmountBy(50000)}
                style={{ borderRadius: 999 }}
                contentStyle={{ height: s(40) }}
                labelStyle={{ fontSize: s(14), fontWeight: "800" }}
              >
                +5만
              </Button>
              <Button
                mode="outlined"
                compact
                onPress={() => setAmountBy(100000)}
                style={{ borderRadius: 999 }}
                contentStyle={{ height: s(40) }}
                labelStyle={{ fontSize: s(14), fontWeight: "800" }}
              >
                +10만
              </Button>
              <Button
                mode="text"
                compact
                onPress={setAmountMax}
                contentStyle={{ height: s(40) }}
                labelStyle={{ fontSize: s(14), fontWeight: "800" }}
              >
                한도까지
              </Button>
            </View>

            {overLimit && (
              <HelperText type="error">
                1회 한도 {toWon(limitOnce)} 를 초과했어요. 보호자 승인 필요할 수 있어요.
              </HelperText>
            )}

            <Divider />

            <Text style={{ fontWeight: "900", fontSize: s(18) }}>목적</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: s(8) }}>
              {PURPOSES.map((p) => (
                <Chip
                  key={p}
                  selected={purpose === p}
                  showSelectedCheck
                  onPress={() => setPurpose(p)}
                  style={{
                    borderRadius: 999,
                    backgroundColor: purpose === p ? "#E8F1FF" : undefined,
                    paddingHorizontal: s(6),
                  }}
                  textStyle={{ fontSize: s(14), fontWeight: "800" }}
                >
                  {PURPOSE_LABEL?.[p] ?? p}
                </Chip>
              ))}
            </View>

            {purpose === "ETC" && (
              <TextInput
                label="기타 설명"
                mode="outlined"
                value={purposeNote}
                onChangeText={setPurposeNote}
                outlineStyle={{ borderRadius: s(16) }}
                style={{ backgroundColor: theme.colors.surface }}
                contentStyle={{ fontSize: s(18), paddingVertical: s(8) }}
              />
            )}
          </Card.Content>
        </Card>

        {/* 최근 요청 카드 */}
        <Card
          style={{
            borderRadius: s(22),
            backgroundColor: theme.colors.surface,
            borderWidth: 1,
            borderColor: theme.colors.outlineVariant ?? theme.colors.outline,
          }}
        >
          <Card.Content style={{ gap: s(10), paddingVertical: s(14) }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ fontSize: s(18), fontWeight: "900" }}>최근 요청</Text>
              <Button mode="text" compact onPress={refresh} labelStyle={{ fontSize: s(14), fontWeight: "800" }}>
                새로고침
              </Button>
            </View>

            {items.length === 0 ? (
              <Text style={{ opacity: 0.7, fontSize: s(14) }}>아직 요청이 없습니다.</Text>
            ) : (
              <View style={{ gap: s(10) }}>
                {items.slice(0, 5).map((it: any, idx: number) => (
                  <View key={`${it.id ?? idx}`} style={{ gap: s(4) }}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                      <Text style={{ fontWeight: "900", fontSize: s(16) }}>{it.toName}</Text>
                      <Text style={{ fontWeight: "900", fontSize: s(16) }}>{toWon(it.amount)}</Text>
                    </View>

                    <Text style={{ opacity: 0.7, fontSize: s(14) }}>
                      {(PURPOSE_LABEL as Record<string, string>)?.[it.purpose] ?? it.purpose}
                      {it.purpose === "ETC" && it.purposeNote ? ` · ${it.purposeNote}` : ""}
                    </Text>
                    <Divider />
                  </View>
                ))}
              </View>
            )}
          </Card.Content>
        </Card>
      </ScrollView>

      {/* ✅ 하단 고정 CTA */}
      <View style={{ position: "absolute", left: s(16), right: s(16), bottom: s(16), gap: s(10) }}>
        <Button
          mode="contained"
          disabled={!canSubmit}
          onPress={submit}
          contentStyle={{ height: s(58) }}
          style={{ borderRadius: s(16) }}
          labelStyle={{ fontSize: s(16), fontWeight: "900" }}
        >
          요청 만들기
        </Button>

        <Button
          mode="outlined"
          onPress={() => router.push({ pathname: "/guardian", params: { pairId } })}
          contentStyle={{ height: s(58) }}
          style={{ borderRadius: s(16) }}
          labelStyle={{ fontSize: s(16), fontWeight: "900" }}
        >
          보호자 화면으로 이동
        </Button>
      </View>

      {/* ✅ 돋보기 모달 */}
      <Portal>
        <Modal
          visible={zoomOpen}
          onDismiss={() => setZoomOpen(false)}
          contentContainerStyle={{
            marginHorizontal: s(16),
            padding: s(16),
            borderRadius: s(18),
            backgroundColor: "white",
          }}
        >
          <Text style={{ fontSize: s(18), fontWeight: "900" }}>화면 크게 보기</Text>
          <Text style={{ opacity: 0.7, marginTop: s(6), marginBottom: s(12), fontSize: s(14) }}>
            글자와 버튼 크기가 함께 커집니다.
          </Text>

          <RadioButton.Group onValueChange={(v) => setScale(Number(v) as any)} value={String(scale)}>
            <RadioButton.Item label="보통" value="1" />
            <RadioButton.Item label="크게" value="1.15" />
            <RadioButton.Item label="아주 크게" value="1.3" />
          </RadioButton.Group>

          <Button mode="contained" onPress={() => setZoomOpen(false)} style={{ borderRadius: s(14) }}>
            적용
          </Button>
        </Modal>
      </Portal>

      <Snackbar visible={snack.visible} onDismiss={() => setSnack({ visible: false, text: "" })} duration={2000}>
        {snack.text}
      </Snackbar>
    </Screen>
  );
}
