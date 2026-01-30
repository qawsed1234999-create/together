import * as React from "react";
import { Platform, View } from "react-native";
import { useTheme } from "react-native-paper";

export default function MobileFrame({ children }: { children: React.ReactNode }) {
  const theme = useTheme();

  // 앱(ios/android)에서는 그냥 꽉 채움
  if (Platform.OS !== "web") {
    return <View style={{ flex: 1, backgroundColor: theme.colors.background }}>{children}</View>;
  }

  // 웹에서는 "폰 폭"으로 가운데 정렬 + 높이 꽉
  return (
    <View style={{ flex: 1, backgroundColor: "#111" }}>
      <View
        style={{
          flex: 1,
          alignSelf: "center",
          width: "100%",
          maxWidth: 430,            // 아이폰 느낌 폭 (원하면 390~430 사이로)
          backgroundColor: theme.colors.background,
        }}
      >
        {children}
      </View>
    </View>
  );
}
