import { useRouter } from "expo-router";
import * as React from "react";
import { View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";

export default function Index() {
  const router = useRouter();
  const theme = useTheme();

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 16, justifyContent: "space-between" }}>
        {/* 1) 히어로(빈 공간 채우는 핵심) */}
        <View style={{ height: 300, borderRadius: 24, overflow: "hidden", backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.outline }}>
          {/* 이미지 안 쓸 거면, 이 영역만으로도 “꽉 찬 느낌” 납니다 */}
          <View style={{ flex: 1, backgroundColor: "#E8F1FF" }} />
          <View style={{ position: "absolute", left: 18, bottom: 18 }}>
            <Text style={{ fontSize: 14, opacity: 0.75 }}>안전한 송금 요청</Text>
            <Text style={{ fontSize: 22, fontWeight: "700", marginTop: 6, lineHeight: 28 }}>
              보호자 승인으로{`\n`}실수 없는 송금
            </Text>
          </View>
        </View>

        {/* 2) 설명(중간 콘텐츠) */}
        <View style={{ gap: 10, marginTop: 18 }}>
          <Text style={{ fontSize: 20, fontWeight: "700" }}>어떤 역할로 시작할까요?</Text>
          <Text style={{ fontSize: 15, opacity: 0.7, lineHeight: 22 }}>
            시니어는 송금 요청을 만들고,{"\n"}보호자는 한도/프리패스 설정과 승인을 합니다.
          </Text>
        </View>

        {/* 3) 하단 CTA(토스 핵심) */}
        <View style={{ gap: 10, marginTop: 18 }}>
          <Button
            mode="contained"
            onPress={() => router.push("/senior")}
            contentStyle={{ height: 54 }}
            style={{ borderRadius: 14 }}
          >
            시니어로 시작
          </Button>

          <Button
            mode="outlined"
            onPress={() => router.push("/guardian")}
            contentStyle={{ height: 54 }}
            style={{ borderRadius: 14 }}
          >
            보호자로 시작
          </Button>
        </View>
      </View>
    </View>
  );
}
