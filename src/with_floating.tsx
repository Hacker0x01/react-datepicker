import {
  useFloating,
  arrow,
  offset,
  flip,
  shift,
  size,
  autoUpdate,
  type SizeOptions,
  type UseFloatingOptions,
  type Middleware,
  type Placement,
  type UseFloatingReturn,
} from "@floating-ui/react";
import React, { useRef } from "react";

export interface FloatingProps {
  hidePopper?: boolean;
  popperProps: UseFloatingReturn & {
    arrowRef: React.RefObject<SVGSVGElement>;
  };
}

export interface WithFloatingProps {
  popperModifiers?: Middleware[];
  popperProps?: Omit<UseFloatingOptions, "middleware">;
  hidePopper?: boolean;
  popperPlacement?: Placement;
}

/**
 * `size` middleware callback that lets the stylesheet fit the calendar into
 * the space around the input. It flags the popper with
 * `data-constrained-width` (stack the months in one column) and
 * `data-constrained-height` (scroll the calendar), and exposes the available
 * height as `--react-datepicker-available-height`.
 */
const fitToAvailableSpace: NonNullable<SizeOptions["apply"]> = ({
  availableWidth,
  availableHeight,
  elements: { floating },
}) => {
  const height = Math.max(0, availableHeight);
  floating.style.setProperty(
    "--react-datepicker-available-height",
    `${height}px`,
  );

  // Measure the side-by-side width with the flags cleared, so the stacked
  // layout of the previous update can't flip the decision back and forth.
  // `scrollWidth` also covers absolutely positioned content such as the
  // todayButton time list.
  floating.removeAttribute("data-constrained-width");
  floating.removeAttribute("data-constrained-height");
  floating.style.width = "max-content";
  const naturalWidth = Math.max(floating.offsetWidth, floating.scrollWidth);
  floating.style.width = "";

  floating.toggleAttribute(
    "data-constrained-width",
    naturalWidth > availableWidth,
  );
  // Measured after stacking, so it reflects the single-column height
  floating.toggleAttribute(
    "data-constrained-height",
    floating.offsetHeight > height,
  );
};

/**
 * `withFloating` is a higher-order component that adds floating behavior to a component.
 *
 * @param Component - The component to enhance.
 *
 * @example
 * const FloatingComponent = withFloating(MyComponent);
 * <FloatingComponent popperModifiers={[]} popperProps={{}} hidePopper={true} />
 *
 * @param popperModifiers - The modifiers to use for the popper.
 * @param popperProps - The props to pass to the popper.
 * @param hidePopper - Whether to hide the popper.
 * @param popperPlacement - The placement of the popper.
 *
 * @returns A new component with floating behavior.
 */
export default function withFloating<T extends FloatingProps>(
  Component: React.ComponentType<T>,
) {
  type R = Omit<T, "popperProps"> & WithFloatingProps;
  function WithFloating(props: R): React.ReactElement {
    const hidePopper: boolean =
      typeof props.hidePopper === "boolean" ? props.hidePopper : true;
    const arrowRef = useRef<SVGSVGElement>(null);
    const floatingProps = useFloating({
      open: !hidePopper,
      whileElementsMounted: autoUpdate,
      placement: props.popperPlacement,
      middleware: [
        flip({ padding: 15 }),
        offset(10),
        // Keep the popper inside the viewport after flip picked a side
        shift({ padding: 15 }),
        size({ padding: 15, apply: fitToAvailableSpace }),
        // eslint-disable-next-line react-hooks/refs -- Floating UI requires refs to be passed during render
        arrow({ element: arrowRef }),
        ...(props.popperModifiers ?? []),
      ],
      ...props.popperProps,
    });

    const componentProps = {
      ...props,
      hidePopper,
      popperProps: { ...floatingProps, arrowRef },
    } as unknown as T;

    return <Component {...componentProps} />;
  }

  WithFloating.displayName = `withFloating(${Component.displayName || Component.name || "Component"})`;

  return WithFloating;
}
