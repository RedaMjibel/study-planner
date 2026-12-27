export type Theme = "system" | "light" | "dark";

export type User = {
  id: string;
  name: string;
  email: string;
  theme: Theme;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
};

export type ProfileInput = Partial<Omit<User, "id" | "email">>;
