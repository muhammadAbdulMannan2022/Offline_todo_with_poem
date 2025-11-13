import * as Notifications from "expo-notifications";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Keyboard,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import DateTimePickerModal from "react-native-modal-datetime-picker";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Todo,
  addTodo,
  deleteTodo,
  getTodos,
  init,
  updateTodoStatus,
} from "../../database";

export default function TodosScreen() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [newTodoTitle, setNewTodoTitle] = useState("");
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [selectedTime, setSelectedTime] = useState<Date | null>(null);

  // Function to load todos from the database
  const loadTodos = useCallback(async () => {
    try {
      const storedTodos = await getTodos();
      console.log("Loaded todos:", storedTodos);
      setTodos(storedTodos);
    } catch (error) {
      console.error("Failed to load todos", error);
      Alert.alert("Error", "Could not load todos.");
    }
  }, []);

  // Initialize DB and load todos on component mount
  useEffect(() => {
    init()
      .then(() => {
        loadTodos();
      })
      .catch((err) => {
        console.error("DB initialization failed", err);
        Alert.alert("Database Error", "Failed to initialize the database.");
      });
  }, [loadTodos]);

  // Handle adding a new todo
  const handleAddTodo = async () => {
    if (newTodoTitle.trim().length === 0) {
      Alert.alert("Invalid Input", "Todo title cannot be empty.");
      return;
    }

    try {
      const reminderTime = selectedTime
        ? selectedTime.toISOString()
        : undefined;
      console.log("Adding todo:", { title: newTodoTitle, reminderTime });
      await addTodo(newTodoTitle, reminderTime);
      setNewTodoTitle("");
      setSelectedTime(null);
      Keyboard.dismiss();
      await loadTodos();
      if (reminderTime && selectedTime) {
        await scheduleNotification(newTodoTitle, selectedTime);
      }
    } catch (error) {
      console.error("Failed to add todo", error);
      Alert.alert("Error", "Could not save the todo.");
    }
  };

  // Handle showing/hiding the time picker
  const handleShowTimePicker = () => {
    setShowTimePicker(true);
  };

  const handleConfirmTime = (time: Date) => {
    setShowTimePicker(false);
    setSelectedTime(time);
    console.log("Selected time:", time.toLocaleString());
  };

  const handleCancelTime = () => {
    setShowTimePicker(false);
    setSelectedTime(null);
  };

  // Handle toggling a todo's completion status
  const handleToggleTodo = async (id: number, isCompleted: boolean) => {
    try {
      await updateTodoStatus(id, !isCompleted);
      await loadTodos();
    } catch (error) {
      console.error("Failed to update todo", error);
    }
  };

  // Handle deleting a todo
  const handleDeleteTodo = async (id: number) => {
    Alert.alert("Delete Todo", "Are you sure you want to delete this todo?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "OK",
        onPress: async () => {
          try {
            await deleteTodo(id);
            await loadTodos();
          } catch (error) {
            console.error("Failed to delete todo", error);
          }
        },
      },
    ]);
  };

  // Calculate the next occurrence of the selected time
  const getNextTriggerDate = (time: Date): Date => {
    const now = new Date();
    const today = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      time.getHours(),
      time.getMinutes(),
      time.getSeconds()
    );
    console.log("Current time:", now.toLocaleString());
    console.log("Selected time today:", today.toLocaleString());
    if (today <= now) {
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      console.log("Scheduling for tomorrow:", tomorrow.toLocaleString());
      return tomorrow;
    }
    console.log("Scheduling for today:", today.toLocaleString());
    return today;
  };

  // Schedule a local notification
  const scheduleNotification = async (todoTitle: string, time: Date) => {
    try {
      const { status } = await Notifications.getPermissionsAsync();
      console.log("Notification permission status:", status);
      if (status !== "granted") {
        throw new Error("Notification permissions not granted");
      }
      const triggerDate = getNextTriggerDate(time);
      console.log("Scheduling notification for:", triggerDate.toLocaleString());
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "Task Reminder!",
          body: `Time to work on: ${todoTitle}`,
        },
        trigger: { date: triggerDate },
      });
    } catch (e) {
      Alert.alert("Notification Failed", "Could not schedule a reminder.");
      console.error("Notification error:", e);
    }
  };

  // Render each todo item
  const renderItem = ({ item }: { item: Todo }) => (
    <View style={styles.todoItem}>
      <TouchableOpacity
        style={styles.todoTextContainer}
        onPress={() => handleToggleTodo(item.id, item.isCompleted)}
        activeOpacity={0.7}
      >
        <Text
          style={[styles.todoTitle, item.isCompleted && styles.completedText]}
        >
          {item.title}
        </Text>
        {item.reminderTime && (
          <Text style={styles.reminderText}>
            Reminder:{" "}
            {new Date(item.reminderTime).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </Text>
        )}
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => handleDeleteTodo(item.id)}
        activeOpacity={0.6}
      >
        <Text style={styles.deleteButtonText}>Delete</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.content}>
        <Text style={styles.header}>My Todos</Text>

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Add a new todo..."
            placeholderTextColor="#666666"
            value={newTodoTitle}
            onChangeText={setNewTodoTitle}
          />
          <TouchableOpacity
            style={styles.addButton}
            onPress={handleAddTodo}
            activeOpacity={0.7}
          >
            <Text style={styles.addButtonText}>Add</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.timeButton}
          onPress={handleShowTimePicker}
          activeOpacity={0.7}
        >
          <Text style={styles.timeButtonText}>
            {selectedTime
              ? `Reminder at ${selectedTime.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}`
              : "Set Reminder (Optional)"}
          </Text>
        </TouchableOpacity>

        <DateTimePickerModal
          isVisible={showTimePicker}
          mode="time"
          onConfirm={handleConfirmTime}
          onCancel={handleCancelTime}
          date={selectedTime || new Date()}
          display={Platform.OS === "ios" ? "spinner" : "default"}
          is24Hour={false}
        />

        <FlatList
          data={todos}
          renderItem={renderItem}
          keyExtractor={(item) => item.id.toString()}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>✦</Text>
              <Text style={styles.emptyListText}>No todos yet</Text>
              <Text style={styles.emptySubtext}>Add one above to begin</Text>
            </View>
          }
          showsVerticalScrollIndicator={false}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 20,
  },
  header: {
    fontSize: 36,
    fontWeight: "300",
    color: "#FFFFFF",
    letterSpacing: 2,
    marginBottom: 20,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    gap: 12,
  },
  input: {
    flex: 1,
    backgroundColor: "#0A0A0A",
    color: "#FFFFFF",
    borderColor: "#222222",
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 16,
    fontWeight: "300",
  },
  addButton: {
    backgroundColor: "#1F1F1F",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#2A2A2A",
  },
  addButtonText: {
    color: "#FFFFFF",
    fontWeight: "500",
    fontSize: 14,
    letterSpacing: 0.5,
  },
  timeButton: {
    backgroundColor: "#1F1F1F",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#2A2A2A",
    alignItems: "center",
    marginBottom: 24,
  },
  timeButtonText: {
    color: "#FFFFFF",
    fontWeight: "400",
    fontSize: 16,
    letterSpacing: 0.5,
  },
  todoItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingVertical: 32,
    paddingHorizontal: 20,
    backgroundColor: "#0A0A0A",
    borderRadius: 0,
    borderLeftWidth: 1,
    borderLeftColor: "#222222",
    marginBottom: 40,
  },
  todoTextContainer: {
    flex: 1,
    marginRight: 12,
  },
  todoTitle: {
    fontSize: 24,
    fontWeight: "400",
    color: "#FFFFFF",
    lineHeight: 32,
    letterSpacing: 0.5,
  },
  reminderText: {
    fontSize: 14,
    color: "#AAAAAA",
    fontWeight: "300",
    marginTop: 4,
  },
  completedText: {
    textDecorationLine: "line-through",
    color: "#AAAAAA",
    fontWeight: "300",
  },
  deleteButton: {
    backgroundColor: "#1F1F1F",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#2A2A2A",
    flexDirection: "row",
    alignItems: "center",
  },
  deleteButtonText: {
    color: "#FFFFFF",
    fontWeight: "500",
    fontSize: 14,
    letterSpacing: 0.3,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 100,
  },
  emptyIcon: {
    fontSize: 48,
    color: "#333333",
    marginBottom: 20,
  },
  emptyListText: {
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
});
