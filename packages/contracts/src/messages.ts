import { z } from "zod";

/**
 * Plain-English validation messages for every form, used wherever a schema doesn't set its own.
 * Without this, people see Zod's developer text such as "Too small: expected string to have >=10 characters".
 */
z.config({
  customError: (issue) => {
    switch (issue.code) {
      case "invalid_type":
        return issue.input === undefined || issue.input === null || issue.input === "" ? "This field is required" : undefined;
      case "too_small":
        if (issue.origin === "string") return Number(issue.minimum) <= 1 ? "This field is required" : `Use at least ${issue.minimum} characters`;
        if (issue.origin === "number") return `Must be at least ${issue.minimum}`;
        if (issue.origin === "array") return Number(issue.minimum) <= 1 ? "Choose at least one" : `Choose at least ${issue.minimum}`;
        return undefined;
      case "too_big":
        if (issue.origin === "string") return `Keep it under ${Number(issue.maximum) + 1} characters`;
        if (issue.origin === "number") return `Must be ${issue.maximum} or less`;
        if (issue.origin === "array") return `Choose up to ${issue.maximum}`;
        return undefined;
      case "invalid_format":
        if (issue.format === "email") return "Enter a valid email address";
        if (issue.format === "url") return "Enter a full web address, like https://example.com";
        if (issue.format === "regex") return "Check the format";
        return undefined;
      case "invalid_value":
        return "Choose one of the options";
      default:
        return undefined;
    }
  },
});

export {};
