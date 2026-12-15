import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { InstallButton } from "@/components/app/install-button";

afterEach(cleanup);

describe("Phone installation", () => {
  it("opens the available browser prompt only once", async () => {
    render(<InstallButton />);
    const prompt = vi.fn().mockResolvedValue(undefined);
    const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
      prompt,
      userChoice: Promise.resolve({ outcome: "dismissed" }),
    });
    act(() => { window.dispatchEvent(event); });
    expect(event.defaultPrevented).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Установить приложение на телефон" }));
    await waitFor(() => expect(prompt).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole("button", { name: "Установить приложение на телефон" }));
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("hides installation after the browser confirms it", () => {
    render(<InstallButton />);
    act(() => { window.dispatchEvent(new Event("appinstalled")); });
    expect(screen.queryByRole("button", { name: "Установить приложение на телефон" })).not.toBeInTheDocument();
  });

  it("shows manual instructions if the browser prompt fails", async () => {
    render(<InstallButton />);
    act(() => {
      window.dispatchEvent(Object.assign(new Event("beforeinstallprompt"), {
        prompt: vi.fn().mockRejectedValue(new Error("Unavailable")),
        userChoice: Promise.resolve({ outcome: "dismissed" }),
      }));
    });
    fireEvent.click(screen.getByRole("button", { name: "Установить приложение на телефон" }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });
});