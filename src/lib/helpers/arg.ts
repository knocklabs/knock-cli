import { Args } from "@oclif/core";

import { slugify } from "./string";

const slug = Args.custom<string>({
  parse: async (str) => {
    const slugifiedInput = slugify(str);

    if (!slugifiedInput) {
      throw new Error("Invalid slug provided");
    }

    return slugifiedInput;
  },
});

/*
 * Rejects an empty or whitespace-only value, for example from an unset shell
 * variable, which `required: true` lets through.
 */
const nonEmptyString = Args.custom<string>({
  parse: async (str) => {
    if (str.trim() === "") {
      throw new Error("Value must not be empty.");
    }

    return str;
  },
});

export const CustomArgs = { nonEmptyString, slug };
