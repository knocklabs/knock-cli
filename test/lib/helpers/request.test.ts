import KnockMgmt from "@knocklabs/mgmt";
import { expect } from "chai";

import { formatErrorRespMessage, formatMgmtError } from "@/lib/helpers/request";

import { factory } from "../../support";

describe("lib/helpers/request", () => {
  describe("formatErrorRespMessage", () => {
    it("adds the hint after the message", () => {
      const resp = factory.resp({
        status: 404,
        data: {
          code: "resource_missing",
          message: 'No workflow found with key "welcom"',
          hint: "List workflows with GET /v1/workflows",
        },
      });

      expect(formatErrorRespMessage(resp)).to.equal(
        'No workflow found with key "welcom"\n\n' +
          "Hint: List workflows with GET /v1/workflows",
      );
    });

    it("adds the hint after the input errors", () => {
      const resp = factory.resp({
        status: 422,
        data: {
          message: "One or more parameters supplied were invalid",
          errors: [{ field: "key", message: "is taken" }],
          hint: "Pick another key",
        },
      });

      expect(formatErrorRespMessage(resp)).to.equal(
        "One or more parameters supplied were invalid\n\n" +
          `  JsonDataError: data at "key" is taken\n\n` +
          "Hint: Pick another key",
      );
    });

    it("returns only the message without a hint", () => {
      const resp = factory.resp({ status: 404, data: { message: "Missing" } });

      expect(formatErrorRespMessage(resp)).to.equal("Missing");
    });

    it("falls back to the status when the response has no message", () => {
      const resp = factory.resp({ status: 502, data: "<html></html>" });

      expect(formatErrorRespMessage(resp)).to.equal(
        "Request failed (HTTP 502)",
      );
    });
  });

  describe("formatMgmtError", () => {
    it("formats a 500 error", () => {
      const error = new KnockMgmt.APIError(500, {}, undefined, new Headers());
      const message = formatMgmtError(error);
      expect(message).to.equal("An internal server error occurred");
    });

    it("formats a 400 error", () => {
      const error = new KnockMgmt.APIError(
        400,
        {
          code: "bearer_token_invalid",
          message: "The bearer token supplied is invalid",
          status: 400,
          type: "authentication_error",
        },
        undefined,
        new Headers(),
      );

      const message = formatMgmtError(error);

      expect(message).to.equal(
        "The bearer token supplied is invalid (status: 400)",
      );
    });

    it("adds the hint after the status", () => {
      const error = new KnockMgmt.APIError(
        404,
        {
          message: 'No tag found with key "vip"',
          hint: "List tags with GET /v1/tags",
        },
        undefined,
        new Headers(),
      );

      expect(formatMgmtError(error)).to.equal(
        'No tag found with key "vip" (status: 404)\n\n' +
          "Hint: List tags with GET /v1/tags",
      );
    });

    it("formats a 422 error with input errors", () => {
      const error = new KnockMgmt.APIError(
        422,
        {
          code: "invalid_params",
          errors: [
            {
              field: "slug",
              message: "An environment with this slug already exists",
              type: null,
            },
          ],
          message: "One or more parameters supplied were invalid",
          status: 422,
          type: "invalid_request_error",
        },
        undefined,
        new Headers(),
      );

      const message = formatMgmtError(error);

      expect(message).to.equal(
        `One or more parameters supplied were invalid (status: 422)\n\n` +
          `  JsonDataError: data at "slug" An environment with this slug already exists`,
      );
    });
  });
});
