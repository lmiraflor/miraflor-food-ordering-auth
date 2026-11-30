
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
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

interface FoodItem {
  food_item_id: number;
  restaurant_id: number;
  category_id: number;
  food_name: string;
  description?: string;
  price: number;
  availability?: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const { isChecking } = useAuthGuard({ requireAuth: true });

  const [foodItems, setFoodItems] = useState<FoodItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<FoodItem | null>(null);

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [restaurantId, setRestaurantId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [foodName, setFoodName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [availability, setAvailability] = useState("Available");

  const endpoint = CONFIG.ENDPOINTS.FOOD_ITEMS;

  // READ ALL FOOD ITEMS
  const fetchFoodItems = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiClient<FoodItem[]>(endpoint, {
        method: "GET",
        requiresAuth: true,
      });

      setFoodItems(Array.isArray(data) ? data : []);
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

  useEffect(() => {
    if (!isChecking) {
      fetchFoodItems();
    }
  }, [isChecking, fetchFoodItems]);

  // READ ONE FOOD ITEM
  const handleView = async (id: number) => {
    setError("");
    setSuccess("");

    try {
      const data = await apiClient<FoodItem>(
        `${endpoint}/${id}`,
        {
          method: "GET",
          requiresAuth: true,
        }
      );

      setSelectedItem(data);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load food item."
      );
    }
  };

  // RESET FORM
  const resetForm = () => {
    setEditingId(null);
    setRestaurantId("");
    setCategoryId("");
    setFoodName("");
    setDescription("");
    setPrice("");
    setAvailability("Available");
  };

  // OPEN CREATE FORM
  const openCreateForm = () => {
    resetForm();
    setSelectedItem(null);
    setError("");
    setSuccess("");
    setIsFormOpen(true);
  };

  // OPEN UPDATE FORM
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

  // CLOSE FORM
  const closeForm = () => {
    setIsFormOpen(false);
    resetForm();
  };

  // CREATE AND UPDATE
  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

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
      setError("Please enter valid restaurant ID, category ID, food name, and price.");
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

  // DELETE FOOD ITEM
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

  // LOGOUT
  const handleLogout = () => {
    clearTokens();
    router.push(CONFIG.ROUTES.LOGIN);
  };

  if (isChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-muted-foreground">
          Verifying session...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6 md:p-8">
      <div className="mx-auto max-w-6xl space-y-6">

        {/* HEADER */}
        <header className="flex items-center justify-between border-b pb-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Food Ordering Dashboard
            </h1>
            <p className="text-sm text-muted-foreground">
              Manage your food items
            </p>
          </div>

          <Button variant="destructive" onClick={handleLogout}>
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </Button>
        </header>

        {/* ERROR */}
        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/50">
            {error}
          </div>
        )}

        {/* SUCCESS */}
        {success && (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/50">
            {success}
          </div>
        )}

        {/* CREATE / UPDATE FORM */}
        {isFormOpen && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>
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
                      onChange={(e) => setRestaurantId(e.target.value)}
                      placeholder="Enter restaurant ID"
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
                      onChange={(e) => setCategoryId(e.target.value)}
                      placeholder="Enter category ID"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="food_name">
                      Food Name
                    </Label>
                    <Input
                      id="food_name"
                      value={foodName}
                      onChange={(e) => setFoodName(e.target.value)}
                      placeholder="e.g. Chicken Burger"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="price">
                      Price
                    </Label>
                    <Input
                      id="price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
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
                      onChange={(e) => setAvailability(e.target.value)}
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
                      onChange={(e) => setDescription(e.target.value)}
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

        {/* SINGLE ITEM DETAILS */}
        {selectedItem && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>
                  Food Item Details #{selectedItem.food_item_id}
                </CardTitle>
                <CardDescription>
                  Details retrieved from the backend.
                </CardDescription>
              </div>

              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSelectedItem(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>

            <CardContent className="grid grid-cols-2 gap-4 text-sm md:grid-cols-3">
              <div>
                <span className="block text-muted-foreground">Food Name</span>
                <span className="font-medium">{selectedItem.food_name}</span>
              </div>

              <div>
                <span className="block text-muted-foreground">Restaurant ID</span>
                <span className="font-medium">{selectedItem.restaurant_id}</span>
              </div>

              <div>
                <span className="block text-muted-foreground">Category ID</span>
                <span className="font-medium">{selectedItem.category_id}</span>
              </div>

              <div>
                <span className="block text-muted-foreground">Price</span>
                <span className="font-medium">
                  ₱{Number(selectedItem.price).toFixed(2)}
                </span>
              </div>

              <div>
                <span className="block text-muted-foreground">Availability</span>
                <span className="font-medium">
                  {selectedItem.availability || "N/A"}
                </span>
              </div>

              <div>
                <span className="block text-muted-foreground">Description</span>
                <span className="font-medium">
                  {selectedItem.description || "N/A"}
                </span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* FOOD ITEMS TABLE */}
        <Card>
          <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Food Items</CardTitle>
              <CardDescription>
                Manage all food items saved in your database.
              </CardDescription>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={fetchFoodItems}
                disabled={loading}
              >
                <RefreshCw
                  className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`}
                />
                Refresh
              </Button>

              <Button onClick={openCreateForm}>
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
                        className="h-24 text-center text-muted-foreground"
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
                        <TableCell>
                          ₱{Number(item.price).toFixed(2)}
                        </TableCell>
                        <TableCell>
                          {item.availability || "N/A"}
                        </TableCell>

                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleView(item.food_item_id)}
                            >
                              <Eye className="mr-1 h-4 w-4" />
                              Read
                            </Button>

                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => openEditForm(item)}
                            >
                              <Pencil className="mr-1 h-4 w-4" />
                              Edit
                            </Button>

                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handleDelete(item.food_item_id)}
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
      </div>
    </div>
  );
}