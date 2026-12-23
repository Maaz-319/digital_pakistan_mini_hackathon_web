import test from "node:test";
import assert from "node:assert/strict";
import { registerWithEmail } from "../src/services/authService.js";
import { validateLogin, validateRegistration } from "../src/utils/authValidation.js";

const validRegistration = {
  fullName: "Ayesha Khan",
  email: "ayesha@example.com",
  password: "community123",
  phoneNumber: "+92 300 1234567",
  accountRole: "donor",
  city: "Lahore",
  acceptedTerms: true,
};

test("accepts valid login credentials", () => {
  assert.deepEqual(
    validateLogin({ email: "person@example.com", password: "password" }),
    {},
  );
});

test("requires valid login email and a password", () => {
  assert.deepEqual(validateLogin({ email: "not-an-email", password: "" }), {
    email: "Enter a valid email address.",
    password: "Enter your password.",
  });
});

test("accepts a complete donor registration", () => {
  assert.deepEqual(validateRegistration(validRegistration), {});
});

test("accepts a complete receiver registration", () => {
  assert.deepEqual(
    validateRegistration({ ...validRegistration, accountRole: "receiver" }),
    {},
  );
});

test("rejects admin and other unlisted registration roles", () => {
  const errors = validateRegistration({
    ...validRegistration,
    accountRole: "admin",
  });

  assert.equal(errors.accountRole, "Choose Donor or Receiver.");
});

test("auth service refuses public admin registration", async () => {
  await assert.rejects(
    registerWithEmail({ accountRole: "admin" }),
    /Public registration is available for Donors and Receivers only/,
  );
});

test("requires valid contact details and community-guideline acceptance", () => {
  const errors = validateRegistration({
    ...validRegistration,
    fullName: " ",
    email: "bad-address",
    password: "short",
    phoneNumber: "x",
    city: "",
    acceptedTerms: false,
  });

  assert.deepEqual(Object.keys(errors).sort(), [
    "acceptedTerms",
    "city",
    "email",
    "fullName",
    "password",
    "phoneNumber",
  ]);
});
