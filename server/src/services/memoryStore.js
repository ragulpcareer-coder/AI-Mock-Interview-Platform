import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, "../../data/local_store.json");

// Ensure directory exists
try {
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
} catch (err) {
  console.error("Failed to create local store directory:", err.message);
}

const store = {
  users: [],
  interviews: [],
};

function loadStore() {
  try {
    if (fs.existsSync(dbPath)) {
      const raw = fs.readFileSync(dbPath, "utf8");
      const parsed = JSON.parse(raw);
      store.users = Array.isArray(parsed.users) ? parsed.users : [];
      store.interviews = Array.isArray(parsed.interviews) ? parsed.interviews : [];
      console.log(`Local JSON database loaded: ${store.users.length} users, ${store.interviews.length} interviews.`);
    } else {
      saveStore();
    }
  } catch (err) {
    console.error("Error loading local JSON store:", err.message);
  }
}

function saveStore() {
  try {
    fs.writeFileSync(dbPath, JSON.stringify(store, null, 2), "utf8");
  } catch (err) {
    console.error("Error saving local JSON store:", err.message);
  }
}

// Load store on startup
loadStore();

function attachIdentity(record) {
  const id = record.id || crypto.randomUUID();
  return {
    ...record,
    id,
    _id: id,
    createdAt: record.createdAt || new Date(),
    updatedAt: new Date(),
  };
}

export async function createMemoryUser(user) {
  const entry = attachIdentity(user);
  store.users.push(entry);
  saveStore();
  return entry;
}

export async function findMemoryUserByEmail(email) {
  return store.users.find((user) => user.email === email) || null;
}

export async function findMemoryUserById(id) {
  return store.users.find((user) => user.id === id) || null;
}

export async function updateMemoryUser(id, updates) {
  const user = store.users.find((entry) => entry.id === id);
  if (!user) return null;
  Object.assign(user, updates, { updatedAt: new Date() });
  saveStore();
  return user;
}

export async function createMemoryInterview(interview) {
  const entry = attachIdentity(interview);
  store.interviews.unshift(entry);
  saveStore();
  return entry;
}

export async function getMemoryInterviewById(id) {
  return store.interviews.find((interview) => interview.id === id) || null;
}

export async function updateMemoryInterview(id, interview) {
  const index = store.interviews.findIndex((entry) => entry.id === id);
  if (index === -1) {
    return null;
  }

  const updated = {
    ...interview,
    id,
    _id: id,
    updatedAt: new Date(),
  };

  store.interviews[index] = updated;
  saveStore();
  return updated;
}

export async function listMemoryInterviews(userId) {
  if (!userId) {
    return store.interviews;
  }

  return store.interviews.filter(
    (interview) => interview.userId === userId || interview.user === userId,
  );
}
