// SecureStore has no web implementation. Web is only used for development previews.
const available = () => typeof localStorage !== 'undefined';

export const storage = {
  get: async (key: string) => (available() ? localStorage.getItem(key) : null),
  set: async (key: string, value: string) => {
    if (available()) localStorage.setItem(key, value);
  },
  remove: async (key: string) => {
    if (available()) localStorage.removeItem(key);
  },
};
