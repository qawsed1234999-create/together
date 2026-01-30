// components/Screen.tsx (예시)
import * as React from "react";
import { Platform, SafeAreaView, View } from "react-native";
import { Text, useTheme } from "react-native-paper";

export default function Screen({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  const theme = useTheme();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <View style={{ flex: 1 }}>
        {!!title && (
          <View style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10 }}>
            <Text
              variant="headlineLarge"
              style={{
                fontWeight: "900",          // ✅ 핵심
                letterSpacing: -0.6,        // ✅ 토스 느낌(자간 살짝 당김)
                color: theme.colors.onBackground,
                ...(Platform.OS === "web"
                  ? { fontFamily: "system-ui" } // ✅ web에서 굵기 적용 안정화
                  : null),
              }}
            >
              {title}
            </Text>
          </View>
        )}

        {children}
      </View>
    </SafeAreaView>
  );
}
