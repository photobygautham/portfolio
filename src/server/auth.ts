import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import { getServerEnv } from "@/env";

export const { handlers, auth, signIn, signOut } = NextAuth(() => {
  const env = getServerEnv();

  return {
    secret: env.AUTH_SECRET,
    trustHost: true,
    session: {
      strategy: "jwt",
    },
    pages: {
      signIn: "/admin/login",
      error: "/admin/login",
    },
    providers: [
      GitHub({
        clientId: env.AUTH_GITHUB_ID,
        clientSecret: env.AUTH_GITHUB_SECRET,
      }),
    ],
    callbacks: {
      async signIn({ user }) {
        const email = user.email?.trim().toLowerCase();
        const adminEmail = env.ADMIN_EMAIL.trim().toLowerCase();
        if (!email || !adminEmail || email !== adminEmail) {
          return false;
        }
        return true;
      },
      async jwt({ token, user }) {
        if (user?.email) {
          token.email = user.email.trim().toLowerCase();
        }
        return token;
      },
      async session({ session, token }) {
        if (session.user && typeof token.email === "string") {
          session.user.email = token.email;
        }
        return session;
      },
    },
  };
});

