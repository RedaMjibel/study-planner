import { readStored, store } from "./storage";

const KEY = "study-planner-notifications";

export const canNotify = () => "Notification" in window;
export const notificationsOn = () => canNotify() && Notification.permission === "granted" && readStored<boolean>(KEY, false);

/** Asks the browser for permission when needed. Answers whether they are on. */
export const setNotifications = async (on: boolean) => {
  const allowed = on && canNotify() && (await Notification.requestPermission()) === "granted";
  store(KEY, allowed);
  return allowed;
};

export const notify = (title: string, body: string, tag: string) => {
  if (!notificationsOn()) return;
  try {
    // The tag keeps two open tabs from showing the same message twice.
    const shown = new Notification(title, { body, tag, icon: "/favicon.svg" });
    shown.onclick = () => {
      window.focus();
      shown.close();
    };
  } catch {
    // Phone browsers don't allow this kind; the message still shows in the app.
  }
};
