
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { apiClient } from "@/lib/api";
import {
  ArrowLeft,
  Package,
  RefreshCw,
  ShoppingBag,
  Clock,
  MapPin,
} from "lucide-react";

interface Order {
  order_id: number;
  order_date?: string;
  total_amount: number | string;
  order_status?: string;
}

interface Payment {
  order_id: number;
  payment_method?: string;
  payment_status?: string;
}

interface Delivery {
  order_id: number;
  delivery_address?: string;
  delivery_status?: string;
}

interface OrderDisplay extends Order {
  payment_method?: string;
  payment_status?: string;
  delivery_address?: string;
  delivery_status?: string;
}

function statusStyle(status?: string) {
  switch ((status || "Pending").toLowerCase()) {
    case "delivered":
    case "paid":
      return "bg-green-100 text-green-800";
    case "preparing":
      return "bg-amber-100 text-amber-800";
    case "out for delivery":
      return "bg-blue-100 text-blue-800";
    case "cancelled":
    case "failed":
      return "bg-red-100 text-red-800";
    default:
      return "bg-gray-100 text-gray-700";
  }
}

export default function OrdersPage() {
  const router = useRouter();
  const { isChecking } = useAuthGuard({ requireAuth: true });

  const [orders, setOrders] = useState<OrderDisplay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadOrders() {
    setLoading(true);
    setError("");

    try {
      const [orderResult, paymentResult, deliveryResult] =
        await Promise.allSettled([
          apiClient<Order[]>("/orders", {
            method: "GET",
            requiresAuth: true,
          }),
          apiClient<Payment[]>("/payment", {
            method: "GET",
            requiresAuth: true,
          }),
          apiClient<Delivery[]>("/delivery", {
            method: "GET",
            requiresAuth: true,
          }),
        ]);

      if (orderResult.status === "rejected") {
        throw orderResult.reason;
      }

      const orderData = Array.isArray(orderResult.value)
        ? orderResult.value
        : [];

      const paymentData =
        paymentResult.status === "fulfilled" &&
        Array.isArray(paymentResult.value)
          ? paymentResult.value
          : [];

      const deliveryData =
        deliveryResult.status === "fulfilled" &&
        Array.isArray(deliveryResult.value)
          ? deliveryResult.value
          : [];

      const combined: OrderDisplay[] = orderData.map((order) => {
        const payment = paymentData.find(
          (item) => Number(item.order_id) === Number(order.order_id)
        );

        const delivery = deliveryData.find(
          (item) => Number(item.order_id) === Number(order.order_id)
        );

        return {
          ...order,
          payment_method: payment?.payment_method,
          payment_status: payment?.payment_status,
          delivery_address: delivery?.delivery_address,
          delivery_status: delivery?.delivery_status,
        };
      });

      combined.sort(
        (a, b) => Number(b.order_id) - Number(a.order_id)
      );

      setOrders(combined);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your orders."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!isChecking) loadOrders();
  }, [isChecking]);

  if (isChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf8f2]">
        Checking account...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#faf8f2] text-[#25372d]">
      <header className="border-b border-[#e9e4d8] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[3px] text-[#a17d3c]">
              Miraflor Food House
            </p>
            <h1 className="font-serif text-2xl font-bold text-[#234735]">
              My Orders
            </h1>
          </div>

          <button
            onClick={() => router.push("/customer")}
            className="flex items-center gap-2 text-sm font-semibold text-[#234735]"
          >
            <ArrowLeft size={17} />
            Back to Menu
          </button>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-5 py-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-3xl font-bold text-[#234735]">
              Order History & Tracking
            </h2>
            <p className="mt-2 text-sm text-[#85847c]">
              Check the latest available status of your orders.
            </p>
          </div>

          <button
            onClick={loadOrders}
            disabled={loading}
            className="flex items-center gap-2 rounded-full border border-[#d9d1c0] bg-white px-4 py-2.5 text-xs font-bold text-[#234735] hover:bg-[#f1ecdf] disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {loading && (
          <div className="py-16 text-center text-sm text-[#77766d]">
            Loading your orders...
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && orders.length === 0 && (
          <div className="rounded-3xl border border-dashed border-[#d9d1c0] bg-white px-6 py-16 text-center">
            <ShoppingBag
              size={42}
              className="mx-auto mb-4 text-[#a17d3c]"
            />
            <h3 className="font-serif text-2xl font-bold text-[#234735]">
              No orders yet
            </h3>
            <p className="mt-2 text-sm text-[#85847c]">
              Your placed orders will appear here.
            </p>
            <button
              onClick={() => router.push("/customer")}
              className="mt-5 rounded-full bg-[#234735] px-6 py-3 text-sm font-bold text-white"
            >
              Order Now
            </button>
          </div>
        )}

        {!loading && !error && orders.length > 0 && (
          <div className="space-y-5">
            {orders.map((order) => {
              const mainStatus =
                order.delivery_status || order.order_status || "Pending";

              return (
                <article
                  key={order.order_id}
                  className="rounded-3xl border border-[#e9e4d8] bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#eee8dc] pb-5">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#a17d3c]">
                        Order Number
                      </p>
                      <h3 className="mt-1 font-serif text-2xl font-bold text-[#234735]">
                        #{order.order_id}
                      </h3>
                      <p className="mt-1 text-xs text-[#85847c]">
                        {order.order_date
                          ? new Date(order.order_date).toLocaleString()
                          : "Order date not available"}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-4 py-2 text-xs font-bold ${statusStyle(mainStatus)}`}
                    >
                      {mainStatus}
                    </span>
                  </div>

                  <div className="grid gap-5 py-5 sm:grid-cols-2">
                    <div className="flex items-start gap-3">
                      <Package className="mt-1 text-[#a17d3c]" size={19} />
                      <div>
                        <p className="text-xs text-[#85847c]">Order Status</p>
                        <p className="mt-1 text-sm font-semibold text-[#234735]">
                          {order.order_status || "Pending"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Clock className="mt-1 text-[#a17d3c]" size={19} />
                      <div>
                        <p className="text-xs text-[#85847c]">Delivery Status</p>
                        <p className="mt-1 text-sm font-semibold text-[#234735]">
                          {order.delivery_status || "Not updated yet"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <MapPin className="mt-1 text-[#a17d3c]" size={19} />
                      <div>
                        <p className="text-xs text-[#85847c]">Delivery Address</p>
                        <p className="mt-1 text-sm font-semibold text-[#234735]">
                          {order.delivery_address || "Address not available"}
                        </p>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs text-[#85847c]">Payment</p>
                      <p className="mt-1 text-sm font-semibold text-[#234735]">
                        {order.payment_method || "Not available"}
                      </p>
                      <p className="mt-1 text-xs text-[#85847c]">
                        Payment status: {order.payment_status || "Pending"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#eee8dc] pt-5">
                    <span className="text-sm text-[#77766d]">
                      Order Total
                    </span>
                    <span className="font-serif text-2xl font-bold text-[#234735]">
                      ₱{Number(order.total_amount || 0).toFixed(2)}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
