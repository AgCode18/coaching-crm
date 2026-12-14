
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Activity,
  UserRound,
  Building2,
  CalendarDays,
  Globe,
  Database,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

import { getAuditLogById } from "@/services/superAdminAuditLogService";

import {
  ActorTypeBadge,
  ActionBadge,
  formatAuditLabel,
} from "@/components/audit-logs/AuditLogBadges";

const getData = (response) => response?.data ?? response ?? {};

const getLog = (response) => {
  const data = getData(response);
  return data?.log || data?.auditLog || data;
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
};

function InfoItem({ label, value }) {
  return (
    <div>
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className="mt-1 break-all text-sm font-medium text-gray-800">
        {value || "—"}
      </p>
    </div>
  );
}

function DetailCard({ title, icon: Icon, children }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="flex items-center gap-2 border-b border-gray-100 px-5 py-4">
        <Icon size={18} className="text-gray-500" />
        <h2 className="font-semibold text-gray-900">{title}</h2>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

export default function AuditLogDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const logId = params?.id;

  const [log, setLog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadLog = useCallback(async () => {
    if (!logId) return;

    setLoading(true);
    setError("");

    try {
      const response = await getAuditLogById(logId);
      setLog(getLog(response));
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Unable to load audit log details."
      );
    } finally {
      setLoading(false);
    }
  }, [logId]);

  useEffect(() => {
    loadLog();
  }, [loadLog]);

  if (loading) {
    return (
      <div className="flex min-h-[350px] items-center justify-center gap-2 text-sm text-gray-500">
        <RefreshCw size={18} className="animate-spin" />
        Loading activity details...
      </div>
    );
  }

  if (!log) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => router.push("/super-admin/audit-logs")}
          className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft size={17} />
          Back to Audit Logs
        </button>

        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          {error || "Audit log not found."}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <button
          onClick={() => router.push("/super-admin/audit-logs")}
          className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-900"
        >
          <ArrowLeft size={17} />
          Back to Audit Logs
        </button>

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Activity Details
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Complete information about this platform activity.
            </p>
          </div>

          <button
            onClick={loadLog}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Summary */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <ActorTypeBadge type={log.actorType} />
          <ActionBadge action={log.action} />
        </div>

        <h2 className="mt-4 text-lg font-semibold text-gray-900">
          {log.description || formatAuditLabel(log.action)}
        </h2>

        <p className="mt-2 text-sm text-gray-500">
          Recorded on {formatDate(log.createdAt)}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Activity Information */}
        <DetailCard title="Activity Information" icon={Activity}>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <InfoItem label="Log ID" value={log.id} />
            <InfoItem label="Actor Type" value={formatAuditLabel(log.actorType)} />
            <InfoItem label="Action" value={formatAuditLabel(log.action)} />
            <InfoItem label="Entity Type" value={log.entityType} />
            <InfoItem label="Entity ID" value={log.entityId} />
            <InfoItem label="Created At" value={formatDate(log.createdAt)} />
          </div>

          {log.description && (
            <div className="mt-5 border-t border-gray-100 pt-5">
              <p className="text-xs font-medium text-gray-500">
                Description
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-gray-700">
                {log.description}
              </p>
            </div>
          )}
        </DetailCard>

        {/* Actor Information */}
        <DetailCard title="Actor Information" icon={UserRound}>
          <div className="space-y-5">
            <InfoItem
              label="Actor Type"
              value={formatAuditLabel(log.actorType)}
            />

            {log.superAdmin && (
              <>
                <InfoItem
                  label="Super Admin Name"
                  value={log.superAdmin.name}
                />
                <InfoItem
                  label="Super Admin Email"
                  value={log.superAdmin.email}
                />
              </>
            )}

            {log.instituteUser && (
              <>
                <InfoItem
                  label="Institute User"
                  value={log.instituteUser.name}
                />
                <InfoItem
                  label="User Email"
                  value={log.instituteUser.email}
                />
              </>
            )}

            <InfoItem
              label="Super Admin ID"
              value={log.superAdminId}
            />
          </div>
        </DetailCard>

        {/* Institute Information */}
        <DetailCard title="Institute Information" icon={Building2}>
          {log.institute ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <InfoItem
                label="Institute Name"
                value={log.institute.name}
              />
              <InfoItem
                label="Institute Code"
                value={log.institute.instituteCode}
              />
              <InfoItem
                label="Email"
                value={log.institute.email}
              />
              <InfoItem
                label="Phone"
                value={log.institute.phone}
              />
              <InfoItem
                label="Institute ID"
                value={log.instituteId}
              />
            </div>
          ) : (
            <p className="text-sm text-gray-500">
              {log.instituteId
                ? `Institute ID: ${log.instituteId}`
                : "This activity is not associated with a specific institute."}
            </p>
          )}
        </DetailCard>

        {/* Request Information */}
        <DetailCard title="Request Information" icon={Globe}>
          <div className="space-y-5">
            <InfoItem
              label="IP Address"
              value={log.ipAddress}
            />
            <InfoItem
              label="Activity Timestamp"
              value={formatDate(log.createdAt)}
            />
          </div>
        </DetailCard>
      </div>

      {/* Raw Record */}
      <DetailCard title="Audit Record" icon={Database}>
        <div className="mb-3 flex items-center gap-2 text-xs text-gray-500">
          <ShieldCheck size={15} />
          Stored audit log information
        </div>

        <pre className="max-h-[500px] overflow-auto rounded-lg bg-gray-950 p-4 text-xs leading-6 text-green-300">
          {JSON.stringify(log, null, 2)}
        </pre>
      </DetailCard>
    </div>
  );
}
