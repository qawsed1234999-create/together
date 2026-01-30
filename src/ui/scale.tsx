import * as React from "react";
import { Platform } from "react-native";

type ScaleValue = 1 | 1.15 | 1.3;

const ScaleContext = React.createContext<{
  scale: ScaleValue;
  setScale: (v: ScaleValue) => void;
  s: (n: number) => number;
}>({
  scale: 1,
  setScale: () => {},
  s: (n) => n,
});

export function ScaleProvider({ children }: { children: React.ReactNode }) {
  const [scale, setScale] = React.useState<ScaleValue>(1);

  const s = React.useCallback(
    (n: number) => {
      // web은 소수 픽셀도 괜찮지만, 모바일은 라운딩이 더 깔끔
      const v = n * scale;
      return Platform.OS === "web" ? v : Math.round(v);
    },
    [scale]
  );

  const value = React.useMemo(() => ({ scale, setScale, s }), [scale, s]);

  return <ScaleContext.Provider value={value}>{children}</ScaleContext.Provider>;
}

export function useScale() {
  return React.useContext(ScaleContext);
}
