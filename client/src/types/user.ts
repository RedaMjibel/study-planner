export type Theme = "system" | "light" | "dark";

export type User = {
  id: string;
  name: string;
  email: string;
  theme: Theme;
};
