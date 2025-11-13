import api from "@/assets/apiKey";
import { Poem, addPoem, deleteOldPoems, getPoems } from "@/database";
import { useNetwork } from "@/hooks/useNetwork";
import { Ionicons } from "@expo/vector-icons"; // ← new (or any icon library you use)
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Share, // ← new
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
const API_KEYS = [api];

export default function PoemApp() {
  const [poems, setPoems] = useState<Poem[]>([]);
  const [loading, setLoading] = useState(false);
  const networkState = useNetwork();

  useEffect(() => {
    loadPoemsFromDB();
  }, []);

  const loadPoemsFromDB = async () => {
    const dbPoems = await getPoems();
    setPoems(dbPoems);
  };

  /* -------------------------------------------------- */
  /*  SHARE & COPY helpers                              */
  /* -------------------------------------------------- */
  const sharePoem = async (poem: Poem) => {
    const message = `"${poem.title}"\nby ${poem.author}\n\n${poem.content}`;
    try {
      await Share.share({ message });
    } catch (e) {
      Alert.alert("Share failed", "Unable to open share sheet.");
    }
  };

  /* -------------------------------------------------- */
  /*  Gemini fetch (unchanged)                         */
  /* -------------------------------------------------- */
  const fetchNewPoems = async () => {
    if (!networkState?.isConnected) {
      Alert.alert("Offline", "Connect to the internet to generate new poems.");
      return;
    }

    setLoading(true);
    setPoems([]);
    await deleteOldPoems();

    //     const prompt = `
    //   Write 5 short Bangla poems that reflect a monochromatic, introverted boy who rarely not shows feelings to others.
    //   Each poem should focus on nature, night, mountains, moon, rivers, and evoke a soft, deep, introspective mood.
    //   Each poem must include:
    //     - title
    //     - author: "আব্দুল মান্নান এর AI"
    //     - content (4-8 lines)
    //   Return only valid JSON like:
    //   [
    //     {"title": "string", "author": "আব্দুল মান্নান এর AI", "content": "string"}
    //   ]
    // `;
    const prompt = `
  Write 5 short Bangla poems in a savage, Gen Z style about a monochromatic, introverted boy who was broken by a girl.
  Each poem should mix dark humor, sarcasm, and heartbreak vibes—funny but still sharp and cold.
  Each poem should be 4-8 lines.
  Each poem must include:
    - title:""
    - author: "আব্দুল মান্নান এর AI"
    - content:""
  Return only valid JSON like:
  [
    {"title": "string", "author": "আব্দুল মান্নান এর AI", "content": "string"}
  ]
`;

    const MODEL = "gemini-2.0-flash";
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1/models/${MODEL}:generateContent?key=${API_KEYS[0]}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt.trim() }] }],
          }),
        }
      );

      const raw = await response.text();
      // console.log("Gemini raw response:", raw);

      const data = JSON.parse(raw);

      if (data.error) {
        const { code, message } = data.error;
        console.error(`Gemini API Error ${code}: ${message}`);

        if (code === 429) {
          Alert.alert(
            "Limit Reached",
            "Gemini API quota exhausted. Try again later."
          );
        } else if (code === 403) {
          Alert.alert("Access Denied", "Your Gemini API key might be invalid.");
        } else {
          Alert.alert("Error", message || "Unknown Gemini error occurred.");
        }
        return;
      }

      const text =
        data?.candidates?.[0]?.content?.parts?.[0]?.text ??
        data?.candidates?.[0]?.output_text ??
        null;

      if (!text) throw new Error("No text found in Gemini response");
      console.log("Gemini returned text:", text);

      const cleaned = text.trim().replace(/```json|```/g, "");
      const poemsJson = JSON.parse(cleaned);

      for (const p of poemsJson) await addPoem(p);

      await loadPoemsFromDB();
    } catch (err) {
      console.error("Gemini Fetch Error:", err);
      Alert.alert("Error", "Something went wrong while fetching poems.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 12,
        }}
      >
        <Text style={styles.title}>poieatry</Text>

        <TouchableOpacity
          disabled={loading}
          onPress={fetchNewPoems}
          style={[styles.generateButton, loading && styles.disabled]}
        >
          {loading ? (
            <ActivityIndicator />
          ) : (
            <Text style={styles.generateText}>Get New</Text>
          )}
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#999" style={{ flex: 1 }} />
      ) : (
        <FlatList
          data={poems}
          keyExtractor={(item) =>
            item.id?.toString() || Math.random().toString()
          }
          contentContainerStyle={{ paddingBottom: 40 }}
          renderItem={({ item }) => (
            <View style={styles.poemCard}>
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.poemTitle}>{item.title}</Text>
                  <Text style={styles.poemAuthor}>by {item.author}</Text>
                </View>

                {/* ---- Icons ---- */}
                <View style={styles.iconRow}>
                  {/* <TouchableOpacity
                    onPress={() => copyPoem(item)}
                    style={styles.iconBtn}
                  >
                    <Ionicons name="copy-outline" size={22} color="#aaa" />
                  </TouchableOpacity> */}

                  <TouchableOpacity
                    onPress={() => sharePoem(item)}
                    style={styles.iconBtn}
                  >
                    <Ionicons
                      name="share-social-outline"
                      size={22}
                      color="#aaa"
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <Text style={styles.poemContent}>{item.content}</Text>
            </View>
          )}
        />
      )}
    </View>
  );
}

/* -------------------------------------------------- */
/*  Styles – only new/changed parts are commented    */
/* -------------------------------------------------- */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
    paddingHorizontal: 16,
    paddingTop: 60,
  },
  title: {
    fontSize: 30,
    fontWeight: "700",
    color: "#eee",
    textAlign: "center",
    marginBottom: 8,
  },
  generateButton: {
    backgroundColor: "#333",
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  disabled: { opacity: 0.6 },
  generateText: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "600",
    fontSize: 16,
  },

  /* ---- Poem Card ---- */
  poemCard: {
    backgroundColor: "#111",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  poemTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 2,
  },
  poemAuthor: {
    color: "#888",
    fontSize: 14,
  },
  poemContent: {
    color: "#ccc",
    fontSize: 15,
    lineHeight: 22,
  },

  /* ---- Icons ---- */
  iconRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginLeft: 12,
  },
  iconBtn: {
    padding: 4,
  },
});
