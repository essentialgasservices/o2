import assert from "node:assert/strict";
import test from "node:test";
import { sharePayload } from "./share";

test("sharePayload builds link-only and summary payloads cleanly", () => {
  const plain = sharePayload("O₂", "https://o2.diyvolt-egs.workers.dev");
  assert.equal(plain.copyText, "https://o2.diyvolt-egs.workers.dev");
  assert.equal(plain.data.text, undefined);

  const withSummary = sharePayload("O₂", "https://o2.diyvolt-egs.workers.dev", "Gas: 85% loaded");
  assert.equal(withSummary.copyText, "Gas: 85% loaded\n\nhttps://o2.diyvolt-egs.workers.dev");
  assert.equal(withSummary.data.text, "Gas: 85% loaded");
});
