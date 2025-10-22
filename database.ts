import * as SQLite from "expo-sqlite";
import { Platform } from "react-native";

// Type definitions
type CompatDB = {
  runAsync?: (...args: any[]) => Promise<any>;
  getAllAsync?: (...args: any[]) => Promise<any[]>;
  execAsync?: (sql: string) => Promise<void>;
};

let dbInstance: CompatDB | null = null;

async function getDb(): Promise<CompatDB> {
  if (dbInstance) return dbInstance;

  if (Platform.OS === "web") {
    // Minimal no-op fallback for web during development; returns empty results
    dbInstance = {
      runAsync: async () => ({ insertId: 0, rowsAffected: 0 }),
      getAllAsync: async () => [],
      execAsync: async () => {},
    };
    return dbInstance;
  }

  // Use the modern async API from expo-sqlite
  // openDatabaseAsync returns a SQLiteDatabase instance with runAsync/getAllAsync/execAsync
  // @ts-ignore - runtime import
  dbInstance = await (SQLite as any).openDatabaseAsync("todoApp.db");
  // dbInstance is set above for both branches, assert non-null
  return dbInstance as CompatDB;
}

// --- Database Initialization ---
export const init = async (): Promise<void> => {
  const db = await getDb();
  // Create tables if not exist
  await db.execAsync?.(`CREATE TABLE IF NOT EXISTS todos (
    id INTEGER PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    isCompleted INTEGER NOT NULL,
    createdAt TEXT NOT NULL,
    reminderTime TEXT
  );`);

  // Migration: Add reminderTime column if it doesn't exist
  await db
    .execAsync?.(
      `
    ALTER TABLE todos
    ADD COLUMN reminderTime TEXT;
  `
    )
    .catch((error) => {
      // Ignore if column already exists (SQLite throws an error for duplicate column)
      if (!error.message.includes("duplicate column name")) {
        throw error;
      }
    });

  await db.execAsync?.(`CREATE TABLE IF NOT EXISTS poems (
    id INTEGER PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    content TEXT NOT NULL,
    savedAt TEXT NOT NULL
  );`);
};

// --- Todo Functions ---

export interface Todo {
  id: number;
  title: string;
  isCompleted: boolean;
  createdAt: string;
  reminderTime?: string; // Optional, stores ISO string of reminder time
}

// Add a new todo
export const addTodo = async (
  title: string,
  reminderTime?: string
): Promise<any> => {
  const db = await getDb();
  return db.runAsync?.(
    "INSERT INTO todos (title, isCompleted, createdAt, reminderTime) VALUES (?, 0, ?, ?);",
    title,
    new Date().toISOString(),
    reminderTime
  );
};

// Fetch all todos
export const getTodos = async (): Promise<Todo[]> => {
  const db = await getDb();
  const rows = await db.getAllAsync?.(
    "SELECT * FROM todos ORDER BY createdAt DESC;"
  );
  // rows is an array of row objects
  return (rows || []).map((item: any) => ({
    id: item.id,
    title: item.title,
    isCompleted: item.isCompleted === 1,
    createdAt: item.createdAt,
    reminderTime: item.reminderTime || undefined,
  }));
};

// Update a todo's completion status
export const updateTodoStatus = async (
  id: number,
  isCompleted: boolean
): Promise<any> => {
  const db = await getDb();
  return db.runAsync?.(
    "UPDATE todos SET isCompleted = ? WHERE id = ?;",
    isCompleted ? 1 : 0,
    id
  );
};

// Delete a todo
export const deleteTodo = async (id: number): Promise<any> => {
  const db = await getDb();
  return db.runAsync?.("DELETE FROM todos WHERE id = ?;", id);
};

// --- Poem Functions ---

export interface Poem {
  id?: number; // Optional because it's auto-incremented
  title: string;
  author: string;
  content: string;
  savedAt?: string; // Optional because it's set by the DB
}

// Add a new poem
export const addPoem = async (poem: Poem): Promise<any> => {
  const db = await getDb();
  const content = Array.isArray((poem as any).content)
    ? (poem as any).content.join("\n")
    : poem.content;
  return db.runAsync?.(
    "INSERT INTO poems (title, author, content, savedAt) VALUES (?, ?, ?, ?);",
    poem.title,
    poem.author,
    content,
    new Date().toISOString()
  );
};

// Fetch all poems
export const getPoems = async (): Promise<Poem[]> => {
  const db = await getDb();
  const rows = await db.getAllAsync?.(
    "SELECT * FROM poems ORDER BY savedAt DESC;"
  );
  return rows || [];
};

// Clear old poems, keeping only the latest 5
export const deleteOldPoems = async (): Promise<any> => {
  const db = await getDb();
  return db.runAsync?.(
    "DELETE FROM poems WHERE id NOT IN (SELECT id FROM poems ORDER BY savedAt DESC LIMIT 5);"
  );
};

// Clear all poems from the cache
export const clearPoems = async (): Promise<any> => {
  const db = await getDb();
  return db.runAsync?.("DELETE FROM poems;");
};
