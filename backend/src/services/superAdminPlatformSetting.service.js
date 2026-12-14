import prisma from "../config/prisma.js";

const DEFAULT_SETTINGS = [
  {
    key: "platform_name",
    value: "Coaching CRM",
    category: "GENERAL",
    description: "Name of the platform",
    isPublic: true,
  },
  {
    key: "platform_logo_url",
    value: "",
    category: "GENERAL",
    description: "Platform logo URL",
    isPublic: true,
  },
  {
    key: "support_email",
    value: "support@example.com",
    category: "GENERAL",
    description: "Platform support email",
    isPublic: true,
  },
  {
    key: "support_phone",
    value: "",
    category: "GENERAL",
    description: "Platform support phone number",
    isPublic: true,
  },
  {
    key: "timezone",
    value: "Asia/Kolkata",
    category: "GENERAL",
    description: "Default platform timezone",
    isPublic: true,
  },
  {
    key: "currency",
    value: "INR",
    category: "GENERAL",
    description: "Default platform currency",
    isPublic: true,
  },
  {
    key: "maintenance_mode",
    value: "false",
    category: "MAINTENANCE",
    description: "Enable or disable platform maintenance mode",
    isPublic: true,
  },
  {
    key: "maintenance_message",
    value:
      "We are currently performing scheduled maintenance. Please try again later.",
    category: "MAINTENANCE",
    description: "Message displayed during maintenance",
    isPublic: true,
  },
  {
    key: "max_login_attempts",
    value: "5",
    category: "SECURITY",
    description: "Maximum allowed failed login attempts",
    isPublic: false,
  },
  {
    key: "session_duration_minutes",
    value: "60",
    category: "SECURITY",
    description: "Platform session duration in minutes",
    isPublic: false,
  },
  {
    key: "min_password_length",
    value: "8",
    category: "SECURITY",
    description: "Minimum password length",
    isPublic: false,
  },
];

const ALLOWED_CATEGORIES = ["GENERAL", "MAINTENANCE", "SECURITY"];

const BOOLEAN_SETTINGS = ["maintenance_mode"];

const NUMERIC_SETTINGS = [
  "max_login_attempts",
  "session_duration_minutes",
  "min_password_length",
];

const validateSettingValue = (key, value) => {
  if (value === undefined || value === null) {
    throw new Error("Setting value is required.");
  }

  const stringValue = String(value).trim();

  if (BOOLEAN_SETTINGS.includes(key)) {
    if (!["true", "false"].includes(stringValue.toLowerCase())) {
      throw new Error(`${key} must be true or false.`);
    }

    return stringValue.toLowerCase();
  }

  if (NUMERIC_SETTINGS.includes(key)) {
    const numberValue = Number(stringValue);

    if (!Number.isInteger(numberValue) || numberValue <= 0) {
      throw new Error(`${key} must be a positive integer.`);
    }

    if (key === "max_login_attempts" && numberValue > 20) {
      throw new Error("Maximum login attempts cannot exceed 20.");
    }

    if (key === "session_duration_minutes" && numberValue > 1440) {
      throw new Error("Session duration cannot exceed 1440 minutes.");
    }

    if (key === "min_password_length" && numberValue > 128) {
      throw new Error("Minimum password length cannot exceed 128.");
    }

    return String(numberValue);
  }

  if (stringValue.length > 10000) {
    throw new Error("Setting value is too long.");
  }

  return stringValue;
};

// Create default settings if they do not exist
export const initializePlatformSettingsService = async () => {
  await prisma.$transaction(
    DEFAULT_SETTINGS.map((setting) =>
      prisma.platformSetting.upsert({
        where: { key: setting.key },
        update: {},
        create: setting,
      }),
    ),
  );

  return true;
};

// Get all settings
export const getAllPlatformSettingsService = async (query = {}) => {
  await initializePlatformSettingsService();

  const where = {};

  if (query.category) {
    const category = String(query.category).toUpperCase();

    if (!ALLOWED_CATEGORIES.includes(category)) {
      throw new Error("Invalid settings category.");
    }

    where.category = category;
  }

  const settings = await prisma.platformSetting.findMany({
    where,
    orderBy: [{ category: "asc" }, { key: "asc" }],
  });

  return settings;
};

// Get settings by category
export const getPlatformSettingsByCategoryService = async (category) => {
  const normalizedCategory = String(category || "").toUpperCase();

  if (!ALLOWED_CATEGORIES.includes(normalizedCategory)) {
    throw new Error("Invalid settings category.");
  }

  return getAllPlatformSettingsService({
    category: normalizedCategory,
  });
};

// Update a setting
export const updatePlatformSettingService = async (
  key,
  value,
  superAdminId,
) => {
  await initializePlatformSettingsService();

  const normalizedKey = String(key || "").trim();

  const existingSetting = await prisma.platformSetting.findUnique({
    where: { key: normalizedKey },
  });

  if (!existingSetting) {
    throw new Error("Platform setting not found.");
  }

  const normalizedValue = validateSettingValue(normalizedKey, value);

  const [updatedSetting] = await prisma.$transaction([
    prisma.platformSetting.update({
      where: { key: normalizedKey },
      data: {
        value: normalizedValue,
        updatedById: Number(superAdminId),
      },
    }),

    prisma.auditLog.create({
      data: {
        actorType: "SUPER_ADMIN",
        superAdminId: Number(superAdminId),
        action: "PLATFORM_SETTING_UPDATED",
        entityType: "PlatformSetting",
        entityId: normalizedKey,
        description: `Platform setting "${normalizedKey}" was updated.`,
      },
    }),
  ]);

  return updatedSetting;
};

// Get public settings only
export const getPublicPlatformSettingsService = async () => {
  await initializePlatformSettingsService();

  const settings = await prisma.platformSetting.findMany({
    where: {
      isPublic: true,
    },
    select: {
      key: true,
      value: true,
      category: true,
    },
  });

  return Object.fromEntries(
    settings.map((setting) => [setting.key, setting.value]),
  );
};

// Get maintenance mode status
export const getMaintenanceModeService = async () => {
  await initializePlatformSettingsService();

  const [mode, message] = await Promise.all([
    prisma.platformSetting.findUnique({
      where: { key: "maintenance_mode" },
      select: { value: true },
    }),
    prisma.platformSetting.findUnique({
      where: { key: "maintenance_message" },
      select: { value: true },
    }),
  ]);

  return {
    enabled: mode?.value === "true",
    message: message?.value || "Platform is under maintenance.",
  };
};

// Update maintenance mode
export const updateMaintenanceModeService = async (
  enabled,
  message,
  superAdminId,
) => {
  if (typeof enabled !== "boolean") {
    throw new Error("Maintenance mode must be a boolean.");
  }

  await initializePlatformSettingsService();

  const updates = [
    prisma.platformSetting.update({
      where: { key: "maintenance_mode" },
      data: {
        value: String(enabled),
        updatedById: Number(superAdminId),
      },
    }),
  ];

  if (message !== undefined) {
    updates.push(
      prisma.platformSetting.update({
        where: { key: "maintenance_message" },
        data: {
          value: validateSettingValue("maintenance_message", message),
          updatedById: Number(superAdminId),
        },
      }),
    );
  }

  updates.push(
    prisma.auditLog.create({
      data: {
        actorType: "SUPER_ADMIN",
        superAdminId: Number(superAdminId),
        action: enabled
          ? "MAINTENANCE_MODE_ENABLED"
          : "MAINTENANCE_MODE_DISABLED",
        entityType: "PlatformSetting",
        entityId: "maintenance_mode",
        description: `Platform maintenance mode was ${enabled ? "enabled" : "disabled"}.`,
      },
    }),
  );

  await prisma.$transaction(updates);

  return getMaintenanceModeService();
};
