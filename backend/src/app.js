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

// Institues Routes
import instituteAuthRoutes from "./routes/instituteAuth.routes.js";
import instituteDashboardRoutes from "./routes/instituteDashboard.routes.js";
import instituteProfileRoutes from "./routes/instituteProfile.routes.js";
import instituteStaffRoutes from "./routes/instituteStaff.routes.js";
import instituteStudentRoutes from "./routes/instituteStudent.routes.js";
import instituteCourseRoutes from "./routes/instituteCourse.routes.js";
import instituteBatchRoutes from "./routes/instituteBatch.routes.js";
import instituteAttendanceRoutes from "./routes/instituteAttendance.routes.js";
import instituteFeeRoutes from "./routes/instituteFee.routes.js";
import instituteFeePaymentRoutes from "./routes/instituteFeePayment.routes.js";
import institutePaymentGatewayRoutes from "./routes/institutePaymentGateway.routes.js";
import instituteExpenseRoutes from "./routes/instituteExpense.routes.js";
import instituteReportRoutes from "./routes/instituteReport.routes.js";
import instituteNotificationRoutes from "./routes/instituteNotification.routes.js";
import instituteSupportTicketRoutes from "./routes/instituteSupportTicket.routes.js";
import instituteSettingsRoutes from "./routes/instituteSettings.routes.js";
import instituteSubscriptionRoutes from "./routes/instituteSubscription.routes.js";
import instituteSubscriptionPaymentRoutes from "./routes/instituteSubscriptionPayment.routes.js";

import instituteOnlineFeePaymentRoutes from "./routes/instituteOnlineFeePayment.routes.js";
import instituteAdminOnlineFeePaymentRoutes from "./routes/instituteAdminOnlineFeePayment.routes.js";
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
app.use("/api/super-admin/reports", superAdminReportRoutes);
app.use("/api/super-admin/security", superAdminSecurityRoutes);

// Institues Routes
app.use("/api/institute/auth", instituteAuthRoutes);
app.use("/api/institute/dashboard", instituteDashboardRoutes);
app.use("/api/institute/profile", instituteProfileRoutes);
app.use("/api/institute/staff", instituteStaffRoutes);
app.use("/api/institute/students", instituteStudentRoutes);
app.use("/api/institute/courses", instituteCourseRoutes);
app.use("/api/institute/batches", instituteBatchRoutes);
app.use("/api/institute/attendance", instituteAttendanceRoutes);
app.use("/api/institute/fees", instituteFeeRoutes);
app.use("/api/institute/fee-payments", instituteFeePaymentRoutes);
app.use("/api/institute/payment-gateway", institutePaymentGatewayRoutes);
app.use("/api/institute/expenses", instituteExpenseRoutes);
app.use("/api/institute/reports", instituteReportRoutes);
app.use("/api/institute/notifications", instituteNotificationRoutes);
app.use("/api/institute/settings", instituteSettingsRoutes);
app.use("/api/institute/support-tickets", instituteSupportTicketRoutes);
app.use("/api/institute/subscription", instituteSubscriptionRoutes);

app.use(
  "/api/institute/subscription/payment",
  instituteSubscriptionPaymentRoutes,
);

app.use("/api/institute/online-fee-payment", instituteOnlineFeePaymentRoutes);
app.use(
  "/api/institute/admin-online-fee-payment",
  instituteAdminOnlineFeePaymentRoutes,
);


export default app;
