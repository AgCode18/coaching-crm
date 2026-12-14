import express from "express";
import cors from "cors";
import superAdminAuthRoutes from "./routes/superAdminAuth.routes.js";
import superAdminInstituteRoutes from "./routes/superAdminInstitute.routes.js";
import superAdminPlanRoutes from "./routes/superAdminPlan.routes.js";
import superAdminSubscriptionRoutes from "./routes/superAdminSubscription.routes.js";
import superAdminSubscriptionPaymentRoutes from "./routes/superAdminSubscriptionPayment.routes.js";
import superAdminDashboardRoutes from "./routes/superAdminDashboard.routes.js";
import superAdminAuditLogRoutes from "./routes/superAdminAuditLog.routes.js";
import superAdminPlatformSettingRoutes from "./routes/superAdminPlatformSetting.routes.js";
import platformPublicRoutes from "./routes/platformPublic.routes.js";
import superAdminProfileRoutes from "./routes/superAdminProfile.routes.js";
import superAdminNotificationRoutes from "./routes/superAdminNotification.routes.js";
import superAdminSupportTicketRoutes from "./routes/superAdminSupportTicket.routes.js";
import superAdminReportRoutes from "./routes/superAdminReport.routes.js";
import superAdminSecurityRoutes from "./routes/superAdminSecurity.routes.js";






const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Coaching CRM SaaS API is running",
  });
});

// Routes
app.use("/api/super-admin/auth", superAdminAuthRoutes);
app.use("/api/super-admin/institutes", superAdminInstituteRoutes);
app.use("/api/super-admin/plans", superAdminPlanRoutes);
app.use("/api/super-admin/subscriptions", superAdminSubscriptionRoutes);
app.use(
  "/api/super-admin/subscription-payments",
  superAdminSubscriptionPaymentRoutes,
);
app.use("/api/super-admin/dashboard", superAdminDashboardRoutes);
app.use("/api/super-admin/audit-logs", superAdminAuditLogRoutes);
app.use("/api/super-admin/platform-settings", superAdminPlatformSettingRoutes);
app.use("/api/public/platform", platformPublicRoutes);
app.use("/api/super-admin/profile", superAdminProfileRoutes);
app.use("/api/super-admin/notifications", superAdminNotificationRoutes);
app.use("/api/super-admin/support-tickets", superAdminSupportTicketRoutes);
app.use(
  "/api/super-admin/reports",
  superAdminReportRoutes
);
app.use("/api/super-admin/security", superAdminSecurityRoutes);

export default app;
