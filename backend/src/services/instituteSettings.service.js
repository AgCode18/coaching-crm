import prisma from "../config/prisma.js";

const DEFAULT_SETTINGS = {
  timezone: "Asia/Kolkata",
  currency: "INR",
  dateFormat: "DD-MM-YYYY",
  timeFormat: "12H",
  weekStartsOn: "MONDAY",

  allowBackdatedAttendance: false,
  requireAttendanceRemarks: false,

  allowPartialPayments: true,
  sendFeeReminders: true,
  reminderDaysBefore: 3,

  inAppNotifications: true,
  emailNotifications: false,
  smsNotifications: false,
};

const SETTINGS_FIELDS = {
  general: ["timezone", "currency", "dateFormat", "timeFormat", "weekStartsOn"],

  attendance: ["allowBackdatedAttendance", "requireAttendanceRemarks"],

  fees: ["allowPartialPayments", "sendFeeReminders", "reminderDaysBefore"],

  notifications: [
    "inAppNotifications",
    "emailNotifications",
    "smsNotifications",
  ],
};

const VALID_VALUES = {
  dateFormat: ["DD-MM-YYYY", "MM-DD-YYYY", "YYYY-MM-DD"],
  timeFormat: ["12H", "24H"],
  weekStartsOn: ["MONDAY", "SUNDAY", "SATURDAY"],
};

const getAllowedData = (data, fields) => {
  const result = {};

  for (const field of fields) {
    if (Object.prototype.hasOwnProperty.call(data, field)) {
      result[field] = data[field];
    }
  }

  return result;
};

const validateSettings = (data) => {
  for (const [field, allowedValues] of Object.entries(VALID_VALUES)) {
    if (data[field] !== undefined && !allowedValues.includes(data[field])) {
      throw new Error(`Invalid ${field} value.`);
    }
  }

  const booleanFields = [
    "allowBackdatedAttendance",
    "requireAttendanceRemarks",
    "allowPartialPayments",
    "sendFeeReminders",
    "inAppNotifications",
    "emailNotifications",
    "smsNotifications",
  ];

  for (const field of booleanFields) {
    if (data[field] !== undefined && typeof data[field] !== "boolean") {
      throw new Error(`${field} must be a boolean value.`);
    }
  }

  if (data.reminderDaysBefore !== undefined) {
    const days = Number(data.reminderDaysBefore);

    if (!Number.isInteger(days) || days < 0 || days > 30) {
      throw new Error("Reminder days must be between 0 and 30.");
    }

    data.reminderDaysBefore = days;
  }

  if (
    data.timezone !== undefined &&
    (typeof data.timezone !== "string" || !data.timezone.trim())
  ) {
    throw new Error("Valid timezone is required.");
  }

  if (
    data.currency !== undefined &&
    (typeof data.currency !== "string" || !/^[A-Z]{3}$/.test(data.currency))
  ) {
    throw new Error("Currency must be a valid 3-letter code.");
  }
};

export const initializeInstituteSettingsService = async (instituteId) => {
  const institute = await prisma.institute.findUnique({
    where: { id: Number(instituteId) },
    select: { id: true },
  });

  if (!institute) {
    throw new Error("Institute not found.");
  }

  return prisma.instituteSetting.upsert({
    where: {
      instituteId: Number(instituteId),
    },
    create: {
      instituteId: Number(instituteId),
      ...DEFAULT_SETTINGS,
    },
    update: {},
  });
};

export const getInstituteSettingsService = async (instituteId) => {
  return initializeInstituteSettingsService(instituteId);
};

export const updateInstituteSettingsService = async (
  instituteId,
  data,
  section,
  userId,
) => {
  const numericInstituteId = Number(instituteId);

  const allowedSections = Object.keys(SETTINGS_FIELDS);

  if (!allowedSections.includes(section)) {
    throw new Error("Invalid settings section.");
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Invalid settings data.");
  }

  const allowedFields = SETTINGS_FIELDS[section];
  const updateData = getAllowedData(data, allowedFields);

  if (Object.keys(updateData).length === 0) {
    throw new Error("No valid settings fields provided.");
  }

  validateSettings(updateData);

  await initializeInstituteSettingsService(numericInstituteId);

  const updatedSettings = await prisma.$transaction(async (tx) => {
    const settings = await tx.instituteSetting.update({
      where: {
        instituteId: numericInstituteId,
      },
      data: updateData,
    });

    await tx.auditLog.create({
      data: {
        actorType: "INSTITUTE_USER",
        instituteId: numericInstituteId,
        action: "INSTITUTE_SETTINGS_UPDATED",
        entityType: "InstituteSetting",
        entityId: String(settings.id),
        description: `${section} settings updated`,
      },
    });

    return settings;
  });

  return updatedSettings;
};

export const resetInstituteSettingsService = async (
  instituteId,
  section,
  userId,
) => {
  const numericInstituteId = Number(instituteId);

  if (!SETTINGS_FIELDS[section]) {
    throw new Error("Invalid settings section.");
  }

  await initializeInstituteSettingsService(numericInstituteId);

  const resetData = {};

  for (const field of SETTINGS_FIELDS[section]) {
    resetData[field] = DEFAULT_SETTINGS[field];
  }

  return prisma.$transaction(async (tx) => {
    const settings = await tx.instituteSetting.update({
      where: {
        instituteId: numericInstituteId,
      },
      data: resetData,
    });

    await tx.auditLog.create({
      data: {
        actorType: "INSTITUTE_USER",
        instituteId: numericInstituteId,
        action: "INSTITUTE_SETTINGS_RESET",
        entityType: "InstituteSetting",
        entityId: String(settings.id),
        description: `${section} settings restored to defaults`,
      },
    });

    return settings;
  });
};
