import { refundAmount } from "../utils/returns";

const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" });

const statusClass = {
  Requested: "bg-brand-soft text-brand",
  Approved: "bg-brand-soft text-brand",
  Received: "bg-brand-soft text-brand",
  Rejected: "bg-danger-soft text-danger",
  Refunded: "bg-success-soft text-success",
};

export default function ReturnSummary({ request, items }) {
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold">{request.reason}</h3>
          <p className="text-sm text-muted">
            {request.status === "Refunded" ? "Refunded" : request.status === "Rejected" ? "Requested amount" : "Refund amount"} {refundAmount(request.refundMinor)}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClass[request.status]}`}>{request.status}</span>
      </div>
      {request.details && <p className="mt-2 wrap-anywhere text-sm text-muted">{request.details}</p>}
      <ul className="my-3 space-y-1 text-sm">
        {request.items.map(({ index, quantity }) => (
          <li key={index} className="wrap-anywhere">
            {items[index]?.title || `Item ${index + 1}`}{items[index]?.selectedSize && ` · ${items[index].selectedSize}`} × {quantity}
          </li>
        ))}
      </ul>
      <ol className="space-y-2 border-l-2 border-line pl-3 text-sm">
        {request.history.map(({ status, at, note }) => (
          <li key={status}>
            <p><span className="font-medium">{status}</span> <time className="text-muted" dateTime={at}>· {date.format(new Date(at))}</time></p>
            {note && <p className="whitespace-pre-wrap wrap-anywhere text-muted">{note}</p>}
          </li>
        ))}
      </ol>
      {request.refundReference && <p className="mt-3 wrap-anywhere text-sm">Refund reference <span className="font-medium">{request.refundReference}</span></p>}
    </div>
  );
}
