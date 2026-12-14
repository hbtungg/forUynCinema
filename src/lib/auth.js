import CredentialsProvider from "next-auth/providers/credentials";
import { getDb } from "@/lib/mongodb";
import bcrypt from "bcryptjs";

const DEFAULT_ADMIN_EMAIL = "hb.tungg@gmail.com";
const SESSION_SYNC_INTERVAL_MS = 60 * 1000;
const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

export function getAdminEmail() {
  return (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim().toLowerCase();
}

export function isBootstrapAdminEmail(email) {
  return typeof email === "string" && email.trim().toLowerCase() === getAdminEmail();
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
          const user = await db.collection("users").findOne({ email });

          if (!user || typeof user.password !== "string") return null;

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
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.role = user.role || "user";
        token.revoked = false;
        token.checkedAt = Date.now();
        return token;
      }

      if (token.revoked || typeof token.email !== "string") {
        return token;
      }

      const now = Date.now();
      if (!token.checkedAt || now - token.checkedAt >= SESSION_SYNC_INTERVAL_MS) {
        try {
          const db = await getDb();
          const dbUser = await db.collection("users").findOne(
            { email: token.email.trim().toLowerCase() },
            { projection: { email: 1, role: 1 } }
          );

          if (!dbUser) {
            token.revoked = true;
            delete token.id;
            delete token.email;
            delete token.role;
          } else {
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
        session.user.role = token.role || "user";
      }
      return session;
    },
  },

  session: { strategy: "jwt", maxAge: SESSION_MAX_AGE_SECONDS },
  secret: process.env.NEXTAUTH_SECRET,
  pages: { signIn: "/login" },
};