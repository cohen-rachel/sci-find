import axios from "axios";
import {
  CollectRequest,
  CollectResponse,
  OverviewResponse,
  ScientistDetailResponse,
  ScientistsResponse,
} from "@/types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export const api = {
  listScientists: async (): Promise<ScientistsResponse> => {
    const { data } = await apiClient.get<ScientistsResponse>("/scientists");
    return data;
  },
  getScientist: async (name: string): Promise<ScientistDetailResponse> => {
    const { data } = await apiClient.get<ScientistDetailResponse>(
      `/scientists/${encodeURIComponent(name)}`,
    );
    return data;
  },
  getOverview: async (): Promise<OverviewResponse> => {
    const { data } = await apiClient.get<OverviewResponse>("/stats/overview");
    return data;
  },
  collect: async (payload: CollectRequest): Promise<CollectResponse> => {
    const { data } = await apiClient.post<CollectResponse>("/collect", payload);
    return data;
  },
};

