import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// Data directory ensure karna (agar nahi hai toh ban jayegi)
const dbDir = path.resolve(__dirname, '../../data');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// SQLite database initialize karna
const db = new Database(path.join(dbDir, 'chat.db'));

// WAL mode se SQLite ki performance aur concurrency kaafi achi ho jati hai
db.pragma('journal_mode = WAL');

// Tables banayenge agar wo pehle se nahi hain
db.exec(`
  CREATE TABLE IF NOT EXISTS conversations (
    id TEXT PRIMARY KEY,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    conversationId TEXT,
    sender TEXT CHECK(sender IN ('user', 'ai')),
    text TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(conversationId) REFERENCES conversations(id) ON DELETE CASCADE
  );
`);

export interface MessageRecord {
  id: string;
  conversationId: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

// Database se baat karne ke functions (DAO pattern)
export const dbService = {
  createConversation: (id: string): void => {
    const stmt = db.prepare('INSERT INTO conversations (id) VALUES (?)');
    stmt.run(id);
  },

  saveMessage: (msg: Omit<MessageRecord, 'timestamp'>): void => {
    const stmt = db.prepare('INSERT INTO messages (id, conversationId, sender, text) VALUES (?, ?, ?, ?)');
    stmt.run(msg.id, msg.conversationId, msg.sender, msg.text);
  },

  getConversationHistory: (conversationId: string): MessageRecord[] => {
    const stmt = db.prepare('SELECT * FROM messages WHERE conversationId = ? ORDER BY timestamp ASC');
    return stmt.all(conversationId) as MessageRecord[];
  }
};