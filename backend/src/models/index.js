/**
 * ResQRoute — data layer (models).
 *
 * A lightweight JSON-file-backed store that mimics a MongoDB-style document
 * database (collections of documents). The collection APIs are intentionally
 * thin so a real MongoDB / PostgreSQL adapter can be swapped in later without
 * touching controllers. Demo data is seeded on first boot.
 */
const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const demoData = require("../data/demoData");
const { genId } = require("../utils");

const DATA_FILE = path.join(__dirname, "..", "..", "data", "store.json");

let collections = null;

/** Deep clone + prepare a fresh seed (hash passwords, stamp timestamps). */
function freshSeed() {
  const data = JSON.parse(JSON.stringify(demoData));
  data.users = (data.users || []).map((u) => ({
    ...u,
    password: bcrypt.hashSync(u.password || "demo123", 10),
    createdAt: u.createdAt || new Date().toISOString(),
  }));
  return data;
}

function persist() {
  try {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(collections, null, 2));
  } catch (e) {
    console.warn("[ResQRoute] Could not persist data file:", e.message);
  }
}

function load() {
  if (collections) return collections;
  try {
    if (fs.existsSync(DATA_FILE)) {
      collections = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
      if (!collections.users) throw new Error("bad store");
    } else {
      collections = freshSeed();
      persist();
    }
  } catch (e) {
    collections = freshSeed();
  }
  return collections;
}

/** Reset the store back to demo seed (used by admin utility). */
function reset() {
  try {
    fs.rmSync(DATA_FILE, { force: true });
  } catch (e) {}
  collections = freshSeed();
  persist();
  return collections;
}

// ---------------------------------------------------------------- helpers

function all(coll) {
  return load()[coll] || [];
}

function findById(coll, id) {
  return all(coll).find((x) => x.id === id) || null;
}

function find(coll, predicate) {
  return all(coll).filter(predicate);
}

function findOne(coll, predicate) {
  return all(coll).find(predicate) || null;
}

function insert(coll, obj) {
  const c = load();
  c[coll] = c[coll] || [];
  const doc = {
    ...obj,
    id: obj.id || genId(coll.replace(/s$/, "")),
    createdAt: obj.createdAt || new Date().toISOString(),
  };
  c[coll].push(doc);
  persist();
  return doc;
}

function update(coll, id, patch) {
  const c = load();
  const list = c[coll] || [];
  const idx = list.findIndex((x) => x.id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...patch, updatedAt: new Date().toISOString() };
  persist();
  return list[idx];
}

function remove(coll, id) {
  const c = load();
  c[coll] = (c[coll] || []).filter((x) => x.id !== id);
  persist();
}

function count(coll, predicate) {
  return predicate ? find(coll, predicate).length : all(coll).length;
}

// ---------------------------------------------------------------- helpers

function addNotification(userId, { title, message, type = "info", link = "" }) {
  return insert("notifications", {
    userId,
    title,
    message,
    type,
    link,
    read: false,
  });
}

function unreadNotifications(userId) {
  return find("notifications", (n) => n.userId === userId && !n.read).length;
}

function userById(id) {
  return findById("users", id);
}

function sanitizeUser(user) {
  if (!user) return null;
  const { password, ...safe } = user;
  return safe;
}

module.exports = {
  DATA_FILE,
  load,
  reset,
  all,
  findById,
  find,
  findOne,
  insert,
  update,
  remove,
  count,
  addNotification,
  unreadNotifications,
  userById,
  sanitizeUser,
  genId,
};
