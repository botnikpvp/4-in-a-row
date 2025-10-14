import React, { useEffect } from "react";
import { View, Text, StyleSheet, Dimensions } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
  withRepeat,
  withDelay,
} from "react-native-reanimated";

const { width: screenWidth } = Dimensions.get("window");

interface VictoryAnimationProps {
  winner: "red" | "yellow" | "draw";
  isVisible: boolean;
  playerWon: boolean;
}

export function VictoryAnimation({ winner, isVisible, playerWon }: VictoryAnimationProps) {
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);
  const confettiScale = useSharedValue(0);
  const confettiRotation = useSharedValue(0);

  useEffect(() => {
    if (isVisible) {
      // Main animation
      opacity.value = withTiming(1, { duration: 300 });
      scale.value = withSequence(
        withSpring(1.2, { damping: 8, stiffness: 100 }),
        withSpring(1, { damping: 12, stiffness: 150 })
      );

      // Confetti animation
      confettiScale.value = withDelay(
        200,
        withSequence(
          withSpring(1, { damping: 8, stiffness: 100 }),
          withRepeat(
            withSequence(
              withSpring(1.1, { damping: 8, stiffness: 100 }),
              withSpring(1, { damping: 8, stiffness: 100 })
            ),
            3,
            false
          )
        )
      );

      confettiRotation.value = withDelay(
        200,
        withRepeat(
          withTiming(360, { duration: 2000 }),
          -1,
          false
        )
      );
    } else {
      opacity.value = withTiming(0, { duration: 200 });
      scale.value = withTiming(0, { duration: 200 });
      confettiScale.value = 0;
      confettiRotation.value = 0;
    }
  }, [isVisible]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  const confettiStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: confettiScale.value },
      { rotate: `${confettiRotation.value}deg` }
    ],
  }));

  if (!isVisible) return null;

  const getMessage = () => {
    if (winner === "draw") return "It's a Draw!";
    if (playerWon) return "You Won!";
    return "You Lost!";
  };

  const getEmoji = () => {
    if (winner === "draw") return "🤝";
    if (playerWon) return "🎉";
    return "😔";
  };

  const getColor = () => {
    if (winner === "draw") return "#64748b";
    if (playerWon) return "#10b981";
    return "#ef4444";
  };

  return (
    <View style={styles.overlay}>
      <Animated.View style={[styles.container, containerStyle]}>
        {playerWon && (
          <Animated.View style={[styles.confetti, confettiStyle]}>
            <Text style={styles.confettiText}>✨🎊✨</Text>
          </Animated.View>
        )}
        
        <Text style={styles.emoji}>{getEmoji()}</Text>
        <Text style={[styles.message, { color: getColor() }]}>
          {getMessage()}
        </Text>
        
        {winner !== "draw" && (
          <Text style={styles.winnerText}>
            {winner === "red" ? "🔴" : "🟡"} {winner.toUpperCase()} WINS!
          </Text>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  container: {
    backgroundColor: "#ffffff",
    borderRadius: 24,
    padding: 32,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 16,
    maxWidth: screenWidth - 64,
  },
  confetti: {
    position: "absolute",
    top: -20,
    alignItems: "center",
  },
  confettiText: {
    fontSize: 32,
  },
  emoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  message: {
    fontSize: 28,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 8,
  },
  winnerText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#64748b",
    textAlign: "center",
  },
});