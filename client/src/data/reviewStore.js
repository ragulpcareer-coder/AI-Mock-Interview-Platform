const REVIEW_STORE_KEY = "aimi_review_store";

function safeLocalStorage() {
  if (typeof window === "undefined") {
    return null;
  }

  return window.localStorage;
}

function readStore() {
  const storage = safeLocalStorage();
  if (!storage) {
    return {};
  }

  const raw = storage.getItem(REVIEW_STORE_KEY);
  if (!raw) {
    return {};
  }

  try {
    return JSON.parse(raw);
  } catch (_error) {
    return {};
  }
}

function writeStore(store) {
  const storage = safeLocalStorage();
  if (!storage) {
    return;
  }

  storage.setItem(REVIEW_STORE_KEY, JSON.stringify(store));
}

export function getInterviewReviewState(interviewId) {
  const store = readStore();

  return (
    store[interviewId] || {
      notes: "",
      bookmarks: [],
    }
  );
}

export function saveInterviewReviewState(interviewId, updates) {
  const store = readStore();
  const nextValue = {
    ...getInterviewReviewState(interviewId),
    ...updates,
  };

  store[interviewId] = nextValue;
  writeStore(store);

  return nextValue;
}

export function getInterviewBookmarkCount(interviewId) {
  return getInterviewReviewState(interviewId).bookmarks.length;
}
