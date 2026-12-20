import CredentialsProvider from "next-auth/providers/credentials";
import { getDb } from "@/lib/mongodb";
import bcrypt from "bcryptjs";

const SESSION_SYNC_INTERVAL_MS = 5 * 60 * 1000;
const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;
const IS_PRODUCTION = process.env.NODE_ENV === "production";

if (IS_PRODUCTION && (!process.env.NEXTAUTH_SECRET || process.env.NEXTAUTH_SECRET.length < 32)) {
  console.error("[auth] WARNING: NEXTAUTH_SECRET is missing or shorter than 32 characters in production.");
}

export function getAdminEmail() {
  return (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
}

export function isBootstrapAdminEmail(email) {
  const adminEmail = getAdminEmail();
  return Boolean(adminEmail) && typeof email === "string" && email.trim().toLowerCase() === adminEmail;
}

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {},
      async authorize(credentials) {
        if (typeof credentials?.email !== "string" || typeof credentials?.password !== "string") {
          return null;
        }

        const email = credentials.email.trim().toLowerCase();
        const password = credentials.password;
        if (!email || !password || password.length > 128) return null;

        try {
          const db = await getDb();
          const user = await db.collection("users").findOne(
            { email },
            { projection: { name: 1, email: 1, password: 1, role: 1, banned: 1 } }
          );

          if (!user || user.banned || typeof user.password !== "string") return null;

          const passwordMatch = await bcrypt.compare(password, user.password);
          if (!passwordMatch) return null;

          const role = user.role === "admin" || isBootstrapAdminEmail(user.email) ? "admin" : "user";
          return {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            role,
          };
        } catch (error) {
          console.error("[auth] Authorize error:", error);
          return null;
        }
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.name = user.name;
        token.email = user.email;
        token.role = user.role || "user";
        token.revoked = false;
        token.checkedAt = Date.now();
        return token;
      }

      const forceDbSync = trigger === "update";
      if (forceDbSync && typeof session?.name === "string") {
        const nextName = session.name.trim();
        if (nextName.length >= 2 && nextName.length <= 40) {
          token.name = nextName;
        }
      }

      if (token.revoked || typeof token.email !== "string") {
        return token;
      }

      const now = Date.now();
      const isAdminToken = token.role === "admin" || isBootstrapAdminEmail(token.email);
      if (forceDbSync || isAdminToken || !token.checkedAt || now - token.checkedAt >= SESSION_SYNC_INTERVAL_MS) {
        try {
          const db = await getDb();
          const dbUser = await db.collection("users").findOne(
            { email: token.email.trim().toLowerCase() },
            { projection: { name: 1, email: 1, role: 1, banned: 1, passwordUpdatedAt: 1 } }
          );

          const pwUpdatedMs = dbUser?.passwordUpdatedAt
            ? new Date(dbUser.passwordUpdatedAt).getTime()
            : 0;
          const tokenIatMs = typeof token.iat === "number" ? token.iat * 1000 : 0;
          const isPasswordRevoked = pwUpdatedMs > 0 && tokenIatMs > 0 && pwUpdatedMs > tokenIatMs + 1000;

          if (!dbUser || dbUser.banned || isPasswordRevoked) {
            token.revoked = true;
            delete token.id;
            delete token.name;
            delete token.email;
            delete token.role;
          } else {
            if (typeof dbUser.name === "string" && dbUser.name.trim()) {
              token.name = dbUser.name.trim();
            }
            token.role = dbUser.role === "admin" || isBootstrapAdminEmail(dbUser.email) ? "admin" : "user";
            token.checkedAt = now;
          }
        } catch (error) {
          console.error("[auth] JWT sync error:", error);
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (token?.revoked || !token?.email) {
        return null;
      }
      if (session?.user) {
        session.user.id = token.id;
        if (typeof token.name === "string" && token.name.trim()) {
          session.user.name = token.name;
        }
        session.user.role = token.role || "user";
      }
      session.tokenIat = typeof token.iat === "number" ? token.iat : 0;
      return session;
    },
  },

  session: { strategy: "jwt", maxAge: SESSION_MAX_AGE_SECONDS },
  cookies: {
    sessionToken: {
      name: IS_PRODUCTION ? "__Secure-next-auth.session-token" : "next-auth.session-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: IS_PRODUCTION,
      },
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
  pages: { signIn: "/login" },
};