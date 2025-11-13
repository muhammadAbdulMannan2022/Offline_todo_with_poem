import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Keyboard,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Todo, addTodo, getTodos, init } from "../../database";

export default function NotesScreen() {
  const [notes, setNotes] = useState<Todo[]>([]);
  const [newNoteText, setNewNoteText] = useState("");
  const [isAdding, setIsAdding] = useState(false);

  const loadNotes = useCallback(async () => {
    try {
      const storedNotes = await getTodos();
      setNotes(
        storedNotes.sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1))
      );
    } catch (err) {
      console.error("Failed to load notes", err);
      Alert.alert("Error", "Could not load notes.");
    }
  }, []);

  useEffect(() => {
    init()
      .then(loadNotes)
      .catch((err) => {
        console.error("DB init failed", err);
        Alert.alert("Database Error", "Failed to initialize the database.");
      });
  }, [loadNotes]);

  const handleAddNote = async () => {
    if (newNoteText.trim().length === 0) {
      Alert.alert("Invalid Input", "Note cannot be empty.");
      return;
    }

    try {
      await addTodo(newNoteText.trim());
      setNewNoteText("");
      setIsAdding(false);
      Keyboard.dismiss();
      await loadNotes();
    } catch (err) {
      console.error("Failed to add note", err);
      Alert.alert("Error", "Could not save the note.");
    }
  };

  const handleCancel = () => {
    setNewNoteText("");
    setIsAdding(false);
  };

  const renderItem = ({ item }: { item: Todo }) => (
    <View style={styles.noteItem}>
      <Text style={styles.noteText}>{item.title}</Text>
      <Text style={styles.noteDate}>
        {new Date(item.createdAt).toLocaleString()}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.content}>
        <Text style={styles.header}>My Notes</Text>

        {isAdding ? (
          <View style={styles.newNoteContainer}>
            <TextInput
              style={styles.noteInput}
              placeholder="Write your note here..."
              placeholderTextColor="#888"
              value={newNoteText}
              onChangeText={setNewNoteText}
              multiline
              autoFocus
            />
            <View style={styles.buttonsRow}>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleAddNote}
              >
                <Text style={styles.buttonText}>Save</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={handleCancel}
              >
                <Text style={styles.buttonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.newButton}
            onPress={() => setIsAdding(true)}
          >
            <Text style={styles.newButtonText}>+ New Note</Text>
          </TouchableOpacity>
        )}

        <FlatList
          data={notes}
          renderItem={renderItem}
          keyExtractor={(item) => item.id.toString()}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>✎</Text>
              <Text style={styles.emptyListText}>No notes yet</Text>
              <Text style={styles.emptySubtext}>Tap "New Note" to add one</Text>
            </View>
          }
          showsVerticalScrollIndicator={false}
          style={{ marginTop: 16 }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  content: { flex: 1, paddingHorizontal: 24, paddingTop: 8, paddingBottom: 20 },
  header: {
    fontSize: 36,
    fontWeight: "300",
    color: "#fff",
    letterSpacing: 2,
    marginBottom: 20,
  },
  newButton: {
    backgroundColor: "#1F1F1F",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  newButtonText: { color: "#fff", fontSize: 18, fontWeight: "500" },
  newNoteContainer: {
    backgroundColor: "#111",
    borderRadius: 12,
    padding: 16,
  },
  noteInput: {
    minHeight: 100,
    color: "#fff",
    fontSize: 16,
    borderColor: "#222",
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    textAlignVertical: "top",
  },
  buttonsRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 12,
    marginTop: 12,
  },
  saveButton: {
    backgroundColor: "#222222",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  cancelButton: {
    backgroundColor: "#111",
    borderWidth: 1,
    borderColor: "#F44336",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  buttonText: { color: "#fff", fontWeight: "500", fontSize: 14 },
  noteItem: {
    padding: 16,
    backgroundColor: "#111",
    borderRadius: 12,
    marginBottom: 12,
  },
  noteText: { color: "#fff", fontSize: 16, marginBottom: 6 },
  noteDate: { color: "#888", fontSize: 12 },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 100,
  },
  emptyIcon: { fontSize: 48, color: "#333", marginBottom: 20 },
  emptyListText: {
    fontSize: 20,
    color: "#666",
    marginBottom: 8,
    fontWeight: "300",
  },
  emptySubtext: { fontSize: 14, color: "#444", fontWeight: "300" },
});
