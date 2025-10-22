import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Poem, addPoem, deleteOldPoems, getPoems } from "../../database";
import { useNetwork } from "../../hooks/useNetwork";

const { width } = Dimensions.get("window");

export default function PoemsScreen() {
  const [poems, setPoems] = useState<Poem[]>([]);
  const [loading, setLoading] = useState(false);
  const networkState = useNetwork();

  const loadPoemsFromDB = useCallback(async () => {
    setLoading(true);
    try {
      const storedPoems = await getPoems();
      setPoems(storedPoems);
    } catch (error) {
      console.error("Failed to load poems from DB", error);
      Alert.alert("Error", "Could not load poems from the database.");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchNewPoems = async () => {
    if (!networkState?.isConnected) {
      Alert.alert(
        "Offline",
        "You are offline. Please connect to the internet to fetch new poems."
      );
      return;
    }
    setLoading(true);
    try {
      // Clear all poems first
      setPoems([]);
      await deleteOldPoems();
      const response = await fetch("https://poetrydb.org/random/5");
      const apiPoems: any[] = await response.json();

      for (const p of apiPoems) {
        const contentFromLines = Array.isArray(p.lines)
          ? p.lines.join("\n")
          : undefined;
        const content = p.content || contentFromLines || "";
        if (!content) continue;
        const poemObj: Poem = {
          title: p.title || p.line || "Untitled",
          author: p.author || "Unknown",
          content,
        };
        await addPoem(poemObj);
      }

      await loadPoemsFromDB();
    } catch (error) {
      console.error("Failed to fetch new poems", error);
      Alert.alert(
        "Error",
        "Could not fetch new poems. Please check your connection."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async (poem: Poem) => {
    try {
      await Share.share({
        message: `${poem.title}\n\n${poem.content}\n\n— ${poem.author}`,
        title: poem.title,
      });
    } catch (shareError) {
      console.error("Share failed", shareError);
      Alert.alert("Error", "Could not share the poem.");
    }
  };

  useEffect(() => {
    loadPoemsFromDB();
  }, [loadPoemsFromDB]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topSection}>
        <Text style={styles.mainTitle}>Poetry</Text>
        <TouchableOpacity
          onPress={fetchNewPoems}
          disabled={loading || !networkState?.isConnected}
          style={[
            styles.refreshButton,
            (loading || !networkState?.isConnected) &&
              styles.refreshButtonDisabled,
          ]}
          activeOpacity={0.7}
        >
          <Text style={styles.refreshButtonText}>
            {loading ? "●●●" : "+ New"}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {loading && poems.length === 0 && (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color="#D1D5DB" />
          </View>
        )}

        {poems.length === 0 && !loading && (
          <View style={styles.centerContainer}>
            <Text style={styles.emptyIcon}>✦</Text>
            <Text style={styles.emptyText}>Discover beautiful poetry</Text>
            <Text style={styles.emptySubtext}>Tap "+ New" to begin</Text>
          </View>
        )}

        {poems.map((poem, index) => (
          <View key={poem.id || index} style={styles.poemCard}>
            <View style={styles.cardTop}>
              <View style={styles.decorLine} />
              <Text style={styles.poemTitle}>{poem.title}</Text>
              <Text style={styles.poemAuthor}>{poem.author}</Text>
            </View>

            <Text style={styles.poemContent}>{poem.content}</Text>

            <TouchableOpacity
              onPress={() => handleShare(poem)}
              style={styles.shareButton}
              activeOpacity={0.6}
            >
              <Text style={styles.shareIcon}>⤴</Text>
              <Text style={styles.shareText}>Share</Text>
            </TouchableOpacity>
          </View>
        ))}

        {poems.length > 0 && <View style={styles.endSpacer} />}
      </ScrollView>

      {!networkState?.isConnected && (
        <View style={styles.offlineBar}>
          <Text style={styles.offlineText}>● Offline</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },
  topSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 20,
  },
  mainTitle: {
    fontSize: 36,
    fontWeight: "300",
    color: "#FFFFFF",
    letterSpacing: 2,
  },
  refreshButton: {
    backgroundColor: "#1F1F1F",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  refreshButtonDisabled: {
    opacity: 0.3,
  },
  refreshButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "500",
    letterSpacing: 0.5,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
  },
  centerContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 100,
  },
  emptyIcon: {
    fontSize: 48,
    color: "#333333",
    marginBottom: 20,
  },
  emptyText: {
    fontSize: 20,
    color: "#666666",
    marginBottom: 8,
    fontWeight: "300",
  },
  emptySubtext: {
    fontSize: 14,
    color: "#444444",
    fontWeight: "300",
  },
  poemCard: {
    backgroundColor: "#0A0A0A",
    borderRadius: 0,
    borderLeftWidth: 1,
    borderLeftColor: "#222222",
    paddingVertical: 32,
    paddingHorizontal: 20,
    marginBottom: 40,
  },
  cardTop: {
    marginBottom: 24,
  },
  decorLine: {
    width: 40,
    height: 1,
    backgroundColor: "#333333",
    marginBottom: 20,
  },
  poemTitle: {
    fontSize: 24,
    fontWeight: "400",
    color: "#FFFFFF",
    marginBottom: 8,
    lineHeight: 32,
    letterSpacing: 0.5,
  },
  poemAuthor: {
    fontSize: 13,
    color: "#666666",
    fontStyle: "italic",
    letterSpacing: 1,
  },
  poemContent: {
    fontSize: 16,
    color: "#AAAAAA",
    lineHeight: 28,
    fontWeight: "300",
    marginBottom: 24,
  },
  shareButton: {
    alignSelf: "flex-start",
    backgroundColor: "#1F1F1F",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#2A2A2A",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  shareIcon: {
    fontSize: 16,
    color: "#FFFFFF",
  },
  shareText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "500",
    letterSpacing: 0.3,
  },
  endSpacer: {
    height: 40,
  },
  offlineBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#1A1A1A",
    paddingVertical: 12,
    alignItems: "center",
  },
  offlineText: {
    color: "#666666",
    fontSize: 12,
    letterSpacing: 1,
  },
});
