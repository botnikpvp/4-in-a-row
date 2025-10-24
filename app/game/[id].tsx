import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
  runOnJS,
} from "react-native-reanimated";
import { GamePiece } from "@/components/GamePiece";
import { PlayerCard } from "@/components/PlayerCard";
import { VictoryAnimation } from "@/components/VictoryAnimation";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { ColumnIndicator } from "@/components/ColumnIndicator";

const { width: screenWidth } = Dimensions.get("window");
const BOARD_PADDING = 24;
const BOARD_WIDTH = screenWidth - BOARD_PADDING * 2;
const CELL_SIZE = BOARD_WIDTH / 7;

interface GamePiece {
  color: "red" | "yellow" | null;
  isWinning?: boolean;
  isLastMove?: boolean;
}

export default function GameScreen() {
  const { id, playerId: playerIdParam } = useLocalSearchParams<{ id: string; playerId?: string }>();
  const gameId = id as Id<"games">;
  
  const [playerId, setPlayerId] = useState<Id<"players"> | null>(null);
  const [droppingColumn, setDroppingColumn] = useState<number | null>(null);
  const [botThinking, setBotThinking] = useState(false);

  const game = useQuery(api.games.getGame, { gameId });
  const makeMove = useMutation(api.games.makeMove);
  const makeBotMove = useMutation(api.games.makeBotMove);
  const leaveGame = useMutation(api.games.leaveGame);

  // Animation values
  const celebrationScale = useSharedValue(1);
  const boardShake = useSharedValue(0);

  useEffect(() => {
    // Get player ID from params or global storage
    if (playerIdParam) {
      setPlayerId(playerIdParam as Id<"players">);
    } else {
      const storedPlayerId = (global as any).playerId as Id<"players"> | undefined;
      if (storedPlayerId) {
        setPlayerId(storedPlayerId);
      }
    }
  }, [playerIdParam]);

  useEffect(() => {
    if (game?.status === "finished" && game.winner && game.winner !== "draw") {
      // Trigger celebration animation
      celebrationScale.value = withSequence(
        withSpring(1.1),
        withSpring(1.05),
        withSpring(1)
      );
      
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    }
  }, [game?.status, game?.winner]);

  // Handle bot moves
  useEffect(() => {
    const gameMode = game?.gameMode || "multiplayer";
    if (gameMode === "bot" && 
        game?.status === "playing" && 
        game.currentPlayer === "yellow" && 
        !botThinking) {
      setBotThinking(true);
      
      // Add a delay to make bot moves feel more natural
      const timer = setTimeout(async () => {
        try {
          await makeBotMove({ gameId });
        } catch (error) {
          console.error("Bot move failed:", error);
        } finally {
          setBotThinking(false);
        }
      }, 1000 + Math.random() * 1000); // 1-2 second delay
      
      return () => clearTimeout(timer);
    }
  }, [game?.currentPlayer, game?.gameMode, game?.status, botThinking]);

  const handleColumnPress = async (column: number) => {
    if (!game || !playerId || game.status !== "playing" || droppingColumn !== null || botThinking) {
      return;
    }

    const gameMode = game.gameMode || "multiplayer";

    // For bot games, player is always red
    if (gameMode === "bot") {
      if (game.currentPlayer !== "red") {
        Alert.alert("Not Your Turn", "Wait for the bot to make a move");
        if (Platform.OS !== "web") {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        }
        return;
      }
    } else {
      // Multiplayer logic
      const playerColor = game.redPlayer === playerId ? "red" : "yellow";
      if (game.currentPlayer !== playerColor) {
        Alert.alert("Not Your Turn", "Wait for your opponent to make a move");
        if (Platform.OS !== "web") {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        }
        return;
      }
    }

    // Check if column is full
    if (game.board[0][column] !== null) {
      Alert.alert("Invalid Move", "This column is full");
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
      return;
    }

    setDroppingColumn(column);
    
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    try {
      const result = await makeMove({ gameId, playerId, column });
      
      // Success haptic
      if (Platform.OS !== "web") {
        if (result.winner && result.winner !== "draw") {
          // Victory haptic
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else if (result.winner === "draw") {
          // Draw haptic
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        } else {
          // Regular move haptic
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
      }
    } catch (error) {
      Alert.alert("Error", "Failed to make move");
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } finally {
      setDroppingColumn(null);
    }
  };

  const handleLeaveGame = async () => {
    if (!playerId) return;

    Alert.alert(
      "Leave Game",
      "Are you sure you want to leave? This will end the game.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Leave",
          style: "destructive",
          onPress: async () => {
            try {
              await leaveGame({ playerId });
              router.back();
            } catch (error) {
              Alert.alert("Error", "Failed to leave game");
            }
          },
        },
      ]
    );
  };

  const renderCell = (row: number, col: number) => {
    const cellValue = game?.board[row][col] || null;
    const isWinning = game?.winningCells?.some(
      (cell) => cell.row === row && cell.col === col
    );
    const isLastMove = 
      game?.lastMove?.row === row && game?.lastMove?.col === col;

    return (
      <GamePiece
        key={`${row}-${col}`}
        color={cellValue}
        isWinning={isWinning}
        isLastMove={isLastMove}
        size={CELL_SIZE}
      />
    );
  };

  const celebrationStyle = useAnimatedStyle(() => ({
    transform: [{ scale: celebrationScale.value }],
  }));

  const boardStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: boardShake.value }],
  }));

  if (!game) {
    return <LoadingSpinner message="Loading game..." />;
  }

  const gameMode = game.gameMode || "multiplayer";
  const isMultiplayer = gameMode === "multiplayer";
  const playerColor = isMultiplayer ? (game.redPlayer === playerId ? "red" : "yellow") : "red";
  const isPlayerTurn = game.currentPlayer === playerColor;
  const opponentName = isMultiplayer 
    ? (playerColor === "red" ? game.yellowPlayerName : game.redPlayerName)
    : "Bot";

  const getBotDifficultyEmoji = (difficulty?: string) => {
    switch (difficulty) {
      case "easy": return "😊";
      case "medium": return "🤔";
      case "hard": return "🧠";
      default: return "🤖";
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleLeaveGame}>
          <Text style={styles.backButtonText}>← Leave</Text>
        </TouchableOpacity>
        
        <View style={styles.gameInfo}>
          <Text style={styles.gameTitle}>4 in a Row</Text>
          {gameMode === "bot" && (
            <Text style={styles.gameModeText}>
              vs {getBotDifficultyEmoji(game.botDifficulty)} {game.botDifficulty?.toUpperCase()} Bot
            </Text>
          )}
          {game.status === "waiting" && (
            <Text style={styles.statusText}>Waiting for opponent...</Text>
          )}
          {game.status === "playing" && (
            <Text style={[styles.statusText, isPlayerTurn && styles.yourTurn]}>
              {botThinking ? "Bot is thinking..." : 
               isPlayerTurn ? "Your turn!" : `${opponentName}'s turn`}
            </Text>
          )}
          {game.status === "finished" && (
            <Animated.View style={celebrationStyle}>
              <Text style={[styles.statusText, styles.gameOver]}>
                {game.winner === "draw" 
                  ? "It's a draw!" 
                  : gameMode === "bot"
                    ? (game.winner === "red" ? "You won! 🎉" : "Bot won! 🤖")
                    : (game.winner === playerColor ? "You won! 🎉" : `${opponentName} won!`)
                }
              </Text>
            </Animated.View>
          )}
        </View>
      </View>

      <View style={styles.playersContainer}>
        <PlayerCard
          name={gameMode === "bot" ? (global as any).playerName || "You" : (game.redPlayerName || "Red Player")}
          color="red"
          isActive={game.currentPlayer === "red"}
          isYou={gameMode === "bot" || playerColor === "red"}
        />
        <PlayerCard
          name={gameMode === "bot" 
            ? `${getBotDifficultyEmoji(game.botDifficulty)} ${game.botDifficulty?.toUpperCase()} Bot`
            : (game.yellowPlayerName || "Yellow Player")
          }
          color="yellow"
          isActive={game.currentPlayer === "yellow"}
          isYou={gameMode === "multiplayer" && playerColor === "yellow"}
        />
      </View>

      <Animated.View style={[styles.boardContainer, boardStyle]}>
        <View style={styles.board}>
          {/* Column touch areas */}
          <View style={styles.columnTouchArea}>
            {Array.from({ length: 7 }, (_, col) => (
              <ColumnIndicator
                key={col}
                onPress={() => handleColumnPress(col)}
                disabled={game.status !== "playing" || !isPlayerTurn || droppingColumn !== null || botThinking}
                width={CELL_SIZE}
              />
            ))}
          </View>

          {/* Game board */}
          <View style={styles.gameBoard}>
            {Array.from({ length: 6 }, (_, row) => (
              <View key={row} style={styles.row}>
                {Array.from({ length: 7 }, (_, col) => renderCell(row, col))}
              </View>
            ))}
          </View>
        </View>
      </Animated.View>

      {game.status === "finished" && (
        <TouchableOpacity
          style={styles.newGameButton}
          onPress={() => router.replace("/")}
        >
          <Text style={styles.newGameButtonText}>New Game</Text>
        </TouchableOpacity>
      )}

      <VictoryAnimation
        winner={game.winner || "draw"}
        isVisible={game.status === "finished"}
        playerWon={gameMode === "bot" ? game.winner === "red" : game.winner === playerColor}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    fontSize: 18,
    color: "#64748b",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    paddingTop: 8,
  },
  backButton: {
    padding: 8,
  },
  backButtonText: {
    fontSize: 16,
    color: "#3b82f6",
    fontWeight: "600",
  },
  gameInfo: {
    flex: 1,
    alignItems: "center",
  },
  gameTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1e293b",
  },
  statusText: {
    fontSize: 16,
    color: "#64748b",
    marginTop: 4,
  },
  yourTurn: {
    color: "#10b981",
    fontWeight: "600",
  },
  gameOver: {
    color: "#ef4444",
    fontWeight: "bold",
    fontSize: 18,
  },
  playersContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  playerIndicator: {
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
  },
  activePlayer: {
    backgroundColor: "#f0f9ff",
    borderWidth: 2,
    borderColor: "#3b82f6",
  },
  playerColor: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 8,
  },
  playerName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
  },
  boardContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: BOARD_PADDING,
  },
  board: {
    backgroundColor: "#1e40af",
    borderRadius: 16,
    padding: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  columnTouchArea: {
    flexDirection: "row",
    height: 40,
    marginBottom: 8,
  },
  gameBoard: {
    gap: 4,
  },
  row: {
    flexDirection: "row",
    gap: 4,
  },
  newGameButton: {
    backgroundColor: "#10b981",
    marginHorizontal: 24,
    marginBottom: 24,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  newGameButtonText: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "600",
  },
  gameModeText: {
    fontSize: 14,
    color: "#8b5cf6",
    fontWeight: "600",
    marginTop: 2,
  },
});