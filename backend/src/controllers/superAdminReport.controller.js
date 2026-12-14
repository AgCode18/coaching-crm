
import {
  getPlatformOverviewReportService,
  getInstituteReportService,
  getSubscriptionReportService,
  getPaymentReportService,
  getUserReportService,
  getAuditLogReportService,
  getReportExportDataService,
} from "../services/superAdminReport.service.js";

const handleError = (res, error) => {
  console.error("Super Admin Report Error:", error);

  if (
    error.message.startsWith("Invalid") ||
    error.message.includes("cannot be later")
  ) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  return res.status(500).json({
    success: false,
    message: "Something went wrong while generating the report.",
  });
};

// Convert values into CSV-safe cells
const escapeCsvCell = (value) => {
  if (value === null || value === undefined) {
    return '""';
  }

  let text = value instanceof Date
    ? value.toISOString()
    : typeof value === "object"
      ? JSON.stringify(value)
      : String(value);

  // Prevent spreadsheet formula injection
  if (/^[\s]*[=+\-@]/.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replace(/"/g, '""')}"`;
};

const generateCsv = (headers, rows) => {
  const csvRows = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) =>
      headers.map((header) => escapeCsvCell(row[header])).join(",")
    ),
  ];

  // UTF-8 BOM helps Excel display text correctly
  return "\uFEFF" + csvRows.join("\r\n");
};

const formatExportRows = (type, records) => {
  switch (type) {
    case "institutes":
      return records.map((item) => ({
        ID: item.id,
        "Institute Name": item.name,
        "Institute Code": item.instituteCode,
        Email: item.email,
        Phone: item.phone,
        City: item.city,
        State: item.state,
        Status: item.status,
        "Total Users": item._count.users,
        "Total Subscriptions": item._count.subscriptions,
        "Created At": item.createdAt,
      }));

    case "subscriptions":
      return records.map((item) => ({
        ID: item.id,
        "Institute Name": item.institute.name,
        "Institute Code": item.institute.instituteCode,
        Plan: item.plan.name,
        Amount: item.amount,
        Status: item.status,
        "Start Date": item.startDate,
        "End Date": item.endDate,
        "Auto Renew": item.autoRenew,
        "Payment Count": item._count.payments,
        "Created At": item.createdAt,
      }));

    case "payments":
      return records.map((item) => ({
        ID: item.id,
        "Institute Name": item.institute.name,
        "Institute Code": item.institute.instituteCode,
        "Subscription ID": item.subscriptionId,
        Plan: item.subscription.plan.name,
        Amount: item.amount,
        Currency: item.currency,
        Status: item.status,
        Provider: item.provider,
        "Order ID": item.orderId,
        "Payment ID": item.paymentId,
        "Transaction ID": item.transactionId,
        "Paid At": item.paidAt,
        "Created At": item.createdAt,
      }));

    case "users":
      return records.map((item) => ({
        "Institute Name": item.institute?.name,
        "Institute Code": item.institute?.instituteCode,
        Role: item.role,
        "Total Users": item.totalUsers,
      }));

    case "audit-logs":
      return records.map((item) => ({
        ID: item.id,
        "Actor Type": item.actorType,
        "Super Admin": item.superAdmin?.name,
        Institute: item.institute?.name,
        Action: item.action,
        "Entity Type": item.entityType,
        "Entity ID": item.entityId,
        Description: item.description,
        "IP Address": item.ipAddress,
        "Created At": item.createdAt,
      }));

    default:
      throw new Error("Invalid report type.");
  }
};

// GET /api/super-admin/reports/overview
export const getPlatformOverviewReport = async (req, res) => {
  try {
    const report = await getPlatformOverviewReportService(req.query);

    return res.status(200).json({
      success: true,
      message: "Platform overview report generated successfully.",
      data: report,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET /api/super-admin/reports/institutes
export const getInstituteReport = async (req, res) => {
  try {
    const report = await getInstituteReportService(req.query);

    return res.status(200).json({
      success: true,
      message: "Institute report generated successfully.",
      data: report.data,
      pagination: report.pagination,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET /api/super-admin/reports/subscriptions
export const getSubscriptionReport = async (req, res) => {
  try {
    const report = await getSubscriptionReportService(req.query);

    return res.status(200).json({
      success: true,
      message: "Subscription report generated successfully.",
      data: report.data,
      pagination: report.pagination,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET /api/super-admin/reports/payments
export const getPaymentReport = async (req, res) => {
  try {
    const report = await getPaymentReportService(req.query);

    return res.status(200).json({
      success: true,
      message: "Payment report generated successfully.",
      data: report.data,
      summary: report.summary,
      pagination: report.pagination,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET /api/super-admin/reports/users
export const getUserReport = async (req, res) => {
  try {
    const report = await getUserReportService(req.query);

    return res.status(200).json({
      success: true,
      message: "User report generated successfully.",
      data: report.data,
      summary: report.summary,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET /api/super-admin/reports/audit-logs
export const getAuditLogReport = async (req, res) => {
  try {
    const report = await getAuditLogReportService(req.query);

    return res.status(200).json({
      success: true,
      message: "Audit log report generated successfully.",
      data: report.data,
      pagination: report.pagination,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET /api/super-admin/reports/export/:type
export const exportReportCsv = async (req, res) => {
  try {
    const { type } = req.params;

    const records = await getReportExportDataService(type, req.query);
    const rows = formatExportRows(type, records);

    const headers = rows.length
      ? Object.keys(rows[0])
      : {
          institutes: [
            "ID", "Institute Name", "Institute Code", "Email",
            "Phone", "City", "State", "Status", "Total Users",
            "Total Subscriptions", "Created At",
          ],
          subscriptions: [
            "ID", "Institute Name", "Institute Code", "Plan",
            "Amount", "Status", "Start Date", "End Date",
            "Auto Renew", "Payment Count", "Created At",
          ],
          payments: [
            "ID", "Institute Name", "Institute Code",
            "Subscription ID", "Plan", "Amount", "Currency",
            "Status", "Provider", "Order ID", "Payment ID",
            "Transaction ID", "Paid At", "Created At",
          ],
          users: [
            "Institute Name", "Institute Code", "Role", "Total Users",
          ],
          "audit-logs": [
            "ID", "Actor Type", "Super Admin", "Institute",
            "Action", "Entity Type", "Entity ID", "Description",
            "IP Address", "Created At",
          ],
        }[type];

    const csv = generateCsv(headers, rows);

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${type}-report-${Date.now()}.csv"`
    );

    return res.status(200).send(csv);
  } catch (error) {
    return handleError(res, error);
  }
};
