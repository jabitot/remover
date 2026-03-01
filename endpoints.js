/**
 * API Endpoint Definitions
 * Centralized location for all API endpoints
 */

// Get these from environment variables or configuration
// You'll need to update these with your actual deployment URLs
const WEB_APP_URL = "https://gpt-watermark-remover.com";
const SUPABASE_URL = "https://bqjklvkgqafwsoxujtjx.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJxamtsdmtncWFmd3NveHVqdGp4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDkwNTQ2MzYsImV4cCI6MjA2NDYzMDYzNn0.x_rZafJnNu1a_vovrAbEXSzQSUQ9b_E_4qShKAhHkls";

export const ENDPOINTS = {
  // Web app endpoints
  WEB_APP_URL,
  EXTENSION_AUTH: `${WEB_APP_URL}/extension-auth`,
  EXTENSION_CALLBACK: `${WEB_APP_URL}/auth/extension-callback`,

  // Supabase endpoints
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  EXTENSION_VERIFY: `${SUPABASE_URL}/functions/v1/extension-verify`,
  REFRESH_TOKEN: `${SUPABASE_URL}/auth/v1/token`,
};

// API request helper
export function getAuthHeaders(accessToken) {
  return {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
    apikey: SUPABASE_ANON_KEY,
  };
}
