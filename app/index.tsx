import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";

export default function HomeScreen() {
  const [playerName, setPlayerName] = useState("");
  const [playerId, setPlayerId] = useState<Id<"players"> | null>(null);
  const [isCreatingPlayer, setIsCreatingPlayer] = useState(false);
  const [selectedDifficulty, setSelectedDifficulty] = useState<"easy" | "medium" | "hard">("hard");

  const createPlayer = useMutation(api.players.createPlayer);
  const createGame = useMutation(api.games.createGame);
  const joinGame = useMutation(api.games.joinGame);
  const availableGames = useQuery(api.games.getAvailableGames);

  const handleCreatePlayer = async () => {
    if (!playerName.trim()) {
      Alert.alert("Error", "Please enter your name");
      return;
    }

    setIsCreatingPlayer(true);
    try {
      const newPlayerId = await createPlayer({ name: playerName.trim() });
      setPlayerId(newPlayerId);
      // Store globally for access in other screens
      (global as any).playerId = newPlayerId;
      (global as any).playerName = playerName.trim();
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to create player");
    } finally {
      setIsCreatingPlayer(false);
    }
  };

  const handleCreateBotGame = async (difficulty: "easy" | "medium" | "hard") => {
    if (!playerId) return;

    try {
      const gameId = await createGame({ gameMode: "bot", botDifficulty: difficulty });
      await joinGame({ gameId, playerId });
      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      router.push(`/game/${gameId}?playerId=${playerId}`);
    } catch (error) {
      Alert.alert("Error", "Failed to create bot game");
    }
  };

  const handleCreateGame = async () => {
    if (!playerId) return;

    try {
      const gameId = await createGame({ gameMode: "multiplayer" });
      await joinGame({ gameId, playerId });
      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      router.push(`/game/${gameId}?playerId=${playerId}`);
    } catch (error) {
      Alert.alert("Error", "Failed to create game");
    }
  };

  const handleJoinGame = async (gameId: Id<"games">) => {
    if (!playerId) return;

    try {
      await joinGame({ gameId, playerId });
      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      router.push(`/game/${gameId}?playerId=${playerId}`);
    } catch (error) {
      Alert.alert("Error", "Failed to join game");
    }
  };

  if (!playerId) {
    return (
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={styles.gradientContainer}
      >
        <SafeAreaView style={styles.container}>
          <View style={styles.welcomeContainer}>
            <Text style={styles.title}>🔴 4 in a Row 🟡</Text>
            <Text style={styles.subtitle}>Connect four pieces to win!</Text>
            
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Enter your name:</Text>
              <TextInput
                style={styles.input}
                value={playerName}
                onChangeText={setPlayerName}
                placeholder="Your name"
                placeholderTextColor="#999"
                maxLength={20}
              />
              <TouchableOpacity
                style={[styles.button, styles.primaryButton]}
                onPress={handleCreatePlayer}
                disabled={isCreatingPlayer}
              >
                <Text style={styles.buttonText}>
                  {isCreatingPlayer ? "Creating..." : "Start Playing"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient
      colors={['#f8fafc', '#e2e8f0']}
      style={styles.gradientContainer}
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.gameContainer}>
          <Text style={[styles.title, styles.gameTitleDark]}>🔴 4 in a Row 🟡</Text>
          <Text style={styles.welcomeText}>Welcome, {playerName}!</Text>

          <View style={styles.actionsContainer}>
            {/* Bot Game Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>🤖 Play Against Bot</Text>
              <Text style={styles.sectionSubtitle}>Challenge our AI opponent</Text>
              
              <View style={styles.difficultyContainer}>
                <Text style={styles.difficultyLabel}>Difficulty:</Text>
                <View style={styles.difficultyButtons}>
                  {(["easy", "medium", "hard"] as const).map((difficulty) => (
                    <TouchableOpacity
                      key={difficulty}
                      style={[
                        styles.difficultyButton,
                        selectedDifficulty === difficulty && styles.selectedDifficulty
                      ]}
                      onPress={() => setSelectedDifficulty(difficulty)}
                    >
                      <Text style={[
                        styles.difficultyButtonText,
                        selectedDifficulty === difficulty && styles.selectedDifficultyText
                      ]}>
                        {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              
              <TouchableOpacity
                style={[styles.button, styles.botButton]}
                onPress={() => handleCreateBotGame(selectedDifficulty)}
              >
                <Text style={styles.buttonText}>
                  Play vs {selectedDifficulty.charAt(0).toUpperCase() + selectedDifficulty.slice(1)} Bot
                </Text>
              </TouchableOpacity>
            </View>

            {/* Multiplayer Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>👥 Multiplayer</Text>
              <Text style={styles.sectionSubtitle}>Play against other players</Text>
              
              <TouchableOpacity
                style={[styles.button, styles.createButton]}
                onPress={handleCreateGame}
              >
                <Text style={styles.buttonText}>Create New Game</Text>
              </TouchableOpacity>

              <View style={styles.multiplayerGamesSection}>
                <Text style={styles.availableGamesTitle}>Available Games</Text>
                {availableGames === undefined ? (
                  <Text style={styles.loadingText}>Loading games...</Text>
                ) : availableGames.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Text style={styles.emptyText}>🎮</Text>
                    <Text style={styles.emptySubtext}>No games available</Text>
                    <Text style={styles.emptyHint}>Create a new game to start playing!</Text>
                  </View>
                ) : (
                  availableGames.map((game) => (
                    <TouchableOpacity
                      key={game._id}
                      style={styles.gameItem}
                      onPress={() => handleJoinGame(game._id)}
                    >
                      <View style={styles.gameInfo}>
                        <Text style={styles.gameTitle}>
                          {game.redPlayerName ? `${game.redPlayerName}'s Game` : "New Game"}
                        </Text>
                        <Text style={styles.gameStatus}>
                          {game.playersCount}/2 players • Waiting
                        </Text>
                      </View>
                      <View style={styles.joinButton}>
                        <Text style={styles.joinButtonText}>Join</Text>
                      </View>
                    </TouchableOpacity>
                  ))
                )}
              </View>
            </View>
          </View>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradientContainer: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  welcomeContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
  },
  gameContainer: {
    flex: 1,
    padding: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 8,
    color: "#ffffff",
    textShadowColor: "rgba(0, 0, 0, 0.3)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  gameTitleDark: {
    color: "#1e293b",
    textShadowColor: "transparent",
  },
  subtitle: {
    fontSize: 18,
    textAlign: "center",
    color: "rgba(255, 255, 255, 0.9)",
    marginBottom: 48,
  },
  welcomeText: {
    fontSize: 20,
    textAlign: "center",
    color: "#475569",
    marginBottom: 32,
  },
  inputContainer: {
    width: "100%",
    maxWidth: 300,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    color: "#ffffff",
    marginBottom: 8,
    textShadowColor: "rgba(0, 0, 0, 0.3)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  input: {
    backgroundColor: "#ffffff",
    borderWidth: 2,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    marginBottom: 24,
    color: "#1e293b",
  },
  actionsContainer: {
    flex: 1,
  },
  button: {
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButton: {
    backgroundColor: "#3b82f6",
  },
  createButton: {
    backgroundColor: "#10b981",
    marginBottom: 32,
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1e293b",
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: "#64748b",
    marginBottom: 16,
  },
  difficultyContainer: {
    marginBottom: 16,
  },
  difficultyLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 8,
  },
  difficultyButtons: {
    flexDirection: "row",
    gap: 8,
  },
  difficultyButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: "#ffffff",
    borderWidth: 2,
    borderColor: "#e2e8f0",
    alignItems: "center",
  },
  selectedDifficulty: {
    backgroundColor: "#3b82f6",
    borderColor: "#3b82f6",
  },
  difficultyButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#64748b",
  },
  selectedDifficultyText: {
    color: "#ffffff",
  },
  botButton: {
    backgroundColor: "#8b5cf6",
  },
  availableGamesTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 12,
  },
  multiplayerGamesSection: {
    marginTop: 16,
  },
  loadingText: {
    textAlign: "center",
    color: "#64748b",
    fontSize: 16,
    marginTop: 32,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
  },
  emptyText: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptySubtext: {
    fontSize: 18,
    fontWeight: "600",
    color: "#475569",
    marginBottom: 8,
  },
  emptyHint: {
    fontSize: 14,
    color: "#64748b",
    textAlign: "center",
  },
  gameItem: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  gameInfo: {
    flex: 1,
  },
  gameTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1e293b",
    marginBottom: 4,
  },
  gameStatus: {
    fontSize: 14,
    color: "#64748b",
  },
  joinButton: {
    backgroundColor: "#f59e0b",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  joinButtonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
  },
});