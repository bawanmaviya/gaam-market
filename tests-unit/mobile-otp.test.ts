import assert from "node:assert/strict";
import { test } from "node:test";
import { indianMobile, verifyMobileCode } from "../src/server/mobile-otp";

test("Indian mobile forms use the same international identifier", () => {
  for (const value of ["9876543210", "91 9876543210", "+91 (98765) 43210"]) {
    assert.equal(indianMobile(value), "919876543210");
  }
  for (const value of ["", "1234567890", "+1 2025550100", "98765abcde"]) {
    assert.throws(() => indianMobile(value));
  }
});

test("malformed verification codes are rejected before contacting MSG91", async () => {
  assert.equal(await verifyMobileCode("9876543210", "00000"), false);
  assert.equal(await verifyMobileCode("9876543210", "abcdef"), false);
});
