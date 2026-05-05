const SELECTED_PROJECT_KEY = "gamearchitect:selected-project-id";

function removeSupabaseAuthStorage(storage: Storage) {
  Object.keys(storage)
    .filter((key) => key.startsWith("sb-") && key.includes("auth-token"))
    .forEach((key) => storage.removeItem(key));
}

export function clearLocalAuthState() {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(SELECTED_PROJECT_KEY);
  removeSupabaseAuthStorage(window.localStorage);
  removeSupabaseAuthStorage(window.sessionStorage);
}
