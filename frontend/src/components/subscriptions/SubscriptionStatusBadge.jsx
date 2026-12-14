
const statusStyles = {
  ACTIVE: "bg-green-100 text-green-700",
  TRIAL: "bg-blue-100 text-blue-700",
  EXPIRED: "bg-red-100 text-red-700",
  SUSPENDED: "bg-orange-100 text-orange-700",
  CANCELLED: "bg-gray-100 text-gray-700",
};

export default function SubscriptionStatusBadge({ status }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        statusStyles[status] || "bg-gray-100 text-gray-600"
      }`}
    >
      {status || "UNKNOWN"}
    </span>
  );
}
