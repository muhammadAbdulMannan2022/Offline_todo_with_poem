// types/sqlite.d.ts
declare module "expo-sqlite" {
  export interface SQLiteDatabase {
    transaction(callback: (tx: SQLTransaction) => void): void;
    closeAsync(): Promise<void>;
  }

  export interface SQLTransaction {
    executeSql(
      sqlStatement: string,
      arguments?: any[],
      success?: (transaction: SQLTransaction, resultSet: SQLResultSet) => void,
      error?: (transaction: SQLTransaction, error: Error) => boolean
    ): void;
  }

  export interface SQLResultSet {
    insertId?: number;
    rowsAffected: number;
    rows: {
      length: number;
      item(index: number): any;
      _array: any[];
    };
  }

  export function openDatabase(name: string): SQLiteDatabase;
  export function openDatabaseAsync(name: string): Promise<SQLiteDatabase>;
}
