import React, { useEffect } from "react";
import { View, StyleSheet } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
} from "react-native-reanimated";

interface GamePieceProps {
  color: "red" | "yellow" | null;
  isWinning?: boolean;
  isLastMove?: boolean;
  size: number;
}

export function GamePiece({ color, isWinning, isLastMove, size }: GamePieceProps) {
  const scale = useSharedValue(color ? 0 : 1);
  const glow = useSharedValue(0);
  const bounce = useSharedValue(0);

  useEffect(() => {
    if (color) {
      // Piece drop animation
      scale.value = withSequence(
        withSpring(1.2, { damping: 8, stiffness: 100 }),
        withSpring(1, { damping: 12, stiffness: 150 })
      );
      
      // Small bounce effect
      bounce.value = withSequence(
        withTiming(-2, { duration: 100 }),
        withSpring(0, { damping: 8, stiffness: 100 })
      );
    }
  }, [color]);

  useEffect(() => {
    if (isWinning) {
      // Winning piece glow animation
      glow.value = withSequence(
        withTiming(1, { duration: 300 }),
        withTiming(0.7, { duration: 300 }),
        withTiming(1, { duration: 300 }),
        withTiming(0.7, { duration: 300 }),
        withTiming(1, { duration: 300 })
      );
    }
  }, [isWinning]);

  const pieceStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { translateY: bounce.value }
    ],
    shadowOpacity: isWinning ? glow.value * 0.8 : 0.3,
  }));

  if (!color) return <View style={[styles.emptyCell, { width: size, height: size }]} />;

  return (
    <View style={[styles.cell, { width: size, height: size }]}>
      <Animated.View
        style={[
          styles.piece,
          {
            backgroundColor: color === "red" ? "#ef4444" : "#fbbf24",
            shadowColor: color === "red" ? "#ef4444" : "#fbbf24",
          },
          isLastMove && styles.lastMovePiece,
          pieceStyle,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  cell: {
    backgroundColor: "#ffffff",
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyCell: {
    backgroundColor: "#ffffff",
    borderRadius: 8,
  },
  piece: {
    width: "80%",
    height: "80%",
    borderRadius: 100,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 4,
  },
  lastMovePiece: {
    borderWidth: 3,
    borderColor: "#ffffff",
  },
});