import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function createSuperAdmin() {
  try {
    const name = process.env.SUPER_ADMIN_NAME?.trim();
    const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.SUPER_ADMIN_PASSWORD;

    // Validate environment variables
    if (!name || !email || !password) {
      throw new Error(
        "SUPER_ADMIN_NAME, SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD are required.",
      );
    }

    // Check existing Super Admin
    const existingAdmin = await prisma.superAdmin.findUnique({
      where: { email },
    });

    if (existingAdmin) {
      console.log("Super Admin already exists!");
      console.log("Email:", email);
      return;
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create Super Admin
    const superAdmin = await prisma.superAdmin.create({
      data: {
        name,
        email,
        password: hashedPassword,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
      },
    });

    console.log("Super Admin created successfully!");
    console.log(superAdmin);
    console.log("Password stored securely as a bcrypt hash.");
  } catch (error) {
    console.error("Super Admin creation failed:");
    console.error(error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

createSuperAdmin();
