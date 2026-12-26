import type { DefaultSession } from "next-auth";
import type { UserRole } from "@/lib/auth/users";

declare module "next-auth" {
  interface User {
    role: UserRole;
    sessionVersion: number;
    mfaVerified?: boolean;
  }

  interface Session {
    user: {
      id: string;
      role: UserRole;
      sessionVersion: number;
      mfaVerified: boolean;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: UserRole;
    sessionVersion?: number;
    mfaVerified?: boolean;
  }
}
