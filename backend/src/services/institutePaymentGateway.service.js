import crypto from "crypto";

import prisma from "../config/prisma.js";
import  ApiError  from "../lib/ApiError.js";

// --------------------------------------------------
// Encryption Helpers
// --------------------------------------------------

const getEncryptionKey = () => {
  const key = process.env.PAYMENT_ENCRYPTION_KEY;

  if (!key || !/^[0-9a-fA-F]{64}$/.test(key)) {
    throw ApiError.badRequest(
      "PAYMENT_ENCRYPTION_KEY must be a valid 64-character hexadecimal key",
    );
  }

  return Buffer.from(key, "hex");
};

const encryptSecret = (value) => {
  if (!value) return null;

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getEncryptionKey(), iv);

  const encrypted = Buffer.concat([
    cipher.update(value, "utf8"),
    cipher.final(),
  ]);

  const authTag = cipher.getAuthTag();

  return [
    iv.toString("hex"),
    authTag.toString("hex"),
    encrypted.toString("hex"),
  ].join(":");
};

const decryptSecret = (encryptedValue) => {
  if (!encryptedValue) return null;

  const [ivHex, authTagHex, encryptedHex] = encryptedValue.split(":");

  if (!ivHex || !authTagHex || !encryptedHex) {
    throw ApiError.badRequest("Invalid encrypted payment credentials");
  }

  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    Buffer.from(ivHex, "hex"),
  );

  decipher.setAuthTag(Buffer.from(authTagHex, "hex"));

  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(encryptedHex, "hex")),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
};

// --------------------------------------------------
// Safe Response
// Never return encrypted or decrypted secrets.
// --------------------------------------------------

const formatGatewayResponse = (gateway) => {
  if (!gateway) return null;

  return {
    id: gateway.id,
    provider: gateway.provider,
    keyId: gateway.keyId,
    isTestMode: gateway.isTestMode,
    isActive: gateway.isActive,
    hasSecret: Boolean(gateway.keySecretEncrypted),
    hasWebhookSecret: Boolean(gateway.webhookSecretEncrypted),
    createdAt: gateway.createdAt,
    updatedAt: gateway.updatedAt,
  };
};

// --------------------------------------------------
// Validate Razorpay Credentials
// --------------------------------------------------

const validateRazorpayCredentials = ({ keyId, keySecret, isTestMode }) => {
  if (keyId !== undefined) {
    if (typeof keyId !== "string" || !keyId.trim()) {
      throw ApiError.badRequest("Razorpay Key ID is required");
    }

    const expectedPrefix = isTestMode ? "rzp_test_" : "rzp_live_";

    if (!keyId.trim().startsWith(expectedPrefix)) {
      throw ApiError.badRequest(`Key ID must start with ${expectedPrefix}`);
    }
  }

  if (
    keySecret !== undefined &&
    (typeof keySecret !== "string" || keySecret.trim().length < 8)
  ) {
    throw ApiError.badRequest("Invalid Razorpay Key Secret");
  }
};

// --------------------------------------------------
// 1. Get Gateway Configuration
// --------------------------------------------------

export const getInstitutePaymentGatewayService = async (instituteId) => {
  const gateway = await prisma.paymentGateway.findUnique({
    where: {
      instituteId,
    },
  });

  return formatGatewayResponse(gateway);
};

// --------------------------------------------------
// 2. Create / Update Razorpay Configuration
// --------------------------------------------------

export const saveInstitutePaymentGatewayService = async (
  instituteId,
  data,
  userId,
) => {
  const { keyId, keySecret, webhookSecret, isTestMode = true } = data;

  if (typeof isTestMode !== "boolean") {
    throw ApiError.badRequest("isTestMode must be true or false");
  }

  const existingGateway = await prisma.paymentGateway.findUnique({
    where: {
      instituteId,
    },
  });

  if (!existingGateway && !keySecret) {
    throw ApiError.badRequest(
      "Razorpay Key Secret is required for initial configuration",
    );
  }

  const finalKeyId = keyId?.trim() || existingGateway?.keyId;

  if (!finalKeyId) {
    throw ApiError.badRequest("Razorpay Key ID is required");
  }

  if (existingGateway && finalKeyId !== existingGateway.keyId && !keySecret?.trim()) {
    throw ApiError.badRequest("Enter the matching Key Secret when changing the Key ID");
  }

  validateRazorpayCredentials({
    keyId: finalKeyId,
    keySecret,
    isTestMode,
  });

  const encryptedKeySecret = keySecret?.trim()
    ? encryptSecret(keySecret.trim())
    : existingGateway?.keySecretEncrypted;

  const encryptedWebhookSecret =
    webhookSecret !== undefined
      ? webhookSecret.trim()
        ? encryptSecret(webhookSecret.trim())
        : null
      : existingGateway?.webhookSecretEncrypted || null;

  const result = await prisma.$transaction(async (tx) => {
    const gateway = await tx.paymentGateway.upsert({
      where: {
        instituteId,
      },
      create: {
        instituteId,
        provider: "RAZORPAY",
        keyId: finalKeyId,
        keySecretEncrypted: encryptedKeySecret,
        webhookSecretEncrypted: encryptedWebhookSecret,
        isTestMode,
        isActive: false,
      },
      update: {
        keyId: finalKeyId,
        keySecretEncrypted: encryptedKeySecret,
        webhookSecretEncrypted: encryptedWebhookSecret,
        isTestMode,
        ...(finalKeyId !== existingGateway?.keyId || keySecret?.trim()
          ? { isActive: false }
          : {}),
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "INSTITUTE_USER",
        instituteId,
        action: existingGateway
          ? "PAYMENT_GATEWAY_UPDATED"
          : "PAYMENT_GATEWAY_CONFIGURED",
        entityType: "PAYMENT_GATEWAY",
        entityId: gateway.id,
        description: "Institute Razorpay configuration saved",
      },
    });

    return gateway;
  });

  return formatGatewayResponse(result);
};

// --------------------------------------------------
// 3. Activate / Deactivate Gateway
// --------------------------------------------------

export const updateInstitutePaymentGatewayStatusService = async (
  instituteId,
  isActive,
) => {
  if (typeof isActive !== "boolean") {
    throw ApiError.badRequest("isActive must be true or false");
  }

  const existingGateway = await prisma.paymentGateway.findUnique({
    where: {
      instituteId,
    },
  });

  if (!existingGateway) {
    throw ApiError.notFound(
      "Please configure Razorpay before activating the gateway",
    );
  }

  if (isActive && !existingGateway.keySecretEncrypted) {
    throw ApiError.badRequest("Razorpay credentials are incomplete");
  }

  const result = await prisma.$transaction(async (tx) => {
    const gateway = await tx.paymentGateway.update({
      where: {
        instituteId,
      },
      data: {
        isActive,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "INSTITUTE_USER",
        instituteId,
        action: isActive
          ? "PAYMENT_GATEWAY_ACTIVATED"
          : "PAYMENT_GATEWAY_DEACTIVATED",
        entityType: "PAYMENT_GATEWAY",
        entityId: gateway.id,
        description: `Institute Razorpay gateway ${
          isActive ? "activated" : "deactivated"
        }`,
      },
    });

    return gateway;
  });

  return formatGatewayResponse(result);
};

// --------------------------------------------------
// 4. Internal Service: Get Decrypted Credentials
// Use only inside backend payment processing services.
// Never expose this function through an API controller.
// --------------------------------------------------

export const getInstituteRazorpayCredentialsService = async (instituteId) => {
  const gateway = await prisma.paymentGateway.findUnique({
    where: {
      instituteId,
    },
  });

  if (!gateway) {
    throw ApiError.badRequest("Institute Razorpay gateway is not configured. Add your Razorpay keys in Settings > Fees.");
  }

  if (!gateway.isActive) {
    throw ApiError.badRequest("Institute Razorpay gateway is not active. Activate it in Settings > Fees.");
  }

  if (!gateway.keyId || !gateway.keySecretEncrypted) {
    throw ApiError.badRequest("Institute Razorpay credentials are incomplete");
  }

  return {
    keyId: gateway.keyId,
    keySecret: decryptSecret(gateway.keySecretEncrypted),
    webhookSecret: gateway.webhookSecretEncrypted
      ? decryptSecret(gateway.webhookSecretEncrypted)
      : null,
    isTestMode: gateway.isTestMode,
  };
};
