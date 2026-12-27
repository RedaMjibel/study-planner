import { create } from "zustand";
import * as api from "../api/auth";
import { setSessionEndedHandler, toApiError } from "../api/client";
import type { Theme, User } from "../types/user";
import { useNoticeStore } from "./noticeStore";
import { useTaskStore } from "./taskStore";
import { useThemeStore } from "./themeStore";

type AuthStore = {
  state: "checking" | "guest" | "signed-in" | "unreachable";
  user: User | null;

  check: () => Promise<void>;
  login: (data: api.Credentials) => Promise<void>;
  register: (data: api.Credentials & { name: string }) => Promise<void>;
  logout: () => Promise<void>;
  saveName: (name: string) => Promise<void>;
  saveTheme: (theme: Theme) => Promise<void>;
};

export const useAuthStore = create<AuthStore>((set, get) => {
  const enter = (user: User) => {
    useThemeStore.getState().setTheme(user.theme);
    set({ user, state: "signed-in" });
  };

  const leave = () => {
    useTaskStore.getState().reset();
    set({ user: null, state: "guest" });
  };

  setSessionEndedHandler(() => {
    if (get().state !== "signed-in") return;
    leave();
    useNoticeStore.getState().show("Your session has ended. Please sign in again.");
  });

  return {
    state: "checking",
    user: null,

    check: async () => {
      set({ state: "checking" });
      try {
        enter(await api.getMe());
      } catch (error) {
        if (toApiError(error).status === 401) leave();
        else set({ state: "unreachable" });
      }
    },

    login: async (data) => enter(await api.login(data)),

    // A theme picked on the sign-in screen carries over to the new account.
    register: async (data) => {
      const { theme } = useThemeStore.getState();
      const user = await api.register(data);
      enter({ ...user, theme });
      if (theme !== user.theme) await get().saveTheme(theme);
    },

    logout: async () => {
      await api.logout();
      leave();
    },

    saveName: async (name) => set({ user: await api.updateProfile({ name }) }),

    // Changes at once. If saving fails, the theme still applies in this browser.
    saveTheme: async (theme) => {
      useThemeStore.getState().setTheme(theme);
      const { user } = get();
      if (!user) return;
      set({ user: { ...user, theme } });
      try {
        await api.updateProfile({ theme });
      } catch {
        useNoticeStore.getState().show("The theme changed here, but couldn't be saved to your account.");
      }
    },
  };
});
