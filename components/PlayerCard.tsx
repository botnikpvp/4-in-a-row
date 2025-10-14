import React, { useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
} from "react-native-reanimated";

interface PlayerCardProps {
  name: string;
  color: "red" | "yellow";
  isActive: boolean;
  isYou: boolean;
}

export function PlayerCard({ name, color, isActive, isYou }: PlayerCardProps) {
  const pulseScale = useSharedValue(1);
  const glowOpacity = useSharedValue(0);

  useEffect(() => {
    if (isActive) {
      pulseScale.value = withSequence(
        withSpring(1.05, { damping: 8, stiffness: 100 }),
        withSpring(1, { damping: 12, stiffness: 150 })
      );
      glowOpacity.value = withSpring(1);
    } else {
      glowOpacity.value = withSpring(0);
    }
  }, [isActive]);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  return (
    <Animated.View style={[styles.container, cardStyle]}>
      {isActive && (
        <Animated.View 
          style={[
            styles.glow, 
            { backgroundColor: color === "red" ? "#ef444420" : "#fbbf2420" },
            glowStyle
          ]} 
        />
      )}
      <View style={[styles.card, isActive && styles.activeCard]}>
        <View 
          style={[
            styles.colorIndicator, 
            { backgroundColor: color === "red" ? "#ef4444" : "#fbbf24" }
          ]} 
        />
        <View style={styles.textContainer}>
          <Text style={[styles.name, isActive && styles.activeName]}>
            {name}
          </Text>
          {isYou && <Text style={styles.youLabel}>You</Text>}
        </View>
        {isActive && (
          <View style={styles.turnIndicator}>
            <Text style={styles.turnText}>•</Text>
          </View>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "relative",
  },
  glow: {
    position: "absolute",
    top: -4,
    left: -4,
    right: -4,
    bottom: -4,
    borderRadius: 16,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
    minWidth: 120,
  },
  activeCard: {
    backgroundColor: "#f8fafc",
    borderWidth: 2,
    borderColor: "#3b82f6",
  },
  colorIndicator: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 8,
  },
  textContainer: {
    flex: 1,
  },
  name: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
  },
  activeName: {
    color: "#1e293b",
  },
  youLabel: {
    fontSize: 12,
    color: "#64748b",
    marginTop: 2,
  },
  turnIndicator: {
    marginLeft: 8,
  },
  turnText: {
    fontSize: 20,
    color: "#10b981",
    fontWeight: "bold",
  },
});