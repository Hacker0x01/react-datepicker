import { fireEvent, render } from "@testing-library/react";
import React, { act } from "react";
import DatePicker from "../index";

describe("focus when a date picker closes", () => {
  it.each(["Escape", "Enter"])(
    "keeps focus on the input when the frame follows the refocus timer (%s)",
    (key) => {
      jest.useFakeTimers({
        doNotFake: ["requestAnimationFrame", "cancelAnimationFrame"],
      });
      const { getByRole, container } = render(<DatePicker />);
      const input = getByRole("textbox");
      fireEvent.click(input);
      const today = container.querySelector<HTMLElement>(
        ".react-datepicker__day--today",
      );
      expect(today).not.toBeNull();
      act(() => today!.focus());
      expect(document.activeElement).toBe(today);
      const frames: FrameRequestCallback[] = [];
      const raf = jest
        .spyOn(window, "requestAnimationFrame")
        .mockImplementation((cb) => {
          frames.push(cb);
          return frames.length;
        });
      try {
        fireEvent.keyDown(today!, { key, code: key });
        expect(container.querySelector(".react-datepicker")).toBeNull();
        act(() => jest.runOnlyPendingTimers());
        expect(document.activeElement).toBe(input);
        act(() => frames.forEach((cb) => cb(16)));
        expect(document.activeElement).toBe(input);
      } finally {
        raf.mockRestore();
        jest.useRealTimers();
      }
    },
  );
});
