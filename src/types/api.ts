export const api = {
  MONGODB_URI: process.env.MONGODB_URI || "",
  MONGODB_DB_NAME: process.env.MONGODB_DB_NAME || "iqra-hr",
  INITIAL_ADMIN_PASSWORD: process.env.INITIAL_ADMIN_PASSWORD || "",
  PORT: process.env.PORT || "3000",
  HOST: process.env.HOST || "0.0.0.0",
  NODE_ENV: process.env.NODE_ENV || "development",
  IQRA_APP_PATH: process.env.IQRA_APP_PATH || "",
  IQRA_WEB_PATH: process.env.IQRA_WEB_PATH || "",
  IQRA_ELECTRON: process.env.IQRA_ELECTRON || "",
  JWT_SECRET:
    process.env.JWT_SECRET ||
    "iqra-hr-secure-portal-jwt-secret-key-production",
};
