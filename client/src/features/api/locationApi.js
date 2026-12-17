import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const locationApi = createApi({
  reducerPath: "locationApi",
  baseQuery: fetchBaseQuery({
    baseUrl: "/api/v1",
    credentials: "include",
  }),
  tagTypes: ["Location"],
  endpoints: (builder) => ({
    getLocations: builder.query({
      query: () => `/location`,
      providesTags: ["Location"],
    }),
    getLocationById: builder.query({
      query: (id) => `/location/${id}`,
      providesTags: ["Location"],
    }),
    addLocation: builder.mutation({
      query: (data) => ({
        url: `location`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Location"],
    }),
    getLocation: builder.query({
      query: ({ name = "", category = "", sort = "" } = {}) => {
        const params = new URLSearchParams();
        if (name) params.set("name", name);
        if (category) params.set("category", category);
        if (sort) params.set("sort", sort);
        return `/location/filter?${params.toString()}`;
      },
      providesTags: ["Location"],
    }),
    favoriteLocation: builder.mutation({
      query: (id) => ({
        url: `location/${id}`,
        method: "PATCH",
      }),
      invalidatesTags: ["Location"],
    }),
  }),
});

export const {
  useGetLocationsQuery,
  useGetLocationByIdQuery,
  useGetLocationQuery,
  useFavoriteLocationMutation,
  useAddLocationMutation,
} = locationApi;
