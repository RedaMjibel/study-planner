import { z } from "zod";

/** Plain words for anything a rule doesn't explain itself. The app shows these next to the field. */
z.config({
  customError: (issue) => {
    if (issue.code === "invalid_type") {
      if (issue.input === undefined) return "This is required";
      if (issue.expected === "number" || issue.expected === "int") return "Use a whole number";
      if (issue.expected === "object") return "Send this as an object";
      if (issue.expected === "array") return "Send this as a list";
      if (issue.expected === "boolean") return "Use true or false";
      return "Use text";
    }
    if (issue.code === "invalid_value") return `Choose one of: ${issue.values.join(", ")}`;
    if (issue.code === "too_small") return `Use ${issue.minimum} or more`;
    if (issue.code === "too_big") return `Use ${issue.maximum} or less`;
    return "This isn't valid";
  },
});
