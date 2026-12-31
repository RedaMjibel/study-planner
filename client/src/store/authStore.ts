import { create } from "zustand";
import * as api from "../api/auth";
import { setSessionEndedHandler, toApiError } from "../api/client";
import type { ProfileInput, Theme, User } from "../types/user";
import { useNoticeStore } from "./noticeStore";
import { useFilterStore } from "./filterStore";
import { useFocusStore } from "./focusStore";
import { usePlannerStore } from "./plannerStore";
import { useThemeStore } from "./themeStore";
import { useUiStore } from "./uiStore";

type AuthStore = {
  state: "checking" | "guest" | "signed-in" | "unreachable";
  user: User | null;

  check: () => Promise<void>;
  login: (data: api.Credentials) => Promise<void>;
  register: (data: api.Credentials & { name: string }) => Promise<void>;
  logout: () => Promise<void>;
  saveProfile: (data: Omit<ProfileInput, "theme">) => Promise<void>;
  saveTheme: (theme: Theme) => Promise<void>;
  finishTour: () => Promise<void>;
};

export const useAuthStore = create<AuthStore>((set, get) => {
  const enter = (user: User) => {
    useThemeStore.getState().setTheme(user.theme);
    useFocusStore.getState().open(user);
    set({ user, state: "signed-in" });
  };

  const leave = () => {
    usePlannerStore.getState().reset();
    useFocusStore.getState().close();
    useFilterStore.getState().clear();
    useUiStore.getState().closeForms();
    useUiStore.getState().setTour(false);
    useNoticeStore.getState().clear();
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

    saveProfile: async (data) => {
      const user = await api.updateProfile(data);
      set({ user });
      useFocusStore.getState().setLengths({ focus: user.focusMinutes, short: user.shortBreakMinutes, long: user.longBreakMinutes });
    },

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

    // If saving fails, the tour only shows once more at the next visit.
    finishTour: async () => {
      useUiStore.getState().setTour(false);
      const { user } = get();
      if (!user?.showTour) return;
      set({ user: { ...user, showTour: false } });
      await api.updateProfile({ showTour: false }).catch(() => undefined);
    },
  };
});
