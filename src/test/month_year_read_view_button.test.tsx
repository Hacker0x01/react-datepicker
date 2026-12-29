import { render, fireEvent } from "@testing-library/react";
import React from "react";

import DatePicker from "../index";

describe("MonthYearDropdown read view", () => {
  it("is a keyboard-focusable button that opens the dropdown", () => {
    const { container } = render(<DatePicker inline showMonthYearDropdown />);
    const toggle = container.querySelector(
      ".react-datepicker__month-year-read-view",
    ) as HTMLElement;

    expect(toggle.tagName).toBe("BUTTON");
    expect(toggle.getAttribute("type")).toBe("button");

    fireEvent.click(toggle);
    expect(
      container.querySelector(".react-datepicker__month-year-dropdown"),
    ).not.toBeNull();
  });
});
