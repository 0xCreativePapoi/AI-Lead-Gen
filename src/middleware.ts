import { clerkMiddleware } from "@clerk/nextjs/server";

export default clerkMiddleware();

export const config = {
  matcher: [
    "/analytics(.*)",
    "/leads(.*)", 
    "/templates(.*)",
    "/create-magnet(.*)",
    "/api/user(.*)",
    "/api/templates(.*)",
  ],
};