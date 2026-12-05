"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  ShoppingBag,
  Store,
  Trash2,
  X,
} from "lucide-react";

import { useAuthGuard } from "@/hooks/useAuthGuard";
import { apiClient } from "@/lib/api";
import { clearTokens } from "@/lib/auth";
import { CONFIG } from "@/lib/config";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

/* TYPES */

interface FoodItem {
  food_item_id: number;
  restaurant_id: number;
  category_id: number;
  food_name: string;
  description?: string;
  price: number | string;
  availability?: string;
}

interface OrderItem {
  order_detail_id?: number;
  food_item_id: number;
  food_name?: string;
  quantity: number;
  price: number | string;
  subtotal: number | string;
}

interface CustomerOrder {
  order_id: number;
  user_id?: number;
  customer_name?: string;
  username?: string;
  name?: string;
  order_date?: string;
  total_amount?: number | string;
  order_status?: string;
  items?: OrderItem[];
}

const ORDER_STATUSES = [
  "Pending",
  "Preparing",
  "Out for Delivery",
  "Cancelled",
  "Delivered",
];

/* HELPERS */

function unwrapList<T>(response: unknown): T[] {
  if (Array.isArray(response)) return response as T[];

  if (response && typeof response === "object") {
    const value = response as {
      data?: unknown;
      items?: unknown;
      orders?: unknown;
    };

    if (Array.isArray(value.data)) return value.data as T[];
    if (Array.isArray(value.orders)) return value.orders as T[];
    if (Array.isArray(value.items)) return value.items as T[];
  }

  return [];
}

function money(value: number | string | undefined) {
  return Number(value || 0).toFixed(2);
}

/* DASHBOARD */

export default function DashboardPage() {
  const router = useRouter();

  const { isChecking } = useAuthGuard({
    requireAuth: true,
    allowedRole: "admin",
  });

  const endpoint = CONFIG.ENDPOINTS.FOOD_ITEMS;

  /* FOOD ITEM STATES */

  const [foodItems, setFoodItems] = useState<FoodItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<FoodItem | null>(null);

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [restaurantId, setRestaurantId] = useState("1");
  const [categoryId, setCategoryId] = useState("");
  const [foodName, setFoodName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [availability, setAvailability] = useState("Available");

  /* ORDER STATES */

  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(
    null
  );

  /* NOTIFICATIONS */

  const [error, setError] = useState("");
  const [orderError, setOrderError] = useState("");
  const [success, setSuccess] = useState("");

  /* FETCH FOOD ITEMS */

  const fetchFoodItems = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiClient<unknown>(endpoint, {
        method: "GET",
        requiresAuth: true,
      });

      setFoodItems(unwrapList<FoodItem>(response));
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load food items."
      );
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  /* FETCH CUSTOMER ORDERS */

  const fetchOrders = useCallback(async () => {
    setOrdersLoading(true);
    setOrderError("");

    try {
      const response = await apiClient<unknown>("/orders", {
        method: "GET",
        requiresAuth: true,
      });

      setOrders(unwrapList<CustomerOrder>(response));
    } catch (err: unknown) {
      setOrderError(
        err instanceof Error
          ? err.message
          : "Unable to load customer orders."
      );
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isChecking) {
      fetchFoodItems();
      fetchOrders();
    }
  }, [isChecking, fetchFoodItems, fetchOrders]);

  /* FOOD ITEM FORM */

  const resetForm = () => {
    setEditingId(null);
    setRestaurantId("1");
    setCategoryId("");
    setFoodName("");
    setDescription("");
    setPrice("");
    setAvailability("Available");
  };

  const openCreateForm = () => {
    resetForm();
    setSelectedItem(null);
    setError("");
    setSuccess("");
    setIsFormOpen(true);
  };

  const openEditForm = (item: FoodItem) => {
    setEditingId(item.food_item_id);
    setRestaurantId(String(item.restaurant_id));
    setCategoryId(String(item.category_id));
    setFoodName(item.food_name);
    setDescription(item.description || "");
    setPrice(String(item.price));
    setAvailability(item.availability || "Available");

    setSelectedItem(null);
    setError("");
    setSuccess("");
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    resetForm();
  };

  /* CREATE AND UPDATE FOOD ITEM */

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const restaurant = Number(restaurantId);
    const category = Number(categoryId);
    const foodPrice = Number(price);

    if (
      !Number.isInteger(restaurant) ||
      restaurant <= 0 ||
      !Number.isInteger(category) ||
      category <= 0 ||
      !foodName.trim() ||
      price.trim() === "" ||
      !Number.isFinite(foodPrice) ||
      foodPrice < 0
    ) {
      setError(
        "Please enter valid restaurant ID, category ID, food name, and price."
      );
      return;
    }

    const body = {
      restaurant_id: restaurant,
      category_id: category,
      food_name: foodName.trim(),
      description: description.trim(),
      price: foodPrice,
      availability,
    };

    setSubmitting(true);

    try {
      if (editingId !== null) {
        await apiClient(`${endpoint}/${editingId}`, {
          method: "PUT",
          requiresAuth: true,
          body: JSON.stringify(body),
        });

        setSuccess("Food item updated successfully.");
      } else {
        await apiClient(endpoint, {
          method: "POST",
          requiresAuth: true,
          body: JSON.stringify(body),
        });

        setSuccess("Food item created successfully.");
      }

      closeForm();
      await fetchFoodItems();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to save food item."
      );
    } finally {
      setSubmitting(false);
    }
  };

  /* READ ONE FOOD ITEM */

  const handleView = async (id: number) => {
    setError("");
    setSuccess("");

    try {
      const response = await apiClient<FoodItem>(
        `${endpoint}/${id}`,
        {
          method: "GET",
          requiresAuth: true,
        }
      );

      setSelectedItem(response);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load food item."
      );
    }
  };

  /* DELETE FOOD ITEM */

  const handleDelete = async (id: number) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete food item #${id}?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await apiClient(`${endpoint}/${id}`, {
        method: "DELETE",
        requiresAuth: true,
      });

      if (selectedItem?.food_item_id === id) {
        setSelectedItem(null);
      }

      setSuccess("Food item deleted successfully.");
      await fetchFoodItems();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to delete food item."
      );
    }
  };

  /* UPDATE CUSTOMER ORDER STATUS */

  const updateOrderStatus = async (
    orderId: number,
    status: string
  ) => {
    setOrderError("");
    setSuccess("");
    setUpdatingOrderId(orderId);

    try {
      await apiClient(`/orders/${orderId}`, {
        method: "PUT",
        requiresAuth: true,
        body: JSON.stringify({
          order_status: status,
        }),
      });

      setOrders((current) =>
        current.map((order) =>
          order.order_id === orderId
            ? { ...order, order_status: status }
            : order
        )
      );

      setSuccess(
        `Order #${orderId} status updated to ${status}.`
      );
    } catch (err: unknown) {
      setOrderError(
        err instanceof Error
          ? err.message
          : "Unable to update order status."
      );

      await fetchOrders();
    } finally {
      setUpdatingOrderId(null);
    }
  };

  /* LOGOUT */

  const handleLogout = () => {
    clearTokens();
    router.replace(CONFIG.ROUTES.LOGIN);
  };

  if (isChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf8f2]">
        <p className="text-sm text-[#234735]">
          Verifying admin account...
        </p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#faf8f2] p-5 text-[#25372d] md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* HEADER */}

        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e5dfd1] pb-5">
          <div>
            <h1 className="text-2xl font-bold text-[#234735] md:text-3xl">
              Miraflor Food House
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              Admin Dashboard | Menu and Order Management
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/customer")}
              className="border-[#234735] text-[#234735]"
            >
              <Store className="mr-2 h-4 w-4" />
              Customer View
            </Button>

            <Button
              type="button"
              variant="destructive"
              onClick={handleLogout}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          </div>
        </header>

        {/* SUMMARY */}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="flex items-center gap-4 p-5">
              <ShoppingBag className="h-7 w-7 text-[#234735]" />
              <div>
                <p className="text-sm text-gray-500">Total Orders</p>
                <p className="text-2xl font-bold text-[#234735]">
                  {orders.length}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-5">
              <ShoppingBag className="h-7 w-7 text-[#9b762f]" />
              <div>
                <p className="text-sm text-gray-500">Pending Orders</p>
                <p className="text-2xl font-bold text-[#234735]">
                  {
                    orders.filter(
                      (order) => order.order_status === "Pending"
                    ).length
                  }
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-5">
              <Store className="h-7 w-7 text-[#234735]" />
              <div>
                <p className="text-sm text-gray-500">Food Items</p>
                <p className="text-2xl font-bold text-[#234735]">
                  {foodItems.length}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* FOOD ITEM ERRORS AND SUCCESS */}

        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            {success}
          </div>
        )}

        {/* ADD / EDIT FOOD FORM */}

        {isFormOpen && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-[#234735]">
                  {editingId !== null
                    ? `Update Food Item #${editingId}`
                    : "Add New Food Item"}
                </CardTitle>
                <CardDescription>
                  Enter the food item information below.
                </CardDescription>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={closeForm}
              >
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                  <div className="space-y-2">
                    <Label htmlFor="restaurant_id">
                      Restaurant ID
                    </Label>
                    <Input
                      id="restaurant_id"
                      type="number"
                      min="1"
                      value={restaurantId}
                      onChange={(event) =>
                        setRestaurantId(event.target.value)
                      }
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="category_id">
                      Category ID
                    </Label>
                    <Input
                      id="category_id"
                      type="number"
                      min="1"
                      value={categoryId}
                      onChange={(event) =>
                        setCategoryId(event.target.value)
                      }
                      placeholder="1 = Food, 2 = Drinks, etc."
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="food_name">Food Name</Label>
                    <Input
                      id="food_name"
                      value={foodName}
                      onChange={(event) =>
                        setFoodName(event.target.value)
                      }
                      placeholder="e.g. Chicken Burger"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="price">Price</Label>
                    <Input
                      id="price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={price}
                      onChange={(event) =>
                        setPrice(event.target.value)
                      }
                      placeholder="e.g. 150"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="availability">
                      Availability
                    </Label>
                    <select
                      id="availability"
                      value={availability}
                      onChange={(event) =>
                        setAvailability(event.target.value)
                      }
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="Available">Available</option>
                      <option value="Unavailable">Unavailable</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">
                      Description
                    </Label>
                    <Input
                      id="description"
                      value={description}
                      onChange={(event) =>
                        setDescription(event.target.value)
                      }
                      placeholder="Food description"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={closeForm}
                  >
                    Cancel
                  </Button>

                  <Button type="submit" disabled={submitting}>
                    {submitting
                      ? "Saving..."
                      : editingId !== null
                      ? "Save Changes"
                      : "Add Food Item"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* SINGLE FOOD ITEM DETAILS */}

        {selectedItem && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-[#234735]">
                  Food Item Details #{selectedItem.food_item_id}
                </CardTitle>
                <CardDescription>
                  Details retrieved from the backend.
                </CardDescription>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setSelectedItem(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>

            <CardContent className="grid grid-cols-2 gap-4 text-sm md:grid-cols-3">
              <div>
                <span className="block text-gray-500">Food Name</span>
                <span className="font-medium">
                  {selectedItem.food_name}
                </span>
              </div>

              <div>
                <span className="block text-gray-500">Restaurant ID</span>
                <span className="font-medium">
                  {selectedItem.restaurant_id}
                </span>
              </div>

              <div>
                <span className="block text-gray-500">Category ID</span>
                <span className="font-medium">
                  {selectedItem.category_id}
                </span>
              </div>

              <div>
                <span className="block text-gray-500">Price</span>
                <span className="font-medium">
                  ₱{money(selectedItem.price)}
                </span>
              </div>

              <div>
                <span className="block text-gray-500">Availability</span>
                <span className="font-medium">
                  {selectedItem.availability || "N/A"}
                </span>
              </div>

              <div>
                <span className="block text-gray-500">Description</span>
                <span className="font-medium">
                  {selectedItem.description || "N/A"}
                </span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* FOOD ITEM CRUD TABLE */}

        <Card>
          <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-xl text-[#234735]">
                Menu Management
              </CardTitle>
              <CardDescription>
                Add, view, update, and delete food items.
              </CardDescription>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={fetchFoodItems}
                disabled={loading}
              >
                <RefreshCw
                  className={`mr-2 h-4 w-4 ${
                    loading ? "animate-spin" : ""
                  }`}
                />
                Refresh Menu
              </Button>

              <Button type="button" onClick={openCreateForm}>
                <Plus className="mr-2 h-4 w-4" />
                Add Food Item
              </Button>
            </div>
          </CardHeader>

          <CardContent>
            <div className="overflow-x-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Food Name</TableHead>
                    <TableHead>Restaurant</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Availability</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="h-24 text-center">
                        Loading food items...
                      </TableCell>
                    </TableRow>
                  ) : foodItems.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="h-24 text-center text-gray-500"
                      >
                        No food items found. Click Add Food Item to create one.
                      </TableCell>
                    </TableRow>
                  ) : (
                    foodItems.map((item) => (
                      <TableRow key={item.food_item_id}>
                        <TableCell>{item.food_item_id}</TableCell>
                        <TableCell className="font-medium">
                          {item.food_name}
                        </TableCell>
                        <TableCell>{item.restaurant_id}</TableCell>
                        <TableCell>{item.category_id}</TableCell>
                        <TableCell>₱{money(item.price)}</TableCell>
                        <TableCell>
                          {item.availability || "N/A"}
                        </TableCell>

                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                handleView(item.food_item_id)
                              }
                            >
                              <Eye className="mr-1 h-4 w-4" />
                              Read
                            </Button>

                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => openEditForm(item)}
                            >
                              <Pencil className="mr-1 h-4 w-4" />
                              Edit
                            </Button>

                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              onClick={() =>
                                handleDelete(item.food_item_id)
                              }
                            >
                              <Trash2 className="mr-1 h-4 w-4" />
                              Delete
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* CUSTOMER ORDERS ERRORS */}

        {orderError && (
          <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {orderError}
          </div>
        )}

        {/* CUSTOMER ORDERS */}

        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-xl text-[#234735]">
                Customer Orders
              </CardTitle>
              <CardDescription>
                View customer purchases and update their order status.
              </CardDescription>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={fetchOrders}
              disabled={ordersLoading}
            >
              <RefreshCw
                className={`mr-2 h-4 w-4 ${
                  ordersLoading ? "animate-spin" : ""
                }`}
              />
              Refresh Orders
            </Button>
          </CardHeader>

          <CardContent>
            {ordersLoading && orders.length === 0 ? (
              <div className="py-12 text-center text-sm text-gray-500">
                Loading customer orders...
              </div>
            ) : orders.length === 0 ? (
              <div className="rounded-md border border-dashed py-12 text-center">
                <ShoppingBag className="mx-auto mb-3 h-8 w-8 text-gray-400" />
                <p className="font-medium">No customer orders yet.</p>
                <p className="mt-1 text-sm text-gray-500">
                  Customer orders will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {orders.map((order) => (
                  <div
                    key={order.order_id}
                    className="overflow-hidden rounded-lg border border-[#e5dfd1] bg-white"
                  >
                    {/* ORDER HEADER */}

                    <div className="flex flex-wrap items-start justify-between gap-4 border-b bg-[#f8f6ef] p-4">
                      <div className="space-y-1">
                        <p className="font-bold text-[#234735]">
                          Order #{order.order_id}
                        </p>

                        <p className="text-sm text-gray-600">
                          Customer:{" "}
                          <span className="font-semibold text-gray-800">
                            {order.customer_name ||
                              order.username ||
                              order.name ||
                              (order.user_id
                                ? `Customer #${order.user_id}`
                                : "Customer")}
                          </span>
                        </p>

                        <p className="text-xs text-gray-500">
                          {order.order_date
                            ? new Date(order.order_date).toLocaleString()
                            : "Date unavailable"}
                        </p>
                      </div>

                      <div className="min-w-44">
                        <label
                          htmlFor={`status-${order.order_id}`}
                          className="mb-1 block text-xs font-semibold text-gray-600"
                        >
                          Update Order Status
                        </label>

                        <select
                          id={`status-${order.order_id}`}
                          value={order.order_status || "Pending"}
                          disabled={updatingOrderId === order.order_id}
                          onChange={(event) =>
                            updateOrderStatus(
                              order.order_id,
                              event.target.value
                            )
                          }
                          className="h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm outline-none focus:border-[#234735]"
                        >
                          {ORDER_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>

                        {updatingOrderId === order.order_id && (
                          <p className="mt-1 text-xs text-gray-500">
                            Saving status...
                          </p>
                        )}
                      </div>
                    </div>

                    {/* ORDERED FOOD ITEMS */}

                    <div className="p-4">
                      <h3 className="mb-3 text-sm font-bold text-[#234735]">
                        Ordered Food Items
                      </h3>

                      {order.items && order.items.length > 0 ? (
                        <div className="overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Food Item</TableHead>
                                <TableHead className="text-center">
                                  Quantity
                                </TableHead>
                                <TableHead className="text-right">
                                  Unit Price
                                </TableHead>
                                <TableHead className="text-right">
                                  Subtotal
                                </TableHead>
                              </TableRow>
                            </TableHeader>

                            <TableBody>
                              {order.items.map((item, index) => (
                                <TableRow
                                  key={
                                    item.order_detail_id ||
                                    `${order.order_id}-${item.food_item_id}-${index}`
                                  }
                                >
                                  <TableCell className="font-medium">
                                    {item.food_name ||
                                      `Food Item #${item.food_item_id}`}
                                  </TableCell>

                                  <TableCell className="text-center">
                                    {item.quantity}
                                  </TableCell>

                                  <TableCell className="text-right">
                                    ₱{money(item.price)}
                                  </TableCell>

                                  <TableCell className="text-right font-medium">
                                    ₱{money(item.subtotal)}
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      ) : (
                        <p className="rounded-md bg-gray-50 p-4 text-sm text-gray-500">
                          No food item details returned for this order.
                        </p>
                      )}

                      {/* ORDER TOTAL */}

                      <div className="mt-4 flex justify-end border-t pt-4">
                        <div className="text-right">
                          <p className="text-xs text-gray-500">
                            Order Total
                          </p>
                          <p className="text-xl font-bold text-[#234735]">
                            ₱{money(order.total_amount)}
                          </p>
                        </div>
                      </div>

                      {/* CURRENT STATUS */}

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm text-gray-500">
                          Current Status
                        </span>

                        <span className="rounded-full bg-[#e9f0e9] px-3 py-1 text-xs font-bold text-[#234735]">
                          {order.order_status || "Pending"}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <p className="pb-4 text-center text-xs text-gray-500">
          Miraflor Food House Admin Dashboard
        </p>
      </div>
    </main>
  );
}