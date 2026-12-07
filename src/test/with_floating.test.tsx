import { render, waitFor } from "@testing-library/react";
import React from "react";

import withFloating from "../with_floating";

import type { FloatingProps } from "../with_floating";

// Mock @floating-ui/react
jest.mock("@floating-ui/react", () => ({
  useFloating: jest.fn(() => ({
    placement: "bottom",
    strategy: "absolute",
    middlewareData: {},
    x: 0,
    y: 0,
    isPositioned: true,
    update: jest.fn(),
    floatingStyles: { position: "absolute" as const, top: 0, left: 0 },
    refs: {
      reference: { current: null },
      floating: { current: null },
      setFloating: jest.fn(),
      setReference: jest.fn(),
    },
    elements: {
      reference: null,
      floating: null,
      domReference: null,
    },
    context: {},
  })),
  arrow: jest.fn(() => ({ name: "arrow", fn: jest.fn() })),
  offset: jest.fn(() => ({ name: "offset", fn: jest.fn() })),
  flip: jest.fn(() => ({ name: "flip", fn: jest.fn() })),
  shift: jest.fn(() => ({ name: "shift", fn: jest.fn() })),
  size: jest.fn((options) => ({ name: "size", options, fn: jest.fn() })),
  autoUpdate: jest.fn(),
}));

// Get the mocked functions
const {
  useFloating: mockUseFloating,
  arrow: mockArrow,
  offset: mockOffset,
  flip: mockFlip,
  shift: mockShift,
  size: mockSize,
  autoUpdate: mockAutoUpdate,
} = jest.requireMock("@floating-ui/react") as {
  useFloating: jest.Mock;
  arrow: jest.Mock;
  offset: jest.Mock;
  flip: jest.Mock;
  shift: jest.Mock;
  size: jest.Mock;
  autoUpdate: jest.Mock;
};

interface TestComponentProps extends FloatingProps {
  testProp?: string;
}

const TestComponent: React.FC<TestComponentProps> = ({
  testProp,
  popperProps,
}) => (
  <div data-testid="test-component" data-test-prop={testProp}>
    <div data-testid="placement">{popperProps.placement}</div>
    <div data-testid="arrow-ref">
      {popperProps.arrowRef.current ? "has-ref" : "no-ref"}
    </div>
  </div>
);

describe("withFloating", () => {
  it("wraps component and provides popperProps", async () => {
    const WrappedComponent = withFloating(TestComponent);
    const { container } = render(<WrappedComponent />);
    await waitFor(() => expect(container).toBeTruthy());

    expect(
      container.querySelector('[data-testid="test-component"]'),
    ).toBeTruthy();
    expect(
      container.querySelector('[data-testid="placement"]')?.textContent,
    ).toBe("bottom");
  });

  it("passes through original props", async () => {
    const WrappedComponent = withFloating(TestComponent);
    const { container } = render(<WrappedComponent testProp="custom-value" />);
    await waitFor(() => expect(container).toBeTruthy());

    const testComponent = container.querySelector(
      '[data-testid="test-component"]',
    );
    expect(testComponent?.getAttribute("data-test-prop")).toBe("custom-value");
  });

  it("provides arrowRef in popperProps", async () => {
    const WrappedComponent = withFloating(TestComponent);
    const { container } = render(<WrappedComponent />);
    await waitFor(() => expect(container).toBeTruthy());

    expect(
      container.querySelector('[data-testid="arrow-ref"]')?.textContent,
    ).toBe("no-ref");
  });

  it("sets hidePopper to true by default", async () => {
    const WrappedComponent = withFloating(TestComponent);
    render(<WrappedComponent />);
    await waitFor(() => expect(mockUseFloating).toHaveBeenCalled());

    expect(mockUseFloating).toHaveBeenCalledWith(
      expect.objectContaining({
        open: false,
      }),
    );
  });

  it("respects hidePopper prop when set to false", async () => {
    const WrappedComponent = withFloating(TestComponent);
    render(<WrappedComponent hidePopper={false} />);
    await waitFor(() => expect(mockUseFloating).toHaveBeenCalled());

    expect(mockUseFloating).toHaveBeenCalledWith(
      expect.objectContaining({
        open: true,
      }),
    );
  });

  it("passes popperPlacement to useFloating", async () => {
    const WrappedComponent = withFloating(TestComponent);
    render(<WrappedComponent popperPlacement="top" />);
    await waitFor(() => expect(mockUseFloating).toHaveBeenCalled());

    expect(mockUseFloating).toHaveBeenCalledWith(
      expect.objectContaining({
        placement: "top",
      }),
    );
  });

  it("includes default middleware", async () => {
    const WrappedComponent = withFloating(TestComponent);
    render(<WrappedComponent />);
    await waitFor(() => expect(mockUseFloating).toHaveBeenCalled());

    expect(mockFlip).toHaveBeenCalledWith({ padding: 15 });
    expect(mockOffset).toHaveBeenCalledWith(10);
    expect(mockShift).toHaveBeenCalledWith({ padding: 15 });
    expect(mockSize).toHaveBeenCalledWith(
      expect.objectContaining({ padding: 15, apply: expect.any(Function) }),
    );
    expect(mockArrow).toHaveBeenCalled();
    expect(mockUseFloating).toHaveBeenCalledWith(
      expect.objectContaining({
        middleware: expect.arrayContaining([
          expect.objectContaining({ name: "flip" }),
          expect.objectContaining({ name: "offset" }),
          expect.objectContaining({ name: "shift" }),
          expect.objectContaining({ name: "size" }),
          expect.objectContaining({ name: "arrow" }),
        ]),
      }),
    );
  });

  it("orders middleware so shift and size run before arrow and custom modifiers", async () => {
    const customModifier = { name: "custom", fn: jest.fn() };
    const WrappedComponent = withFloating(TestComponent);
    render(<WrappedComponent popperModifiers={[customModifier]} />);
    await waitFor(() => expect(mockUseFloating).toHaveBeenCalled());

    const { middleware } = mockUseFloating.mock.lastCall[0];
    expect(middleware.map(({ name }: { name: string }) => name)).toEqual([
      "flip",
      "offset",
      "shift",
      "size",
      "arrow",
      "custom",
    ]);
  });

  it("includes custom popperModifiers", async () => {
    const customModifier = { name: "custom", fn: jest.fn() };
    const WrappedComponent = withFloating(TestComponent);
    render(<WrappedComponent popperModifiers={[customModifier]} />);
    await waitFor(() => expect(mockUseFloating).toHaveBeenCalled());

    expect(mockUseFloating).toHaveBeenCalledWith(
      expect.objectContaining({
        middleware: expect.arrayContaining([
          expect.objectContaining({ name: "custom" }),
        ]),
      }),
    );
  });

  it("passes popperProps to useFloating", async () => {
    const customProps = { strategy: "fixed" as const };
    const WrappedComponent = withFloating(TestComponent);
    render(<WrappedComponent popperProps={customProps} />);
    await waitFor(() => expect(mockUseFloating).toHaveBeenCalled());

    expect(mockUseFloating).toHaveBeenCalledWith(
      expect.objectContaining({
        strategy: "fixed",
      }),
    );
  });

  it("sets whileElementsMounted to autoUpdate", async () => {
    const WrappedComponent = withFloating(TestComponent);
    render(<WrappedComponent />);
    await waitFor(() => expect(mockUseFloating).toHaveBeenCalled());

    expect(mockUseFloating).toHaveBeenCalledWith(
      expect.objectContaining({
        whileElementsMounted: mockAutoUpdate,
      }),
    );
  });

  it("sets displayName correctly", () => {
    const NamedComponent: React.FC<FloatingProps> = () => <div />;
    NamedComponent.displayName = "MyComponent";

    const WrappedComponent = withFloating(NamedComponent);
    expect(WrappedComponent.displayName).toBe("withFloating(MyComponent)");
  });

  it("sets displayName from component name if displayName not set", () => {
    function MyNamedFunction(_props: FloatingProps) {
      return <div />;
    }

    const WrappedComponent = withFloating(MyNamedFunction);
    expect(WrappedComponent.displayName).toBe("withFloating(MyNamedFunction)");
  });

  it("sets displayName to Component if no name available", () => {
    const AnonymousComponent: React.FC<FloatingProps> = () => <div />;

    const WrappedComponent = withFloating(AnonymousComponent);
    expect(WrappedComponent.displayName).toBe(
      "withFloating(AnonymousComponent)",
    );
  });

  it("handles hidePopper boolean correctly", async () => {
    const WrappedComponent = withFloating(TestComponent);

    const { rerender } = render(<WrappedComponent hidePopper={true} />);
    await waitFor(() =>
      expect(mockUseFloating).toHaveBeenCalledWith(
        expect.objectContaining({ open: false }),
      ),
    );

    rerender(<WrappedComponent hidePopper={false} />);
    await waitFor(() =>
      expect(mockUseFloating).toHaveBeenCalledWith(
        expect.objectContaining({ open: true }),
      ),
    );
  });
});

describe("withFloating size middleware", () => {
  type SizeApply = (state: {
    availableWidth: number;
    availableHeight: number;
    elements: { floating: HTMLElement };
  }) => void;

  const getSizeApply = async (): Promise<SizeApply> => {
    const WrappedComponent = withFloating(TestComponent);
    render(<WrappedComponent />);
    await waitFor(() => expect(mockSize).toHaveBeenCalled());
    return mockSize.mock.lastCall[0].apply;
  };

  // jsdom has no layout engine, so emulate one: the calendar only renders at
  // its natural (side-by-side) width while the popper is sized to
  // `max-content`; `overflowWidth` emulates absolutely positioned content
  // sticking out of the box, which only `scrollWidth` reports.
  const createFloatingElement = ({
    naturalWidth,
    naturalHeight,
    overflowWidth = 0,
  }: {
    naturalWidth: number;
    naturalHeight: number;
    overflowWidth?: number;
  }): HTMLElement => {
    const floating = document.createElement("div");
    const isMaxContent = () => floating.style.width === "max-content";
    Object.defineProperty(floating, "offsetWidth", {
      get: () => (isMaxContent() ? naturalWidth : 0),
    });
    Object.defineProperty(floating, "scrollWidth", {
      get: () => (isMaxContent() ? naturalWidth + overflowWidth : 0),
    });
    Object.defineProperty(floating, "offsetHeight", {
      get: () => naturalHeight,
    });
    return floating;
  };

  it("exposes the available height and leaves the popper width alone", async () => {
    const apply = await getSizeApply();
    const floating = createFloatingElement({
      naturalWidth: 242,
      naturalHeight: 237,
    });

    apply({
      availableWidth: 350,
      availableHeight: 600,
      elements: { floating },
    });

    expect(
      floating.style.getPropertyValue("--react-datepicker-available-height"),
    ).toBe("600px");
    expect(floating.style.width).toBe("");
    expect(floating.style.maxWidth).toBe("");
  });

  it("does not flag the popper when the calendar fits", async () => {
    const apply = await getSizeApply();
    const floating = createFloatingElement({
      naturalWidth: 483,
      naturalHeight: 269,
    });

    apply({
      availableWidth: 1250,
      availableHeight: 600,
      elements: { floating },
    });

    expect(floating.hasAttribute("data-constrained-width")).toBe(false);
    expect(floating.hasAttribute("data-constrained-height")).toBe(false);
  });

  it("flags constrained width when the natural width exceeds the available width", async () => {
    const apply = await getSizeApply();
    const floating = createFloatingElement({
      naturalWidth: 483,
      naturalHeight: 269,
    });

    apply({
      availableWidth: 350,
      availableHeight: 600,
      elements: { floating },
    });

    expect(floating.hasAttribute("data-constrained-width")).toBe(true);
    expect(floating.hasAttribute("data-constrained-height")).toBe(false);
  });

  it("counts absolutely positioned content sticking out of the popper", async () => {
    const apply = await getSizeApply();
    const floating = createFloatingElement({
      naturalWidth: 242,
      naturalHeight: 269,
      overflowWidth: 87,
    });

    apply({
      availableWidth: 290,
      availableHeight: 600,
      elements: { floating },
    });

    expect(floating.hasAttribute("data-constrained-width")).toBe(true);
  });

  it("flags constrained height when the calendar is taller than the available height", async () => {
    const apply = await getSizeApply();
    const floating = createFloatingElement({
      naturalWidth: 242,
      naturalHeight: 504,
    });

    apply({
      availableWidth: 350,
      availableHeight: 330,
      elements: { floating },
    });

    expect(floating.hasAttribute("data-constrained-width")).toBe(false);
    expect(floating.hasAttribute("data-constrained-height")).toBe(true);
  });

  it("clears stale flags once there is enough room again", async () => {
    const apply = await getSizeApply();
    const floating = createFloatingElement({
      naturalWidth: 483,
      naturalHeight: 269,
    });

    apply({
      availableWidth: 350,
      availableHeight: 200,
      elements: { floating },
    });
    expect(floating.hasAttribute("data-constrained-width")).toBe(true);
    expect(floating.hasAttribute("data-constrained-height")).toBe(true);

    apply({
      availableWidth: 1250,
      availableHeight: 600,
      elements: { floating },
    });
    expect(floating.hasAttribute("data-constrained-width")).toBe(false);
    expect(floating.hasAttribute("data-constrained-height")).toBe(false);
  });

  it("clamps a negative available height to zero", async () => {
    const apply = await getSizeApply();
    const floating = createFloatingElement({
      naturalWidth: 242,
      naturalHeight: 237,
    });

    apply({
      availableWidth: -20,
      availableHeight: -5,
      elements: { floating },
    });

    expect(
      floating.style.getPropertyValue("--react-datepicker-available-height"),
    ).toBe("0px");
  });
});
