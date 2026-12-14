
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  UserRound,
} from "lucide-react";

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function RecentActivities({ activities = [] }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Recent Activities
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Latest platform activity logs
          </p>
        </div>

        <Link
          href="/super-admin/audit-logs"
          className="flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
        >
          View All <ArrowUpRight size={15} />
        </Link>
      </div>

      {activities.length > 0 ? (
        <div className="space-y-5">
          {activities.map((activity) => (
            <div
              key={activity.id}
              className="flex gap-3"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                <Activity size={17} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-800">
                  {activity.action || "Platform activity"}
                </p>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  {activity.description ||
                    `${activity.entityType || "Platform"} activity recorded`}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                  <UserRound size={12} />
                  <span>
                    {activity.superAdmin?.name ||
                      activity.actorType ||
                      "System"}
                  </span>
                  <span>•</span>
                  <span>{formatDate(activity.createdAt)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-10">
          <Activity size={28} className="text-slate-300" />
          <p className="mt-3 text-sm text-slate-500">
            No recent activities
          </p>
        </div>
      )}
    </div>
  );
}
