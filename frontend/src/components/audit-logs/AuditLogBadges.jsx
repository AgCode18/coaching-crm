
const actorStyles = {
  SUPER_ADMIN: "bg-purple-100 text-purple-700",
  INSTITUTE_USER: "bg-blue-100 text-blue-700",
  SYSTEM: "bg-gray-100 text-gray-700",
};

const actionStyles = {
  CREATE: "bg-green-100 text-green-700",
  UPDATE: "bg-blue-100 text-blue-700",
  DELETE: "bg-red-100 text-red-700",
  LOGIN: "bg-purple-100 text-purple-700",
  LOGOUT: "bg-gray-100 text-gray-700",
};

export const formatAuditLabel = (value = "") =>
  String(value)
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

export function ActorTypeBadge({ type }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        actorStyles[type] || "bg-gray-100 text-gray-700"
      }`}
    >
      {formatAuditLabel(type)}
    </span>
  );
}

export function ActionBadge({ action }) {
  const normalized = String(action || "").toUpperCase();
  const matchedStyle =
    Object.entries(actionStyles).find(([key]) =>
      normalized.includes(key)
    )?.[1] || "bg-gray-100 text-gray-700";

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${matchedStyle}`}
    >
      {formatAuditLabel(action)}
    </span>
  );
}
