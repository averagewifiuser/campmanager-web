import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api, errorText, publicApi } from "@/lib/api"
import { toast } from "@/lib/toast"

interface Options {
  params?: object
  enabled?: boolean
  /** Read again this often, for pages left open on a desk. */
  every?: number
}

const reader = (get: typeof api.get) => function useReader<T>(path: string, options: Options = {}) {
  return useQuery({
    queryKey: [path, options.params],
    queryFn: () => get<T>(path, options.params),
    enabled: options.enabled,
    refetchInterval: options.every,
  })
}

/** Read something as staff. */
export const useGet = reader(api.get)

/** Read something without a staff sign-in. */
export const usePublicGet = reader(publicApi.get)

/** Read one page of a long list, keeping the last page on screen while the next one loads. */
export function usePage<T>(path: string, params: object) {
  return useQuery({
    queryKey: [path, params],
    queryFn: () => api.page<T>(path, params),
    placeholderData: keepPreviousData,
  })
}

interface SaveOptions<Result, Input> {
  /** Shown in a short message when it worked. */
  done?: string | ((result: Result, input: Input) => string)
  onDone?: (result: Result, input: Input) => void
  /** Forms show their own problem beside the button; everything else uses a message. */
  showsOwnError?: boolean
  /** Set when nothing on screen can change, or reading it again would fail: an offered place works once. */
  keepsPage?: boolean
}

/** Change something, then read everything on screen again so no number is left out of date. */
export function useSave<Input = void, Result = unknown>(
  send: (input: Input) => Promise<Result>,
  { done, onDone, showsOwnError, keepsPage }: SaveOptions<Result, Input> = {},
) {
  const queries = useQueryClient()
  return useMutation({
    mutationFn: send,
    onSuccess: (result, input) => {
      if (!keepsPage) void queries.invalidateQueries()
      if (done) toast({ text: typeof done === "string" ? done : done(result, input) })
      onDone?.(result, input)
    },
    onError: (error) => {
      if (!showsOwnError) toast({ text: errorText(error), isError: true })
    },
  })
}
