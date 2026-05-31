import { queryOptions, useQuery } from "@tanstack/react-query";
import { getMe } from "@/lib/sap.functions";

export const meQueryOptions = queryOptions({
  queryKey: ["me"],
  queryFn: () => getMe(),
  staleTime: 30_000,
});

export function useMe() {
  return useQuery(meQueryOptions);
}
