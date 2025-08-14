declare module '@clerk/nextjs' {
  export const SignedIn: React.FC<{ children: React.ReactNode }>;
  export const SignedOut: React.FC<{ children: React.ReactNode }>;
  export const UserButton: React.FC<{ afterSignOutUrl?: string }>;
  export const ClerkProvider: React.FC<{ children: React.ReactNode }>;
  export const SignIn: React.FC<any>;
  export const SignUp: React.FC<any>;
  export const useUser: () => {
    isSignedIn: boolean;
    isLoaded: boolean;
    user: any;
  };
}

declare module '@clerk/nextjs/server' {
  export const auth: () => Promise<{ userId: string | null }>;
  export const clerkMiddleware: () => any;
} 