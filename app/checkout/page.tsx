
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { apiClient } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import {
  ArrowLeft,
  MapPin,
  ShoppingBag,
  CreditCard,
  CheckCircle2,
  Loader2,
} from "lucide-react";

interface FoodItem {
  food_item_id: number;
  restaurant_id: number;
  category_id: number;
  food_name: string;
  description?: string;
  price: number;
  availability?: string;
}

interface CartItem {
  item: FoodItem;
  quantity: number;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { isChecking } = useAuthGuard({ requireAuth: true });

  const [cart, setCart] = useState<CartItem[]>([]);
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successOrderId, setSuccessOrderId] = useState<number | null>(null);

  const user = getCurrentUser();

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("miraflor_cart");
      if (savedCart) setCart(JSON.parse(savedCart));
    } catch {
      localStorage.removeItem("miraflor_cart");
    }
  }, []);

  const total = cart.reduce(
    (sum, row) => sum + Number(row.item.price) * row.quantity,
    0
  );

  async function placeOrder() {
    setError("");

    if (cart.length === 0) {
      setError("Your cart is empty. Please add food items first.");
      return;
    }

    if (!address.trim()) {
      setError("Please enter your complete delivery address.");
      return;
    }

    if (!user?.sub) {
      setError("Your account information could not be verified. Please log in again.");
      return;
    }

    setLoading(true);

    try {
      // Restaurant ID 1 is Miraflor Food House.
      // Extra fields support the currently deployed older API version too.
      const order = await apiClient<{ order_id: number }>("/orders", {
        method: "POST",
        requiresAuth: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: user.sub,
          restaurant_id: 1,
          total_amount: total,
          order_status: "Pending",
        }),
      });

      const orderId = Number(order.order_id);

      if (!orderId) {
        throw new Error("The order was created but no order ID was returned.");
      }

      // Save each cart item to the order.
      for (const row of cart) {
        await apiClient("/order-detail", {
          method: "POST",
          requiresAuth: true,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            order_id: orderId,
            food_item_id: row.item.food_item_id,
            quantity: row.quantity,
            price: Number(row.item.price),
          }),
        });
      }

      // Create payment record.
      await apiClient("/payment", {
        method: "POST",
        requiresAuth: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: orderId,
          payment_method: paymentMethod,
          amount: total,
        }),
      });

      // Create delivery record.
      await apiClient("/delivery", {
        method: "POST",
        requiresAuth: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: orderId,
          delivery_address: address.trim(),
        }),
      });

      localStorage.removeItem("miraflor_cart");
      setCart([]);
      setSuccessOrderId(orderId);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to place your order. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  if (isChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf8f2]">
        Loading checkout...
      </div>
    );
  }

  if (successOrderId !== null) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf8f2] p-5">
        <section className="w-full max-w-lg rounded-3xl border border-[#e9e4d8] bg-white p-8 text-center shadow-lg">
          <CheckCircle2 size={62} className="mx-auto text-[#2f7048]" />
          <p className="mt-5 text-xs font-bold uppercase tracking-[3px] text-[#a17d3c]">
            Order successfully placed
          </p>
          <h1 className="mt-2 font-serif text-3xl font-bold text-[#234735]">
            Thank you!
          </h1>
          <p className="mt-3 text-sm text-[#77766d]">
            Your order has been submitted to Miraflor Food House.
          </p>
          <div className="my-7 rounded-2xl bg-[#f4f0e6] p-5">
            <p className="text-xs text-[#77766d]">Your Order Number</p>
            <p className="mt-1 font-serif text-3xl font-bold text-[#234735]">
              #{successOrderId}
            </p>
            <p className="mt-2 text-sm font-semibold text-[#a17d3c]">
              Total: ₱{total.toFixed(2)}
            </p>
          </div>
          {paymentMethod === "GCash" && (
            <p className="mb-5 text-xs leading-5 text-[#77766d]">
              GCash has been selected as your payment method. Please follow
              the payment instructions provided by the restaurant. This
              checkout records your selected method; it does not process
              a GCash transaction.
            </p>
          )}
          <button
            onClick={() => router.push("/orders")}
            className="w-full rounded-full bg-[#234735] py-3.5 text-sm font-bold text-white hover:bg-[#315b43]"
          >
            Track My Order
          </button>
          <button
            onClick={() => router.push("/customer")}
            className="mt-3 w-full rounded-full border border-[#d9d1c0] py-3 text-sm font-semibold text-[#234735]"
          >
            Back to Menu
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#faf8f2] text-[#25372d]">
      <header className="border-b border-[#e9e4d8] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[3px] text-[#a17d3c]">
              Miraflor Food House
            </p>
            <h1 className="font-serif text-2xl font-bold text-[#234735]">
              Checkout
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

      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 lg:grid-cols-[1.3fr_0.7fr]">
        <section className="space-y-6">
          <div className="rounded-3xl border border-[#e9e4d8] bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-full bg-[#edf1e9] p-3 text-[#234735]">
                <MapPin size={20} />
              </div>
              <div>
                <h2 className="font-serif text-xl font-bold text-[#234735]">
                  Delivery Information
                </h2>
                <p className="text-xs text-[#85847c]">
                  Where should we deliver your order?
                </p>
              </div>
            </div>

            <label className="mb-2 block text-sm font-semibold text-[#465449]">
              Complete Delivery Address
            </label>
            <textarea
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="House number, street, barangay, municipality, province..."
              rows={4}
              className="w-full resize-none rounded-xl border border-[#ded8ca] bg-[#fffdf8] p-4 text-sm outline-none focus:border-[#a17d3c]"
            />
          </div>

          <div className="rounded-3xl border border-[#e9e4d8] bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-full bg-[#edf1e9] p-3 text-[#234735]">
                <CreditCard size={20} />
              </div>
              <div>
                <h2 className="font-serif text-xl font-bold text-[#234735]">
                  Payment Method
                </h2>
                <p className="text-xs text-[#85847c]">
                  Choose how you want to pay.
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {[
                {
                  value: "COD",
                  title: "Cash on Delivery",
                  description: "Pay when your order arrives.",
                },
                {
                  value: "GCash",
                  title: "GCash",
                  description: "Follow the restaurant's payment instructions.",
                },
              ].map((method) => (
                <button
                  key={method.value}
                  type="button"
                  onClick={() => setPaymentMethod(method.value)}
                  className={`rounded-2xl border p-4 text-left transition ${
                    paymentMethod === method.value
                      ? "border-[#234735] bg-[#f0f3ed] ring-1 ring-[#234735]"
                      : "border-[#e9e4d8] hover:border-[#a17d3c]"
                  }`}
                >
                  <span className="font-bold text-[#234735]">
                    {method.title}
                  </span>
                  <span className="mt-1 block text-xs text-[#85847c]">
                    {method.description}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <aside className="h-fit rounded-3xl border border-[#e9e4d8] bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <ShoppingBag size={21} className="text-[#a17d3c]" />
            <h2 className="font-serif text-xl font-bold text-[#234735]">
              Order Summary
            </h2>
          </div>

          {cart.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-[#85847c]">Your cart is empty.</p>
              <button
                onClick={() => router.push("/customer")}
                className="mt-4 rounded-full bg-[#234735] px-5 py-2.5 text-xs font-bold text-white"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-4">
                {cart.map((row) => (
                  <div
                    key={row.item.food_item_id}
                    className="flex justify-between gap-3 border-b border-[#eee8dc] pb-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#234735]">
                        {row.item.food_name}
                      </p>
                      <p className="mt-1 text-xs text-[#85847c]">
                        Quantity: {row.quantity}
                      </p>
                    </div>
                    <p className="whitespace-nowrap text-sm font-bold text-[#234735]">
                      ₱{(Number(row.item.price) * row.quantity).toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex justify-between border-t border-[#e9e4d8] pt-5">
                <span className="text-sm text-[#77766d]">Total</span>
                <span className="font-serif text-2xl font-bold text-[#234735]">
                  ₱{total.toFixed(2)}
                </span>
              </div>

              {error && (
                <p className="mt-4 rounded-xl bg-red-50 p-3 text-xs leading-5 text-red-700">
                  {error}
                </p>
              )}

              <button
                onClick={placeOrder}
                disabled={loading || cart.length === 0}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#234735] py-4 text-sm font-bold text-white transition hover:bg-[#315b43] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Placing Order...
                  </>
                ) : (
                  "Place Order"
                )}
              </button>
              <p className="mt-3 text-center text-[10px] leading-5 text-[#99958a]">
                Please review your order and delivery details before placing it.
              </p>
            </>
          )}
        </aside>
      </div>
    </main>
  );
}
