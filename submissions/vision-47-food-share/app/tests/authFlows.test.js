import assert from "node:assert/strict";
import test from "node:test";
import {
  loadUserAccount,
  registerWithEmail,
  signInWithEmail,
  signOutWithEmail,
} from "../src/services/authService.js";
import {
  supabaseAuthOptions,
  supabaseSignupAuthOptions,
} from "../src/lib/supabaseClient.js";

const validRegistration = {
  fullName: "Ayesha Khan",
  email: "  ayesha@example.com ",
  password: "community123",
  phoneNumber: "+92 300 1234567",
  accountRole: "donor",
  city: "Lahore",
};

function createQuery(data, error = null) {
  const result = { data, error };
  const query = {
    select: () => query,
    eq: () => query,
    maybeSingle: async () => result,
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
  };
  return query;
}

test("Supabase Auth persists and refreshes the browser session", () => {
  assert.deepEqual(supabaseAuthOptions, {
    autoRefreshToken: true,
    detectSessionInUrl: true,
    persistSession: true,
  });
});

test("signup clients do not persist or refresh temporary sessions", () => {
  assert.deepEqual(supabaseSignupAuthOptions, {
    autoRefreshToken: false,
    detectSessionInUrl: false,
    persistSession: false,
  });
});

test("sign-in trims the email, returns the authenticated user, and surfaces errors", async () => {
  let credentials;
  const user = { id: "user-1", email: "ayesha@example.com" };
  const client = {
    auth: {
      signInWithPassword: async (value) => {
        credentials = value;
        return { data: { user }, error: null };
      },
    },
  };

  assert.equal(
    await signInWithEmail(
      { email: " ayesha@example.com ", password: "password" },
      client,
    ),
    user,
  );
  assert.deepEqual(credentials, {
    email: "ayesha@example.com",
    password: "password",
  });

  await assert.rejects(
    signInWithEmail(
      { email: "ayesha@example.com", password: "wrong" },
      {
        auth: {
          signInWithPassword: async () => ({
            data: { user: null },
            error: new Error("Invalid login credentials"),
          }),
        },
      },
    ),
    /Invalid login credentials/,
  );
});

test("registration creates only a public role and returns a neutral acknowledgement", async () => {
  let signupPayload;
  const client = {
    auth: {
      signUp: async (payload) => {
        signupPayload = payload;
        return {
          data: {
            user: {
              email: "ayesha@example.com",
              identities: [{ id: "identity-1" }],
            },
            session: null,
          },
          error: null,
        };
      },
    },
  };

  const result = await registerWithEmail(validRegistration, client);
  assert.deepEqual(result, { submitted: true });
  assert.equal(signupPayload.email, "ayesha@example.com");
  assert.equal(signupPayload.options.data.requested_role, "donor");
  assert.equal("admin" in signupPayload.options.data, false);
});

test("existing-email signup responses are indistinguishable from normal submissions", async () => {
  const normalClient = {
    auth: {
      signUp: async () => ({
        data: {
          user: {
            email: "ayesha@example.com",
            identities: [{ id: "identity-1" }],
          },
          session: null,
        },
        error: null,
      }),
    },
  };
  const existingEmailClient = {
    auth: {
      signUp: async () => ({
        data: {
          user: { email: "ayesha@example.com", identities: [] },
          session: null,
        },
        error: null,
      }),
    },
  };

  assert.deepEqual(
    await registerWithEmail(validRegistration, normalClient),
    await registerWithEmail(validRegistration, existingEmailClient),
  );
});

test("duplicate-email Auth errors use the neutral acknowledgement", async () => {
  for (const code of ["email_exists", "user_already_exists"]) {
    const result = await registerWithEmail(validRegistration, {
      auth: {
        signUp: async () => ({
          data: { user: null, session: null },
          error: Object.assign(new Error("A user already exists"), { code }),
        }),
      },
    });

    assert.deepEqual(result, { submitted: true });
  }
});

test("registration still surfaces non-duplicate Auth errors", async () => {
  await assert.rejects(
    registerWithEmail(validRegistration, {
      auth: {
        signUp: async () => ({
          data: { user: null, session: null },
          error: Object.assign(new Error("Password is too weak"), {
            code: "weak_password",
          }),
        }),
      },
    }),
    /Password is too weak/,
  );
});

test("registration rejects admin before making an Auth request", async () => {
  await assert.rejects(
    registerWithEmail(
      { ...validRegistration, accountRole: "admin" },
      { auth: { signUp: () => assert.fail("signup must not be called") } },
    ),
    /Donors and Receivers only/,
  );
});

test("logout clears only the current Supabase session and reports failures", async () => {
  let options;
  await signOutWithEmail({
    auth: {
      signOut: async (value) => {
        options = value;
        return { error: null };
      },
    },
  });
  assert.deepEqual(options, { scope: "local" });

  await assert.rejects(
    signOutWithEmail({
      auth: {
        signOut: async () => ({ error: new Error("Network unavailable") }),
      },
    }),
    /Network unavailable/,
  );
});

test("account roles and profile are loaded from protected database tables", async () => {
  const queriedTables = [];
  const client = {
    from: (table) => {
      queriedTables.push(table);
      return table === "profiles"
        ? createQuery({
            id: "user-1",
            full_name: "Ayesha Khan",
            city: "Lahore",
          })
        : createQuery([{ role: "receiver" }]);
    },
  };

  const account = await loadUserAccount("user-1", client);
  assert.equal(account.profile.full_name, "Ayesha Khan");
  assert.deepEqual(account.roles, ["receiver"]);
  assert.deepEqual(queriedTables.sort(), ["profiles", "user_roles"]);
});

test("account loading fails closed when profile or trusted roles cannot be read", async () => {
  await assert.rejects(
    loadUserAccount("user-1", {
      from: (table) =>
        createQuery(table === "profiles" ? null : [{ role: "donor" }]),
    }),
    /profile is missing/,
  );

  await assert.rejects(
    loadUserAccount("user-1", {
      from: (table) =>
        createQuery(
          table === "profiles" ? { id: "user-1" } : null,
          table === "user_roles" ? new Error("RLS denied") : null,
        ),
    }),
    /RLS denied/,
  );
});
