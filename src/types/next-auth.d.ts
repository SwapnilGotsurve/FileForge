import type { DefaultSession } from "next-auth";
import type { UserRole } from "@/lib/auth/users";

declare module "next-auth" {
  interface User {
    role: UserRole;
    emailVerified: Date | null;
    sessionVersion: number;
    mfaVerified?: boolean;
  }

  interface Session {
    user: {
      id: string;
      role: UserRole;
      isEmailVerified: boolean;
      sessionVersion: number;
      mfaVerified: boolean;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: UserRole;
    isEmailVerified?: boolean;
    sessionVersion?: number;
    mfaVerified?: boolean;
  }
}
