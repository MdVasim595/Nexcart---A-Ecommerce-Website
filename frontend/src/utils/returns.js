const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

export const openReturnStatuses = ["Requested", "Approved", "Received"];
export const canRequestReturn = (order) => order.status === "Delivered" && order.paymentStatus === "Paid" &&
  !order.returnRequests?.some((request) => openReturnStatuses.includes(request.status));
export const refundAmount = (minor) => money.format(minor / 100);
