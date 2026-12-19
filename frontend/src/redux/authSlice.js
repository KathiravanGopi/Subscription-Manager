import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import axiosInstance from '../config/axiosInstance'

// Bootstrap from localStorage (only user data, not token)
const storedUser =
  typeof localStorage !== 'undefined' ? localStorage.getItem('auth_user') : null

const errMsg = (err, fallback) =>
  err.response?.data?.message ||
  (err.request ? 'Could not reach the server. Check your connection and try again.' : fallback)

const storeSession = (data) => {
  if (data?.token) localStorage.setItem('auth_token', data.token)
  if (data?.user) localStorage.setItem('auth_user', JSON.stringify(data.user))
}

const clearSession = () => {
  localStorage.removeItem('auth_token')
  localStorage.removeItem('auth_user')
}

// Login accepts an email address or a phone number as `identifier`.
export const login = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const res = await axiosInstance.post('/auth/login', credentials)
    storeSession(res.data)
    return res.data // { user, token }
  } catch (err) {
    return rejectWithValue(errMsg(err, 'Login failed'))
  }
})

export const register = createAsyncThunk('auth/register', async (payload, { rejectWithValue }) => {
  try {
    const res = await axiosInstance.post('/auth/register', payload)
    storeSession(res.data)
    return res.data // { user, token }
  } catch (err) {
    return rejectWithValue(errMsg(err, 'Registration failed'))
  }
})

export const logoutUser = createAsyncThunk('auth/logout', async () => {
  try {
    await axiosInstance.post('/auth/logout')
  } catch {
    // Local sign-out must succeed even if the server call fails.
  }
  clearSession()
  return true
})

export const checkAuth = createAsyncThunk('auth/check', async (_, { rejectWithValue }) => {
  // No token → definitely signed out; skip the doomed request.
  if (!localStorage.getItem('auth_token')) return rejectWithValue('Not signed in')
  try {
    const res = await axiosInstance.get('/auth/check')
    storeSession(res.data)
    return res.data // { user }
  } catch (err) {
    return rejectWithValue(errMsg(err, 'Authentication check failed'))
  }
})

// Direct password change (signed in): current + new password.
export const resetPassword = createAsyncThunk(
  'auth/resetPassword',
  async (passwordData, { rejectWithValue }) => {
    try {
      const res = await axiosInstance.put('/auth/reset-password', passwordData)
      return res.data // { message }
    } catch (err) {
      return rejectWithValue(errMsg(err, 'Failed to change password'))
    }
  },
)

// Direct email change (signed in): new email + current password.
// The user is signed out afterwards and logs in again with the new email.
export const resetUsername = createAsyncThunk(
  'auth/resetUsername',
  async (emailData, { rejectWithValue }) => {
    try {
      const res = await axiosInstance.put('/auth/reset-username', emailData)
      return res.data // { message }
    } catch (err) {
      return rejectWithValue(errMsg(err, 'Failed to update email'))
    }
  },
)

export const deleteAccount = createAsyncThunk(
  'auth/deleteAccount',
  async (_, { rejectWithValue }) => {
    try {
      const res = await axiosInstance.delete('/auth/delete-account')
      clearSession()
      return res.data // { message }
    } catch (err) {
      return rejectWithValue(errMsg(err, 'Failed to delete account'))
    }
  },
)

// Forgot password: request a reset link by email. The UI always shows a
// generic success message so account existence is never revealed.
export const forgotPassword = createAsyncThunk(
  'auth/forgotPassword',
  async (data, { rejectWithValue }) => {
    try {
      const res = await axiosInstance.post('/auth/forgot-password', data)
      return res.data // { message }
    } catch (err) {
      return rejectWithValue(errMsg(err, 'Failed to send reset email'))
    }
  },
)

// Reset password from the emailed link (?token=...).
export const resetPasswordWithToken = createAsyncThunk(
  'auth/resetPasswordWithToken',
  async (data, { rejectWithValue }) => {
    try {
      const res = await axiosInstance.post('/auth/reset-password-token', data)
      return res.data // { message }
    } catch (err) {
      return rejectWithValue(errMsg(err, 'Failed to reset password'))
    }
  },
)

const signedIn = (state, action) => {
  state.loading = false
  state.isAuthenticated = true
  state.user = action.payload?.user || state.user
}

const signedOut = (state) => {
  state.loading = false
  state.isAuthenticated = false
  state.user = null
  clearSession()
}

const pending = (state) => {
  state.loading = true
  state.error = null
}

const rejected = (fallback) => (state, action) => {
  state.loading = false
  state.error = action.payload || fallback
}

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: storedUser ? JSON.parse(storedUser) : null,
    isAuthenticated: false,
    loading: false,
    error: null,
    isChecking: true,
  },
  reducers: {
    clearError(state) {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, pending)
      .addCase(login.fulfilled, signedIn)
      .addCase(login.rejected, (state, action) => {
        state.isAuthenticated = false
        rejected('Login failed')(state, action)
      })
      .addCase(register.pending, pending)
      .addCase(register.fulfilled, signedIn)
      .addCase(register.rejected, (state, action) => {
        state.isAuthenticated = false
        rejected('Registration failed')(state, action)
      })
      .addCase(logoutUser.fulfilled, signedOut)
      .addCase(logoutUser.rejected, signedOut)
      .addCase(checkAuth.pending, (state) => {
        state.isChecking = true
      })
      .addCase(checkAuth.fulfilled, (state, action) => {
        state.isChecking = false
        signedIn(state, action)
      })
      .addCase(checkAuth.rejected, (state) => {
        state.isChecking = false
        signedOut(state)
      })
      .addCase(resetPassword.pending, pending)
      .addCase(resetPassword.fulfilled, (state) => {
        state.loading = false
      })
      .addCase(resetPassword.rejected, rejected('Failed to change password'))
      .addCase(resetUsername.pending, pending)
      .addCase(resetUsername.fulfilled, signedOut)
      .addCase(resetUsername.rejected, rejected('Failed to update email'))
      .addCase(deleteAccount.pending, pending)
      .addCase(deleteAccount.fulfilled, signedOut)
      .addCase(deleteAccount.rejected, rejected('Failed to delete account'))
      .addCase(forgotPassword.pending, pending)
      .addCase(forgotPassword.fulfilled, (state) => {
        state.loading = false
      })
      .addCase(forgotPassword.rejected, rejected('Failed to send reset email'))
      .addCase(resetPasswordWithToken.pending, pending)
      .addCase(resetPasswordWithToken.fulfilled, (state) => {
        state.loading = false
      })
      .addCase(resetPasswordWithToken.rejected, rejected('Failed to reset password'))
  },
})

export const { clearError } = authSlice.actions

export const selectAuth = (state) => state.auth
export const selectAuthUser = (state) => state.auth.user
export const selectIsAuthenticated = (state) => state.auth.isAuthenticated
export const selectAuthLoading = (state) => state.auth.loading
export const selectAuthError = (state) => state.auth.error
export const selectIsChecking = (state) => state.auth.isChecking

export default authSlice.reducer
