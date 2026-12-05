
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { apiClient } from "@/lib/api";
import { getCurrentUser, clearTokens } from "@/lib/auth";
import {
  Search,
  ShoppingBag,
  Plus,
  Minus,
  X,
  LogOut,
  LayoutDashboard,
  UtensilsCrossed,
  ChefHat,
  Clock,
  Star,
  Trash2,
} from "lucide-react";

interface FoodItem {
  food_item_id: number;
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

const categories = [
  "All Menu",
  "Food",
  "Drinks",
  "Desserts",
  "Snacks",
  "Meals",
  "Pizza",
];

// Individual image for every menu item.
const foodImages: Record<string, string> = {
  "chicken burger":
    "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=85",

  "beef burger":
    "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=900&q=85",

  "french fries":
    "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=900&q=85",

  "chicken rice meal":
    "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=900&q=85",

  "porksilog":
    "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=900&q=85",

  "spaghetti":
    "https://images.unsplash.com/photo-1551892374-ecf8754cf8b0?auto=format&fit=crop&w=900&q=85",

  "pepperoni pizza":
    "https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?auto=format&fit=crop&w=900&q=85",

  "iced tea":
    "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=900&q=85",

  "milk tea":
    "https://images.unsplash.com/photo-1558857563-b371033873b8?auto=format&fit=crop&w=900&q=85",

  "halo-halo":
    "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=900&q=85",

  "pancakes":
    "https://images.unsplash.com/photo-1528207776546-365bb710ee93?auto=format&fit=crop&w=900&q=85",
};

function getFoodCategory(categoryId: number) {
  const categoryMap: Record<number, string> = {
    1: "Food",
    2: "Drinks",
    3: "Desserts",
    4: "Snacks",
    5: "Meals",
    6: "Pizza",
  };

  return categoryMap[categoryId] || "Food";
}

function getFoodImage(name: string) {
  const normalizedName = name.trim().toLowerCase();

  return (
    foodImages[normalizedName] ||
    "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85"
  );
}

export default function CustomerPage() {
  const router = useRouter();
  const { isChecking } = useAuthGuard({ requireAuth: true });

  const [items, setItems] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [user, setUser] = useState<ReturnType<typeof getCurrentUser>>(null);

  const [activeCategory, setActiveCategory] = useState("All Menu");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartReady, setCartReady] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  // Load saved cart.
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("miraflor_cart");

      if (savedCart) {
        setCart(JSON.parse(savedCart));
      }
    } catch {
      localStorage.removeItem("miraflor_cart");
    }

    setCartReady(true);
  }, []);

  // Save cart whenever it changes.
  useEffect(() => {
    if (cartReady) {
      localStorage.setItem("miraflor_cart", JSON.stringify(cart));
    }
  }, [cart, cartReady]);

  // Load customer information and menu.
  useEffect(() => {
    if (isChecking) return;

    setUser(getCurrentUser());

    async function loadMenu() {
      try {
        setLoading(true);
        setError("");

        const response = await apiClient<
          FoodItem[] | { data?: FoodItem[]; items?: FoodItem[] }
        >("/food-item", {
          method: "GET",
          requiresAuth: true,
        });

        const menuData = Array.isArray(response)
          ? response
          : Array.isArray(response.data)
            ? response.data
            : Array.isArray(response.items)
              ? response.items
              : [];

        setItems(menuData);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load menu."
        );
      } finally {
        setLoading(false);
      }
    }

    loadMenu();
  }, [isChecking]);

  // Filter menu by category, search, and availability.
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesCategory =
        activeCategory === "All Menu" ||
        getFoodCategory(Number(item.category_id)) === activeCategory;

      const matchesSearch =
        item.food_name.toLowerCase().includes(search.toLowerCase()) ||
        (item.description || "")
          .toLowerCase()
          .includes(search.toLowerCase());

      const isAvailable =
        item.availability?.trim().toLowerCase() === "available";

      return matchesCategory && matchesSearch && isAvailable;
    });
  }, [items, activeCategory, search]);

  const cartCount = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const cartTotal = cart.reduce(
    (sum, cartItem) =>
      sum + Number(cartItem.item.price) * cartItem.quantity,
    0
  );

  // Add food to cart.
  const addToCart = (item: FoodItem) => {
    setCart((current) => {
      const existing = current.find(
        (cartItem) =>
          cartItem.item.food_item_id === item.food_item_id
      );

      if (existing) {
        return current.map((cartItem) =>
          cartItem.item.food_item_id === item.food_item_id
            ? {
                ...cartItem,
                quantity: cartItem.quantity + 1,
              }
            : cartItem
        );
      }

      return [...current, { item, quantity: 1 }];
    });
  };

  // Change cart quantity.
  const changeQuantity = (id: number, amount: number) => {
    setCart((current) =>
      current
        .map((cartItem) =>
          cartItem.item.food_item_id === id
            ? {
                ...cartItem,
                quantity: cartItem.quantity + amount,
              }
            : cartItem
        )
        .filter((cartItem) => cartItem.quantity > 0)
    );
  };

  // Remove item from cart.
  const removeFromCart = (id: number) => {
    setCart((current) =>
      current.filter(
        (cartItem) => cartItem.item.food_item_id !== id
      )
    );
  };

  const logout = () => {
    clearTokens();
    router.replace("/login");
  };

  if (isChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf8f2] text-[#234735]">
        Checking account...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#faf8f2] text-[#25372d]">
      {/* Navigation */}
      <nav className="sticky top-0 z-30 border-b border-[#e9e4d8] bg-[#fffdf8]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#234735] text-[#e8c77a]">
              <UtensilsCrossed size={22} />
            </div>

            <div>
              <h1 className="font-serif text-xl font-bold tracking-wide text-[#234735]">
                MIRAF LOR FOOD HOUSE
              </h1>
              <p className="text-[10px] uppercase tracking-[3px] text-[#a17d3c]">
                Lutong Pinoy, Sarap na Sarap
              </p>
            </div>
          </div>

          <div className="hidden items-center gap-7 text-sm font-medium md:flex">
            <a href="#home" className="transition hover:text-[#a17d3c]">
              Home
            </a>
            <a href="#menu" className="transition hover:text-[#a17d3c]">
              Our Menu
            </a>
            <a href="#about" className="transition hover:text-[#a17d3c]">
              About Us
            </a>
            <a href="/orders" className="transition hover:text-[#a17d3c]">
              My Orders
            </a>
          </div>

          <div className="flex items-center gap-2">
            {user?.role === "admin" && (
              <button
                onClick={() => router.push("/dashboard")}
                className="hidden items-center gap-2 rounded-full border border-[#234735] px-4 py-2 text-sm font-semibold text-[#234735] transition hover:bg-[#234735] hover:text-white sm:flex"
              >
                <LayoutDashboard size={16} />
                Admin
              </button>
            )}

            <button
              onClick={() => setCartOpen(true)}
              className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#234735] text-white transition hover:bg-[#315b43]"
              aria-label="Open cart"
            >
              <ShoppingBag size={19} />

              {cartCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#d6ad58] px-1 text-xs font-bold text-[#234735]">
                  {cartCount}
                </span>
              )}
            </button>

            <button
              onClick={logout}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e5dfd1] text-[#5c655d] transition hover:bg-red-50 hover:text-red-600"
              aria-label="Logout"
              title="Logout"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section id="home" className="relative overflow-hidden bg-[#234735]">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=2000&q=90"
            alt="Delicious food served on a table"
            className="h-full w-full object-cover opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#173524] via-[#234735]/90 to-[#234735]/40" />
        </div>

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-6 py-20 md:grid-cols-2 md:py-28 lg:px-8">
          <div className="max-w-xl text-white">
            <p className="mb-5 text-xs font-semibold uppercase tracking-[4px] text-[#e6c779]">
              Welcome to Miraflor Food House
            </p>

            <h2 className="font-serif text-5xl font-bold leading-tight md:text-6xl">
              The taste of
              <span className="block italic text-[#e6c779]">
                Filipino home.
              </span>
            </h2>

            <p className="mt-6 max-w-md text-sm leading-7 text-white/80 md:text-base">
              Enjoy your favorite Filipino comfort food, freshly prepared
              and served with love. Every meal brings the warmth of home
              to your table.
            </p>

            <a
              href="#menu"
              className="mt-8 inline-flex items-center gap-3 rounded-full bg-[#e6c779] px-7 py-3.5 text-sm font-bold text-[#234735] transition hover:bg-white"
            >
              Explore Our Menu
              <span>→</span>
            </a>

            <div className="mt-10 flex flex-wrap gap-7 text-sm text-white/80">
              <div className="flex items-center gap-2">
                <ChefHat size={18} className="text-[#e6c779]" />
                Freshly Prepared
              </div>

              <div className="flex items-center gap-2">
                <Star size={18} className="text-[#e6c779]" />
                Lutong Bahay
              </div>
            </div>
          </div>

          <div className="hidden justify-center md:flex">
            <div className="relative w-full max-w-md rounded-[2rem] border border-white/30 bg-white/10 p-3 shadow-2xl backdrop-blur-sm">
              <img
                src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1000&q=90"
                alt="Freshly prepared meal"
                className="h-[350px] w-full rounded-[1.5rem] object-cover"
              />

              <div className="absolute -bottom-5 -left-5 rounded-2xl bg-[#fffdf8] px-6 py-4 shadow-xl">
                <p className="font-serif text-lg font-bold text-[#234735]">
                  Made with love
                </p>
                <p className="text-xs text-[#927342]">
                  Sarap ng pagkaing Pinoy
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Welcome strip */}
      <section className="border-b border-[#e9e4d8] bg-[#f1ecdf]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-5 lg:px-8">
          <div>
            <p className="font-serif text-lg font-bold text-[#234735]">
              Hello, {user?.username || "Food Lover"}!
            </p>
            <p className="text-xs text-[#77766d]">
              What delicious meal are you craving today?
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#667368]">
            <Clock size={16} className="text-[#a17d3c]" />
            Fresh food, happy moments.
          </div>
        </div>
      </section>

      {/* Menu */}
      <section id="menu" className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="mb-8 text-center">
          <p className="text-xs font-bold uppercase tracking-[4px] text-[#a17d3c]">
            Discover our dishes
          </p>

          <h2 className="mt-3 font-serif text-4xl font-bold text-[#234735] md:text-5xl">
            Our Delicious Menu
          </h2>

          <p className="mx-auto mt-4 max-w-lg text-sm leading-6 text-[#77766d]">
            From classic Filipino favorites to refreshing drinks and sweet
            treats, find something to love in every bite.
          </p>
        </div>

        {/* Search */}
        <div className="mx-auto mb-8 flex max-w-xl items-center gap-3 rounded-full border border-[#e5dfd1] bg-white px-5 py-3 shadow-sm focus-within:border-[#a17d3c]">
          <Search size={19} className="text-[#a17d3c]" />

          <input
            type="text"
            placeholder="Search your favorite food..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent text-sm outline-none placeholder:text-[#aaa69b]"
          />

          {search && (
            <button
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <X size={17} className="text-gray-400" />
            </button>
          )}
        </div>

        {/* Categories */}
        <div className="mb-10 flex flex-wrap justify-center gap-2">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`rounded-full px-5 py-2.5 text-xs font-semibold transition ${
                activeCategory === category
                  ? "bg-[#234735] text-white shadow-md"
                  : "border border-[#e5dfd1] bg-white text-[#59665c] hover:border-[#234735] hover:text-[#234735]"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Loading */}
        {loading && (
          <div className="py-20 text-center text-[#6e796f]">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#e5dfd1] border-t-[#234735]" />
            Preparing our menu for you...
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-center text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Food cards */}
        {!loading && !error && filteredItems.length > 0 && (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredItems.map((item, index) => {
              const inCart = cart.find(
                (cartItem) =>
                  cartItem.item.food_item_id === item.food_item_id
              );

              return (
                <article
                  key={item.food_item_id}
                  className="group overflow-hidden rounded-2xl border border-[#eee8dc] bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className="relative h-52 overflow-hidden bg-[#eee8dc]">
                    <img
                      src={getFoodImage(item.food_name)}
                      alt={item.food_name}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                    />

                    <span className="absolute left-4 top-4 rounded-full bg-[#fffdf8]/95 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#234735] shadow-sm">
                      {index < 3
                        ? "Customer Favorite"
                        : getFoodCategory(Number(item.category_id))}
                    </span>

                    {inCart && (
                      <span className="absolute right-4 top-4 rounded-full bg-[#234735] px-3 py-1.5 text-xs font-bold text-white">
                        {inCart.quantity} in cart
                      </span>
                    )}
                  </div>

                  <div className="p-5">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-[2px] text-[#a17d3c]">
                      Miraflor Special
                    </p>

                    <h3 className="font-serif text-xl font-bold text-[#234735]">
                      {item.food_name}
                    </h3>

                    <p className="mt-2 min-h-[40px] text-xs leading-5 text-[#85847c]">
                      {item.description ||
                        "A delicious Filipino favorite, freshly prepared just for you."}
                    </p>

                    <div className="mt-5 flex items-center justify-between border-t border-[#eee8dc] pt-4">
                      <div>
                        <p className="text-[10px] text-[#929087]">
                          Price
                        </p>

                        <p className="font-serif text-xl font-bold text-[#234735]">
                          ₱{Number(item.price).toFixed(2)}
                        </p>
                      </div>

                      <button
                        onClick={() => addToCart(item)}
                        className="flex items-center gap-2 rounded-full bg-[#234735] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#3a6249]"
                      >
                        <Plus size={15} />
                        Add to Cart
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* No dishes */}
        {!loading && !error && filteredItems.length === 0 && (
          <div className="rounded-3xl border border-dashed border-[#d9d1c0] bg-white/70 px-6 py-16 text-center">
            <UtensilsCrossed
              size={38}
              className="mx-auto mb-4 text-[#a17d3c]"
            />

            <h3 className="font-serif text-2xl font-bold text-[#234735]">
              No dishes found
            </h3>

            <p className="mt-2 text-sm text-[#85847c]">
              Try another search or select a different category.
            </p>

            <button
              onClick={() => {
                setSearch("");
                setActiveCategory("All Menu");
              }}
              className="mt-5 rounded-full bg-[#234735] px-5 py-2.5 text-xs font-bold text-white"
            >
              Show All Menu
            </button>
          </div>
        )}
      </section>

      {/* About */}
      <section id="about" className="bg-[#eee9dc]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-16 md:grid-cols-2 lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[4px] text-[#a17d3c]">
              A taste of home
            </p>

            <h2 className="mt-3 font-serif text-4xl font-bold leading-tight text-[#234735]">
              Good food.
              <br />
              Great memories.
            </h2>

            <p className="mt-5 max-w-lg text-sm leading-7 text-[#6f746b]">
              At Miraflor Food House, we believe that every meal is a reason
              to gather, share stories, and make memories. Enjoy comforting
              Filipino flavors made to bring people together.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <img
              src="https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=700&q=85"
              alt="Fresh meal"
              loading="lazy"
              className="h-48 w-full rounded-2xl object-cover"
            />

            <img
              src="https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=700&q=85"
              alt="Delicious food"
              loading="lazy"
              className="mt-8 h-48 w-full rounded-2xl object-cover"
            />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#193626] px-6 py-8 text-center text-white">
        <h2 className="font-serif text-2xl font-bold tracking-wide text-[#e6c779]">
          MIRAF LOR FOOD HOUSE
        </h2>

        <p className="mt-2 text-xs text-white/65">
          Lutong Pinoy, Sarap na Sarap.
        </p>

        <div className="mt-5 border-t border-white/15 pt-5 text-[11px] text-white/50">
          © {new Date().getFullYear()} Miraflor Food House. All rights reserved.
        </div>
      </footer>

      {/* Cart Overlay */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50">
          <button
            className="absolute inset-0 cursor-default"
            onClick={() => setCartOpen(false)}
            aria-label="Close cart"
          />

          <aside className="relative flex h-full w-full max-w-md flex-col bg-[#fffdf8] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e9e4d8] px-6 py-5">
              <div>
                <h2 className="font-serif text-2xl font-bold text-[#234735]">
                  Your Cart
                </h2>

                <p className="text-xs text-[#8b887e]">
                  {cartCount} item(s) selected
                </p>
              </div>

              <button
                onClick={() => setCartOpen(false)}
                className="rounded-full p-2 transition hover:bg-[#eee9dc]"
                aria-label="Close cart"
              >
                <X size={21} />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              {cart.length === 0 ? (
                <div className="py-20 text-center">
                  <ShoppingBag
                    size={42}
                    className="mx-auto mb-4 text-[#b3a78f]"
                  />

                  <h3 className="font-serif text-xl font-bold text-[#234735]">
                    Your cart is empty
                  </h3>

                  <p className="mt-2 text-sm text-[#85847c]">
                    Add your favorite dishes from our menu.
                  </p>

                  <button
                    onClick={() => setCartOpen(false)}
                    className="mt-5 rounded-full bg-[#234735] px-5 py-2.5 text-xs font-bold text-white"
                  >
                    Browse Menu
                  </button>
                </div>
              ) : (
                cart.map((cartItem) => (
                  <div
                    key={cartItem.item.food_item_id}
                    className="flex gap-4 border-b border-[#eee8dc] pb-4"
                  >
                    <img
                      src={getFoodImage(cartItem.item.food_name)}
                      alt={cartItem.item.food_name}
                      loading="lazy"
                      className="h-20 w-20 rounded-xl object-cover"
                    />

                    <div className="min-w-0 flex-1">
                      <h3 className="font-serif font-bold text-[#234735]">
                        {cartItem.item.food_name}
                      </h3>

                      <p className="mt-1 text-sm font-semibold text-[#a17d3c]">
                        ₱{Number(cartItem.item.price).toFixed(2)}
                      </p>

                      <div className="mt-3 flex items-center gap-3">
                        <button
                          onClick={() =>
                            changeQuantity(
                              cartItem.item.food_item_id,
                              -1
                            )
                          }
                          className="rounded-full border border-[#ddd5c5] p-1.5"
                          aria-label="Decrease quantity"
                        >
                          <Minus size={13} />
                        </button>

                        <span className="text-sm font-bold">
                          {cartItem.quantity}
                        </span>

                        <button
                          onClick={() =>
                            changeQuantity(
                              cartItem.item.food_item_id,
                              1
                            )
                          }
                          className="rounded-full border border-[#ddd5c5] p-1.5"
                          aria-label="Increase quantity"
                        >
                          <Plus size={13} />
                        </button>

                        <button
                          onClick={() =>
                            removeFromCart(
                              cartItem.item.food_item_id
                            )
                          }
                          className="ml-auto text-red-500"
                          aria-label="Remove item"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="border-t border-[#e9e4d8] bg-white p-6">
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-sm text-[#77766d]">
                    Subtotal
                  </span>

                  <span className="font-serif text-2xl font-bold text-[#234735]">
                    ₱{cartTotal.toFixed(2)}
                  </span>
                </div>

                <p className="mb-4 text-xs leading-5 text-[#8b887e]">
                  Review your selected items before proceeding to checkout.
                </p>

                <button
                  onClick={() => {
                    setCartOpen(false);
                    router.push("/checkout");
                  }}
                  className="w-full rounded-full bg-[#234735] py-3.5 text-sm font-bold text-white transition hover:bg-[#3a6249]"
                >
                  Proceed to Checkout
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </main>
  );
}
