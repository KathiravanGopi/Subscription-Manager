import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import axiosInstance from '../config/axiosInstance'

const normalize = (x) => ({ ...x, id: x?._id || x?.id })

// Preserve the server's error body ({ message, code, ... }) so the UI can
// react to e.g. 409 { code: 'DUPLICATE' }.
const reject = (error, fallback, rejectWithValue) =>
  rejectWithValue(error.response?.data || { message: fallback })

export const fetchSubs = createAsyncThunk(
  'subscriptions/fetchSubs',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get('/subscriptions')
      const list = Array.isArray(response.data)
        ? response.data
        : response.data?.subscriptions || []
      return list.map(normalize)
    } catch (error) {
      return reject(error, 'Error fetching subscriptions', rejectWithValue)
    }
  },
)

export const postSubs = createAsyncThunk(
  'subscriptions/postSubs',
  async (subData, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.post('/subscriptions', subData)
      return normalize(response.data?.subscription || response.data)
    } catch (error) {
      return reject(error, 'Error creating subscription', rejectWithValue)
    }
  },
)

export const updateSubs = createAsyncThunk(
  'subscriptions/updateSubs',
  async ({ id, subData }, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.put(`/subscriptions/${id}`, subData)
      return normalize(response.data?.subscription || response.data)
    } catch (error) {
      return reject(error, 'Error updating subscription', rejectWithValue)
    }
  },
)

export const deleteSubs = createAsyncThunk(
  'subscriptions/deleteSubs',
  async (id, { rejectWithValue }) => {
    try {
      await axiosInstance.delete(`/subscriptions/${id}`)
      return { id }
    } catch (error) {
      return reject(error, 'Error deleting subscription', rejectWithValue)
    }
  },
)

const subsSlice = createSlice({
  name: 'subscriptions',
  initialState: { subs: [], loading: false, error: null, loaded: false },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchSubs.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchSubs.fulfilled, (state, action) => {
        state.loading = false
        state.loaded = true
        state.subs = action.payload
      })
      .addCase(fetchSubs.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload?.message || 'Failed to fetch subscriptions'
      })
      .addCase(postSubs.pending, (state) => {
        state.error = null
      })
      .addCase(postSubs.fulfilled, (state, action) => {
        if (action.payload?.id) state.subs.push(action.payload)
      })
      .addCase(postSubs.rejected, (state, action) => {
        state.error = action.payload?.message || 'Failed to create subscription'
      })
      .addCase(updateSubs.fulfilled, (state, action) => {
        const index = state.subs.findIndex((sub) => sub.id === action.payload.id)
        if (index !== -1) state.subs[index] = { ...state.subs[index], ...action.payload }
      })
      .addCase(updateSubs.rejected, (state, action) => {
        state.error = action.payload?.message || 'Failed to update subscription'
      })
      .addCase(deleteSubs.fulfilled, (state, action) => {
        state.subs = state.subs.filter((sub) => sub.id !== action.payload.id)
      })
      .addCase(deleteSubs.rejected, (state, action) => {
        state.error = action.payload?.message || 'Failed to delete subscription'
      })
  },
})

export const selectSubs = (state) => state.subscriptions.subs
export const selectLoading = (state) => state.subscriptions.loading
export const selectError = (state) => state.subscriptions.error
export const selectLoaded = (state) => state.subscriptions.loaded

export default subsSlice.reducer
