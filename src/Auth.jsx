
import { useState } from 'react'
import { supabase } from './supabase'

export default function Auth({ onLogin }) {
  const [isSignup, setIsSignup] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    try {
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        })

        if (error) throw error

        if (data.session) {
          onLogin(data.session.user)
        } else {
          setMessage('Signup successful. Please verify your email.')
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (error) throw error

        onLogin(data.user)
      }
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-5">
      <div className="bg-white w-full max-w-md p-7 rounded-3xl shadow-lg">

        <div className="text-center mb-8">
          <div className="text-5xl mb-4">🏪</div>

          <h1 className="text-2xl font-bold text-blue-950">
            Shop Credit Manager
          </h1>

          <p className="text-slate-500 mt-2">
            {isSignup ? 'Create your admin account' : 'Welcome back!'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">

          <div>
            <label className="text-sm font-semibold">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full border rounded-xl p-3 mt-2"
              placeholder="Enter your email"
              required
            />
          </div>

          <div>
            <label className="text-sm font-semibold">Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full border rounded-xl p-3 mt-2"
              placeholder="Minimum 8 characters"
              minLength={8}
              required
            />
          </div>

          {message && (
            <p className="text-sm text-red-600 break-words">
              {message}
            </p>
          )}

          <button
            disabled={loading}
            className="w-full bg-blue-950 text-white p-3 rounded-xl font-semibold disabled:opacity-50"
          >
            {loading ? 'Please wait...' : isSignup ? 'Create Account' : 'Login'}
          </button>

        </form>

        <button
          onClick={() => {
            setIsSignup(!isSignup)
            setMessage('')
          }}
          className="w-full text-blue-900 text-sm mt-6"
        >
          {isSignup
            ? 'Already have an account? Login'
            : "Don't have an account? Sign Up"}
        </button>

      </div>
    </div>
  )
}
