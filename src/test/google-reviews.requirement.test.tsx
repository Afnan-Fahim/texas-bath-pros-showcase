// @ts-expect-error Bun supplies this test module at runtime; its global types change the app's fetch types.
import { afterAll, afterEach, beforeEach, describe, expect, it, jest } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register();
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const { act } = await import("react");
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react");
const { GoogleReviews } = await import("@/components/GoogleReviews");

const reviews = [
  { name: "Tammy Scolnick", text: "Tammy's review" },
  { name: "Lona Arenas", text: "Lona's review" },
  { name: "Judy Leinen", text: "Judy's review" },
  { name: "Albert Trevino", text: "Albert's review" },
  { name: "Amelia McFarland", text: "Amelia's review" },
];

function setReducedMotion(reduced: boolean) {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: reduced,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

function clickFirstNamedButton(name: string) {
  const button = screen.getAllByRole("button", { name })[0];
  if (!button) throw new Error(`Missing button: ${name}`);
  fireEvent.click(button);
}

describe("Homepage Google reviews rotate in the requested customer order", () => {
  beforeEach(() => {
    setReducedMotion(false);
  });

  afterEach(() => {
    cleanup();
    jest.useRealTimers();
  });

  afterAll(() => {
    GlobalRegistrator.unregister();
  });

  it("A visitor can move through all five customers in the requested order", () => {
    render(<GoogleReviews reviews={reviews} />);

    expect(screen.getByRole("heading", { name: "San Antonio Reviews" })).toBeTruthy();
    expect(screen.getByText("Tammy Scolnick")).toBeTruthy();
    for (const name of ["Lona Arenas", "Judy Leinen", "Albert Trevino", "Amelia McFarland"]) {
      clickFirstNamedButton("Next customer review");
      expect(screen.getByText(name)).toBeTruthy();
    }
  });

  it("The showcase automatically advances from Tammy to Lona after seven seconds", () => {
    jest.useFakeTimers();
    render(<GoogleReviews reviews={reviews} />);

    act(() => {
      jest.advanceTimersByTime(7000);
    });

    expect(screen.getByText("Lona Arenas")).toBeTruthy();
  });

  it("A visitor can pause the automatic rotation", () => {
    jest.useFakeTimers();
    render(<GoogleReviews reviews={reviews} />);

    fireEvent.click(screen.getByRole("button", { name: "Pause reviews" }));
    act(() => {
      jest.advanceTimersByTime(14000);
    });

    expect(screen.getByText("Tammy Scolnick")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Play reviews" })).toBeTruthy();
  });

  it("The showcase stays on Tammy for a visitor who prefers reduced motion", () => {
    jest.useFakeTimers();
    setReducedMotion(true);
    render(<GoogleReviews reviews={reviews} />);

    act(() => {
      jest.advanceTimersByTime(14000);
    });

    expect(screen.getByText("Tammy Scolnick")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Play reviews" })).toBeTruthy();
  });
});
