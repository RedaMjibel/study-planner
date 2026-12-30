import { Component, type ErrorInfo, type ReactNode } from "react";
import Button from "./ui/Button";

type Props = {
  children: ReactNode;
  /** The whole app, or one page with the menu still around it. */
  whole?: boolean;
  /** Clears the message when it changes, such as on another page. */
  resetKey?: string;
};

/** Shows a message instead of a blank screen when something inside it breaks. */
export default class CrashGuard extends Component<Props, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  componentDidUpdate(before: Props) {
    if (this.state.error && before.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  retry = () => {
    // A page that didn't download only comes back with a reload.
    if (this.props.whole || /import|module|preload/i.test(this.state.error?.message ?? "")) window.location.reload();
    else this.setState({ error: null });
  };

  render() {
    if (!this.state.error) return this.props.children;
    const { whole } = this.props;
    return (
      <section role="alert" className={`flex flex-col items-center px-6 text-center ${whole ? "min-h-dvh justify-center" : "rounded-[14px] bg-card py-14"}`}>
        <h1 className="text-2xl font-bold">{whole ? "Something went wrong" : "This page ran into a problem"}</h1>
        <p className="mb-5 mt-2 max-w-md text-muted">
          What you saved is safe. {whole ? "Reload to carry on." : "Try again, or open another page from the menu."}
        </p>
        <Button onClick={this.retry}>{whole ? "Reload" : "Try again"}</Button>
      </section>
    );
  }
}
