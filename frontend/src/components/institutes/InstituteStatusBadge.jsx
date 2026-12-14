const statusStyles = {
  ACTIVE: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  INACTIVE: "bg-slate-100 text-slate-600 ring-slate-500/20",
  SUSPENDED: "bg-red-50 text-red-700 ring-red-600/20",
};

export default function InstituteStatusBadge({ status }) {
  const normalizedStatus = String(status || "INACTIVE").toUpperCase();

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold ring-1 ring-inset ${
        statusStyles[normalizedStatus] ||
        "bg-slate-100 text-slate-600 ring-slate-500/20"
      }`}
    >
      <span
        className={`mr-1.5 h-1.5 w-1.5 rounded-full ${
          normalizedStatus === "ACTIVE"
            ? "bg-emerald-500"
            : normalizedStatus === "SUSPENDED"
              ? "bg-red-500"
              : "bg-slate-400"
        }`}
      />
      {normalizedStatus}
    </span>
  );
}
