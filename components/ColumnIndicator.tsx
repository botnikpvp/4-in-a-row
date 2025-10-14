import React, { useState } from "react";
import { TouchableOpacity, StyleSheet } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";

interface ColumnIndicatorProps {
  onPress: () => void;
  disabled: boolean;
  width: number;
}

export function ColumnIndicator({ onPress, disabled, width }: ColumnIndicatorProps) {
  const [isPressed, setIsPressed] = useState(false);
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0.3);

  const handlePressIn = () => {
    if (disabled) return;
    setIsPressed(true);
    scale.value = withSpring(1.2);
    opacity.value = withSpring(0.8);
  };

  const handlePressOut = () => {
    setIsPressed(false);
    scale.value = withSpring(1);
    opacity.value = withSpring(0.3);
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <TouchableOpacity
      style={[styles.container, { width }]}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      activeOpacity={1}
    >
      <Animated.View style={[styles.indicator, animatedStyle]} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  indicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#ffffff",
  },
});