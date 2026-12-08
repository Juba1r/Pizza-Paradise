import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

export interface MenuPizza {
  id: string;
  name: string;
  description: string;
  price: number;
  discountPercent?: number;
  imageUrl: string;
  category: string;
  toppings: string;
  tags?: string;
  featured: boolean;
  rating: number;
  reviewCount?: number;
  spiceLevel?: number;
  prepTime?: number;
}

interface MenuState {
  items: MenuPizza[];
  loading: boolean;
  error: string | null;
}

const initialState: MenuState = {
  items: [],
  loading: false,
  error: null,
};

export const fetchPizzas = createAsyncThunk("menu/fetchPizzas", async () => {
  const response = await fetch("/api/pizzas");
  const data = await response.json();
  return data.pizzas;
});

const menuSlice = createSlice({
  name: "menu",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchPizzas.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchPizzas.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload || [];
      })
      .addCase(fetchPizzas.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch pizzas";
        state.items = [];
      });
  },
});

import { RootState } from "@/store";

export const selectPizzas = (state: RootState) => {
  const items = state.menu.items || [];
  const { activeCategory, searchQuery } = state.ui;

  return items.filter((pizza) => {
    const matchesCategory =
      activeCategory === "ALL" ||
      (activeCategory === "DEALS"
        ? (pizza.discountPercent ?? 0) > 0
        : pizza.category === activeCategory);
    const matchesSearch =
      pizza.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      pizza.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });
};

export const selectPizzasLoading = (state: RootState) => state.menu.loading;

export default menuSlice.reducer;
