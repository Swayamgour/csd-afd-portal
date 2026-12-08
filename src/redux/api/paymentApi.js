import { api } from '../baseApi';

export const paymentApi = api.injectEndpoints({
  endpoints: (builder) => ({
    // Gateways the beneficiary can pick at checkout: [{ gateway:'NDML'|'SBIEPAY', label, enabled, available, reason }]
    getPaymentGateways: builder.query({
      query: () => '/payments/gateways',
      transformResponse: (response) => (Array.isArray(response?.data) ? response.data : Array.isArray(response) ? response : []),
      keepUnusedDataFor: 60,
    }),

    // body: { demandId, gateway?, idempotencyKey? } -> { paymentId, paymentNo, amount, currency, status, gateway, gatewayOrderId, checkout, demandId }
    createPayment: builder.mutation({
      query: (body) => ({
        url: '/payments/initiate',
        method: 'POST',
        body,
      }),
      transformResponse: (response) => response?.data || response,
      invalidatesTags: ['Payment', 'Demand'],
    }),

    getPayments: builder.query({
      query: (params = {}) => ({
        url: '/payments',
        params,
      }),
      transformResponse: (response) => {
        const items = Array.isArray(response?.data)
          ? response.data
          : Array.isArray(response?.data?.items)
          ? response.data.items
          : Array.isArray(response)
          ? response
          : [];
        const meta = response?.meta || {};
        return { items, meta };
      },
      providesTags: ['Payment'],
    }),

    getPaymentById: builder.query({
      query: (id) => `/payments/${id}`,
      transformResponse: (response) => response?.data || response,
      providesTags: (_result, _error, id) => [{ type: 'Payment', id }, 'Payment'],
    }),

    // Polled by the result page after the browser returns from NSDL SurePay / SBIePay
    getPaymentStatus: builder.query({
      query: (id) => `/payments/${id}/status`,
      transformResponse: (response) => response?.data || response,
      providesTags: (_r, _e, id) => [{ type: 'Payment', id }],
    }),

    // Manual "Check status" / "Reconcile" button: queries the gateway status API again
    reverifyGatewayPayment: builder.mutation({
      query: (id) => ({ url: `/payments/${id}/verify`, method: 'POST', body: {} }),
      transformResponse: (response) => response?.data || response,
      invalidatesTags: ['Payment', 'Demand', 'Order', 'Dashboard'],
    }),

    // Admin refund registry & processing
    getRefunds: builder.query({
      query: (params = {}) => ({ url: '/payments/refunds', params }),
      transformResponse: (response) => {
        const items = Array.isArray(response?.data) ? response.data : Array.isArray(response?.data?.items) ? response.data.items : [];
        return { items, meta: response?.meta || {} };
      },
      providesTags: ['Payment'],
    }),

    refundPayment: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/payments/${id}/refund`, method: 'POST', body }),
      transformResponse: (response) => response?.data || response,
      invalidatesTags: ['Payment', 'Demand', 'Order', 'Dashboard'],
    }),

    completeRefund: builder.mutation({
      query: ({ refundId, ...body }) => ({ url: `/payments/refunds/${refundId}/complete`, method: 'POST', body }),
      transformResponse: (response) => response?.data || response,
      invalidatesTags: ['Payment', 'Demand', 'Order', 'Dashboard'],
    }),

    // dev / UAT only (when PAYMENT_PROVIDER=mock)
    mockCompletePayment: builder.mutation({
      query: (body) => ({ url: '/payments/mock/complete', method: 'POST', body }),
      transformResponse: (response) => response?.data || response,
      invalidatesTags: ['Payment', 'Demand', 'Order', 'Dashboard'],
    }),

    submitDirectTransfer: builder.mutation({
      query: (body) => ({
        url: '/payments/direct-transfer',
        method: 'POST',
        body,
      }),
      transformResponse: (response) => response?.data || response,
      invalidatesTags: ['Payment', 'Demand', 'Order', 'Dashboard'],
    }),
  }),
});

export const {
  useGetPaymentGatewaysQuery,
  useGetPaymentStatusQuery,
  useReverifyGatewayPaymentMutation,
  useGetRefundsQuery,
  useRefundPaymentMutation,
  useCompleteRefundMutation,
  useMockCompletePaymentMutation,
  useCreatePaymentMutation,
  useSubmitDirectTransferMutation,
  useGetPaymentsQuery,
  useGetPaymentByIdQuery,
} = paymentApi;
