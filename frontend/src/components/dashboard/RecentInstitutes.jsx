import Link from "next/link";
import { ArrowUpRight, Building2 } from "lucide-react";

const statusStyles = {
  ACTIVE: "bg-emerald-50 text-emerald-700",
  INACTIVE: "bg-slate-100 text-slate-600",
  SUSPENDED: "bg-red-50 text-red-700",
};

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export default function RecentInstitutes({ institutes = [] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 p-5">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Recent Institutes
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Recently registered coaching institutes
          </p>
        </div>

        <Link
          href="/super-admin/institutes"
          className="flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
        >
          View All <ArrowUpRight size={15} />
        </Link>
      </div>

      {institutes.length > 0 ? (
        <div className="divide-y divide-slate-100">
          {institutes.map((institute) => {
            const status = String(institute.status || "INACTIVE").toUpperCase();

            return (
              <Link
                key={institute.id}
                href={`/super-admin/institutes/${institute.id}`}
                className="flex items-center justify-between gap-3 p-5 transition hover:bg-slate-50"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Building2 size={20} />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      {institute.name}
                    </p>

                    <p className="mt-1 truncate text-xs text-slate-400">
                      {institute.instituteCode || "No institute code"}
                    </p>

                    <p className="mt-1 text-[11px] text-slate-400">
                      {formatDate(institute.createdAt)}
                    </p>
                  </div>
                </div>

                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                    statusStyles[status] || "bg-slate-100 text-slate-600"
                  }`}
                >
                  {status}
                </span>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-12">
          <Building2 size={30} className="text-slate-300" />
          <p className="mt-3 text-sm font-medium text-slate-500">
            No institutes found
          </p>
        </div>
      )}
    </div>
  );
}
