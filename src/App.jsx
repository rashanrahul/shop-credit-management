import { useEffect, useState } from 'react'
import Auth from './Auth'
import { supabase } from './supabase'
import {
  Home,
  Users,
  CreditCard,
  BarChart3,
  Plus,
  Search,
  Phone,
  UserPlus,
} from 'lucide-react'

const money = (value) =>
  Number(value || 0).toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

function App() {
  const [page, setPage] = useState('home')
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

  const [customers, setCustomers] = useState([])
  const [creditTransactions, setCreditTransactions] = useState([])
  const [repayments, setRepayments] = useState([])
  const [customerBalances, setCustomerBalances] = useState({})

  const [search, setSearch] = useState('')
  const [customerFilter, setCustomerFilter] = useState('all')
  const [showCustomerForm, setShowCustomerForm] = useState(false)
  const [editingCustomerId, setEditingCustomerId] = useState(null)
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [customerAddress, setCustomerAddress] = useState('')

  const [selectedCustomer, setSelectedCustomer] = useState('')
  const [creditAmount, setCreditAmount] = useState('')
  const [creditDescription, setCreditDescription] = useState('')
  const [creditLoading, setCreditLoading] = useState(false)
  const [editingCreditId, setEditingCreditId] = useState(null)

  const [repaymentCustomer, setRepaymentCustomer] = useState('')
  const [repaymentAmount, setRepaymentAmount] = useState('')
  const [repaymentDescription, setRepaymentDescription] = useState('')
  const [repaymentLoading, setRepaymentLoading] = useState(false)

  const [statementCustomer, setStatementCustomer] = useState(null)

  useEffect(() => {
    let mounted = true

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return
      if (error) console.error('Session error:', error.message)
      setSession(data?.session || null)
      setAuthLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (!mounted) return
        setSession(nextSession)
        setAuthLoading(false)
      }
    )

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!session?.user?.id) return

    loadCustomers()
    loadBalances()
    loadCredits()
    loadRepayments()
  }, [session?.user?.id])

  const loadCustomers = async () => {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Customer loading error:', error.message)
      alert('Unable to load customers')
      return
    }

    setCustomers(data || [])
  }

  const loadCredits = async () => {
    const { data, error } = await supabase
      .from('credit_transactions')
      .select('*')
      .order('transaction_date', { ascending: false })

    if (error) {
      console.error('Credit loading error:', error.message)
      return
    }

    setCreditTransactions(data || [])
  }

  const loadRepayments = async () => {
    const { data, error } = await supabase
      .from('repayments')
      .select('*')
      .order('payment_date', { ascending: false })

    if (error) {
      console.error('Repayment loading error:', error.message)
      return
    }

    setRepayments(data || [])
  }

  const loadBalances = async () => {
    const [creditResult, repaymentResult] = await Promise.all([
      supabase.from('credit_transactions').select('customer_id, amount'),
      supabase.from('repayments').select('customer_id, amount'),
    ])

    if (creditResult.error || repaymentResult.error) {
      console.error(
        'Balance loading error:',
        creditResult.error?.message || repaymentResult.error?.message
      )
      return
    }

    const balances = {}

    for (const item of creditResult.data || []) {
      balances[item.customer_id] =
        (balances[item.customer_id] || 0) + Number(item.amount || 0)
    }

    for (const item of repaymentResult.data || []) {
      balances[item.customer_id] =
        (balances[item.customer_id] || 0) - Number(item.amount || 0)
    }

    setCustomerBalances(balances)
  }

  const resetCustomerForm = () => {
    setEditingCustomerId(null)
    setCustomerName('')
    setCustomerPhone('')
    setCustomerAddress('')
    setShowCustomerForm(false)
  }

  const saveCustomer = async (event) => {
    event.preventDefault()

    if (!customerName.trim() || !customerPhone.trim()) {
      alert('Name and phone are required')
      return
    }

    const { data: { user }, error: userError } =
      await supabase.auth.getUser()

    if (userError || !user) {
      alert('Please login first')
      return
    }

    const values = {
      name: customerName.trim(),
      phone: customerPhone.trim(),
      address: customerAddress.trim() || null,
    }

    let query
    if (editingCustomerId) {
      query = supabase
        .from('customers')
        .update(values)
        .eq('id', editingCustomerId)
        .eq('user_id', user.id)
    } else {
      query = supabase
        .from('customers')
        .insert({ ...values, user_id: user.id })
    }

    const { data, error } = await query.select().single()

    if (error) {
      alert(error.code === '23505' ? 'This phone number already exists' : error.message)
      return
    }

    setCustomers((current) =>
      editingCustomerId
        ? current.map((customer) =>
            customer.id === editingCustomerId ? data : customer
          )
        : [data, ...current]
    )

    alert(editingCustomerId
      ? 'Customer updated successfully!'
      : 'Customer saved successfully!')
    resetCustomerForm()
  }

  const editCustomer = (customer) => {
    setEditingCustomerId(customer.id)
    setCustomerName(customer.name || '')
    setCustomerPhone(customer.phone || '')
    setCustomerAddress(customer.address || '')
    setShowCustomerForm(true)
  }

  const deleteCustomer = async (customerId) => {
    if (!window.confirm('Are you sure you want to delete this customer?')) return

    const { data: { user }, error: userError } =
      await supabase.auth.getUser()

    if (userError || !user) {
      alert('Please login first')
      return
    }

    const { error } = await supabase
      .from('customers')
      .delete()
      .eq('id', customerId)
      .eq('user_id', user.id)

    if (error) {
      alert(error.message)
      return
    }

    setCustomers((current) =>
      current.filter((customer) => customer.id !== customerId)
    )
    if (statementCustomer?.id === customerId) setStatementCustomer(null)
    await Promise.all([loadBalances(), loadCredits(), loadRepayments()])
    alert('Customer deleted successfully!')
  }

  const resetCreditForm = () => {
    setEditingCreditId(null)
    setSelectedCustomer('')
    setCreditAmount('')
    setCreditDescription('')
  }

  const editCredit = (credit) => {
    setEditingCreditId(credit.id)
    setSelectedCustomer(credit.customer_id)
    setCreditAmount(String(credit.amount))
    setCreditDescription(credit.description || '')
    setPage('credit')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const saveCredit = async (event) => {
    event.preventDefault()
    const amount = Number(creditAmount)

    if (!selectedCustomer || !Number.isFinite(amount) || amount <= 0) {
      alert('Please select a customer and enter a valid amount')
      return
    }

    setCreditLoading(true)
    try {
      const { data: { user }, error: userError } =
        await supabase.auth.getUser()

      if (userError || !user) throw new Error('Please login first')

      const values = {
        customer_id: selectedCustomer,
        amount,
        description: creditDescription.trim() || null,
      }

      let query
      if (editingCreditId) {
        query = supabase
          .from('credit_transactions')
          .update(values)
          .eq('id', editingCreditId)
          .eq('user_id', user.id)
      } else {
        query = supabase
          .from('credit_transactions')
          .insert({ ...values, user_id: user.id })
      }

      const { error } = await query

      if (error) throw error

      setSelectedCustomer('')
      setCreditAmount('')
      setCreditDescription('')
      setEditingCreditId(null)
      await Promise.all([loadBalances(), loadCredits()])
      alert(editingCreditId
        ? 'Credit updated successfully!'
        : 'Credit saved successfully!')
    } catch (error) {
      alert(error.message)
    } finally {
      setCreditLoading(false)
    }
  }

  const saveRepayment = async (event) => {
    event.preventDefault()
    const amount = Number(repaymentAmount)
    const balance = Number(customerBalances[repaymentCustomer] || 0)

    if (!repaymentCustomer || !Number.isFinite(amount) || amount <= 0) {
      alert('Please select a customer and enter a valid amount')
      return
    }

    if (amount > balance) {
      alert('Repayment cannot exceed the outstanding balance')
      return
    }

    setRepaymentLoading(true)
    try {
      const { data: { user }, error: userError } =
        await supabase.auth.getUser()

      if (userError || !user) throw new Error('Please login first')

      const { error } = await supabase
        .from('repayments')
        .insert({
          user_id: user.id,
          customer_id: repaymentCustomer,
          amount,
          description: repaymentDescription.trim() || null,
        })

      if (error) throw error

      setRepaymentCustomer('')
      setRepaymentAmount('')
      setRepaymentDescription('')
      await Promise.all([loadBalances(), loadRepayments()])
      alert('Repayment saved successfully!')
    } catch (error) {
      alert(error.message)
    } finally {
      setRepaymentLoading(false)
    }
  }

  const totalCredit = creditTransactions.reduce(
    (total, item) => total + Number(item.amount || 0),
    0
  )
  const totalRepayments = repayments.reduce(
    (total, item) => total + Number(item.amount || 0),
    0
  )
  const totalOutstanding = Object.values(customerBalances).reduce(
    (total, balance) => total + Number(balance || 0),
    0
  )
  const recentTransactions = [
    ...creditTransactions.map((item) => ({
      ...item,
      type: 'Credit',
      date: item.transaction_date,
    })),
    ...repayments.map((item) => ({
      ...item,
      type: 'Repayment',
      date: item.payment_date,
    })),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5)

  const filteredCustomers = customers.filter((customer) => {
  const matchesSearch =
    `${customer.name || ''} ${customer.phone || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())

  const balance = Number(customerBalances[customer.id] || 0)

  const matchesFilter =
    customerFilter === 'all' ||
    (customerFilter === 'outstanding' && balance > 0) ||
    (customerFilter === 'paid' && balance <= 0)

  return matchesSearch && matchesFilter
})

  if (authLoading) {
    return <div className="p-10 text-center">Loading...</div>
  }

  if (!session) {
    return <Auth onLogin={() => {}} />
  }

  return (
    <div className="min-h-screen bg-slate-100 pb-24">
      <header className="bg-blue-950 text-white px-5 pt-8 pb-8 rounded-b-3xl">
        <p className="text-blue-200 text-sm">Shop Credit Manager</p>
        <h1 className="text-2xl font-bold mt-2">
          {page === 'home'
            ? 'Dashboard'
            : page === 'customers'
              ? 'Customers'
              : page === 'credit'
                ? 'Credit Management'
                : page === 'repayment'
                  ? 'Repayment Management'
                  : 'Reports'}
        </h1>
      </header>

      <main className="px-4 -mt-3">
        {page === 'home' && (
          <div className="space-y-4">
            <div className="bg-white p-5 rounded-2xl shadow-sm">
              <p className="text-slate-500 text-sm">Total Customers</p>
              <h2 className="text-3xl font-bold text-blue-950 mt-2">
                {customers.length}
              </h2>
              <button
                onClick={() => setPage('customers')}
                className="mt-4 bg-blue-950 text-white px-5 py-3 rounded-xl w-full"
              >
                View Customers
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white p-4 rounded-2xl shadow-sm">
                <p className="text-xs text-slate-500">Total Credit</p>
                <h3 className="text-lg font-bold text-red-600 mt-2">
                  Rs. {money(totalCredit)}
                </h3>
              </div>
              <div className="bg-white p-4 rounded-2xl shadow-sm">
                <p className="text-xs text-slate-500">Total Repayments</p>
                <h3 className="text-lg font-bold text-green-600 mt-2">
                  Rs. {money(totalRepayments)}
                </h3>
              </div>
              <div className="bg-white p-4 rounded-2xl shadow-sm col-span-2">
                <p className="text-xs text-slate-500">Outstanding Balance</p>
                <h3 className="text-2xl font-bold text-blue-950 mt-2">
                  Rs. {money(totalOutstanding)}
                </h3>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl shadow-sm">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-blue-950">Recent Transactions</h3>
                <span className="text-xs text-slate-400">Latest 5</span>
              </div>
              {recentTransactions.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-5">
                  No transactions yet.
                </p>
              ) : (
                <div className="space-y-4">
                  {recentTransactions.map((item) => {
                    const customer = customers.find(
                      (candidate) => candidate.id === item.customer_id
                    )
                    return (
                      <div
                        key={`${item.type}-${item.id}`}
                        className="flex justify-between items-center border-b border-slate-100 pb-3 last:border-0"
                      >
                        <div>
                          <p className="font-medium text-slate-800">
                            {customer?.name || 'Unknown Customer'}
                          </p>
                          <p className="text-xs text-slate-400 mt-1">
                            {item.type} • {item.description || 'No description'}
                          </p>
                          <p className="text-xs text-slate-400 mt-1">
                            {item.date
                              ? new Date(item.date).toLocaleDateString('en-LK')
                              : ''}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <div className="flex flex-col items-end gap-2">
                            <p
                              className={`font-bold text-sm ${
                                item.type === 'Credit'
                                  ? 'text-red-600'
                                  : 'text-green-600'
                              }`}
                            >
                              {item.type === 'Credit' ? '+' : '-'}Rs. {money(item.amount)}
                            </p>
                            {item.type === 'Credit' && (
                              <button
                                type="button"
                                onClick={() => editCredit(item)}
                                className="bg-blue-100 text-blue-900 px-2 py-1 rounded-lg text-xs font-semibold"
                              >
                                Edit
                              </button>
                            )}
                          </div>
                          {item.type === 'Credit' && (
                            <button
                              type="button"
                              onClick={() => editCredit(item)}
                              className="bg-blue-100 text-blue-900 px-2 py-1 rounded-lg text-xs font-semibold"
                            >
                              Edit
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {page === 'customers' && (
          <>
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-bold text-lg">Customer List</h2>
              <button
                onClick={() => {
                  resetCustomerForm()
                  setShowCustomerForm(true)
                }}
                className="bg-blue-950 text-white p-3 rounded-xl"
              >
                <Plus size={20} />
              </button>
            </div>

            <div className="bg-white rounded-xl flex items-center px-4 mb-4">
              <Search size={20} className="text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name or phone..."
                className="p-3 w-full outline-none"
              />
            </div>

              
<div className="flex gap-2 mb-4 overflow-x-auto">
  <button
    onClick={() => setCustomerFilter('all')}
    className={`px-4 py-2 rounded-xl text-sm whitespace-nowrap ${
      customerFilter === 'all'
        ? 'bg-blue-950 text-white'
        : 'bg-white text-blue-950'
    }`}
  >
    All Customers
  </button>

  <button
    onClick={() => setCustomerFilter('outstanding')}
    className={`px-4 py-2 rounded-xl text-sm whitespace-nowrap ${
      customerFilter === 'outstanding'
        ? 'bg-blue-950 text-white'
        : 'bg-white text-blue-950'
    }`}
  >
    With Outstanding
  </button>

  <button
    onClick={() => setCustomerFilter('paid')}
    className={`px-4 py-2 rounded-xl text-sm whitespace-nowrap ${
      customerFilter === 'paid'
        ? 'bg-blue-950 text-white'
        : 'bg-white text-blue-950'
    }`}
  >
    Fully Paid
  </button>
</div>


            {showCustomerForm && (
              <form
                onSubmit={saveCustomer}
                className="bg-white rounded-2xl p-4 mb-4 shadow-sm"
              >
                <h3 className="font-bold text-lg mb-4">
                  {editingCustomerId ? 'Edit Customer' : 'Add New Customer'}
                </h3>
                <input
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  placeholder="Customer Name *"
                  className="w-full border rounded-xl p-3 mb-3"
                  required
                />
                <input
                  value={customerPhone}
                  onChange={(event) => setCustomerPhone(event.target.value)}
                  placeholder="Mobile Number *"
                  type="tel"
                  className="w-full border rounded-xl p-3 mb-3"
                  required
                />
                <input
                  value={customerAddress}
                  onChange={(event) => setCustomerAddress(event.target.value)}
                  placeholder="Address (Optional)"
                  className="w-full border rounded-xl p-3 mb-4"
                />
                <div className="flex gap-2">
                  <button className="bg-blue-950 text-white rounded-xl p-3 flex-1">
                    {editingCustomerId ? 'Update Customer' : 'Save Customer'}
                  </button>
                  <button
                    type="button"
                    onClick={resetCustomerForm}
                    className="bg-slate-200 rounded-xl p-3"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {filteredCustomers.length === 0 ? (
              <div className="bg-white p-8 rounded-2xl text-center">
                <UserPlus size={35} className="mx-auto text-slate-400" />
                <p className="font-semibold mt-3">No Customers Found</p>
                <p className="text-sm text-slate-400 mt-1">
                  Add your first customer
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredCustomers.map((customer) => (
                  <div key={customer.id} className="bg-white rounded-2xl p-4 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="bg-blue-100 p-3 rounded-full">
                        <Users className="text-blue-900" />
                      </div>
                      <div className="flex-1">
                        <p className="font-bold">{customer.name}</p>
                        <p className="text-sm text-slate-500 flex gap-1 items-center">
                          <Phone size={13} />
                          {customer.phone}
                        </p>
                        {customer.address && (
                          <p className="text-xs text-slate-400 mt-1">
                            {customer.address}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <p className="text-sm font-bold text-red-600">
                          Rs. {money(customerBalances[customer.id] || 0)}
                        </p>
                        <button
                          type="button"
                          onClick={() => editCustomer(customer)}
                          className="bg-blue-100 text-blue-900 px-3 py-2 rounded-lg text-sm font-semibold"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCustomer(customer.id)}
                          className="bg-red-100 text-red-700 px-3 py-2 rounded-lg text-sm font-semibold"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {page === 'credit' && (
          <div className="bg-white rounded-2xl p-5 shadow-sm">
            <h2 className="font-bold text-lg mb-4">
              {editingCreditId ? 'Edit Credit' : 'Add New Credit'}
            </h2>
            <form onSubmit={saveCredit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Select Customer
                </label>
                <select
                  value={selectedCustomer}
                  onChange={(event) => setSelectedCustomer(event.target.value)}
                  className="w-full border rounded-xl p-3"
                  required
                >
                  <option value="">Choose Customer</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name} - {customer.phone}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Credit Amount (LKR)
                </label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={creditAmount}
                  onChange={(event) => setCreditAmount(event.target.value)}
                  className="w-full border rounded-xl p-3"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Description
                </label>
                <textarea
                  value={creditDescription}
                  onChange={(event) => setCreditDescription(event.target.value)}
                  className="w-full border rounded-xl p-3"
                  rows="3"
                />
              </div>
              <button
                type="submit"
                disabled={creditLoading}
                className="bg-blue-950 text-white w-full p-3 rounded-xl font-semibold disabled:opacity-50"
              >
                {creditLoading
                  ? 'Saving...'
                  : editingCreditId
                    ? 'Update Credit'
                    : 'Save Credit'}
              </button>
              {editingCreditId && (
                <button
                  type="button"
                  onClick={resetCreditForm}
                  className="bg-slate-200 text-slate-700 w-full p-3 rounded-xl font-semibold"
                >
                  Cancel Edit
                </button>
              )}
            </form>

            <div className="mt-6 border-t pt-5">
              <h3 className="font-bold text-lg mb-4">Credit Transaction History</h3>
              {creditTransactions.length === 0 ? (
                <p className="text-center text-slate-400 py-5">
                  No credit transactions found
                </p>
              ) : (
                <div className="space-y-3">
                  {creditTransactions.map((item) => {
                    const customer = customers.find(
                      (candidate) => candidate.id === item.customer_id
                    )
                    return (
                      <div key={item.id} className="border-b pb-3 last:border-0">
                        <div className="flex justify-between gap-3">
                          <div>
                            <p className="font-semibold">
                              {customer?.name || 'Unknown Customer'}
                            </p>
                            <p className="text-xs text-slate-400">
                              {item.transaction_date
                                ? new Date(item.transaction_date).toLocaleString()
                                : ''}
                            </p>
                            {item.description && (
                              <p className="text-sm text-slate-500 mt-1">
                                {item.description}
                              </p>
                            )}
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <p className="font-bold text-red-600 whitespace-nowrap">
                              Rs. {money(item.amount)}
                            </p>
                            <button
                              type="button"
                              onClick={() => editCredit(item)}
                              className="bg-blue-100 text-blue-900 px-3 py-2 rounded-lg text-sm font-semibold"
                            >
                              Edit
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {page === 'repayment' && (
          <section className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-slate-800">Record Repayment</h2>
              <p className="text-sm text-slate-500">Record a customer's payment</p>
            </div>
            <form
              onSubmit={saveRepayment}
              className="bg-white rounded-2xl p-4 shadow-sm space-y-4"
            >
              <div>
                <label className="block text-sm font-medium mb-2">
                  Select Customer
                </label>
                <select
                  value={repaymentCustomer}
                  onChange={(event) => setRepaymentCustomer(event.target.value)}
                  className="w-full border rounded-xl p-3"
                  required
                >
                  <option value="">Choose customer</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name} - Rs. {money(customerBalances[customer.id] || 0)}
                    </option>
                  ))}
                </select>
              </div>
              {repaymentCustomer && (
                <div className="bg-blue-50 p-3 rounded-xl">
                  <p className="text-sm text-slate-600">Outstanding Balance</p>
                  <p className="text-xl font-bold text-blue-700">
                    Rs. {money(customerBalances[repaymentCustomer] || 0)}
                  </p>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Repayment Amount (Rs.)
                </label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={repaymentAmount}
                  onChange={(event) => setRepaymentAmount(event.target.value)}
                  className="w-full border rounded-xl p-3"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  Description (Optional)
                </label>
                <textarea
                  value={repaymentDescription}
                  onChange={(event) => setRepaymentDescription(event.target.value)}
                  className="w-full border rounded-xl p-3"
                  rows="3"
                />
              </div>
              <button
                type="submit"
                disabled={repaymentLoading}
                className="w-full bg-blue-700 text-white rounded-xl p-3 font-semibold disabled:opacity-50"
              >
                {repaymentLoading ? 'Saving...' : 'Save Repayment'}
              </button>
            </form>

            <div className="bg-white rounded-2xl p-4 shadow-sm">
              <h3 className="font-bold text-lg mb-4">Repayment History</h3>
              {repayments.length === 0 ? (
                <p className="text-center text-slate-400 py-5">
                  No repayments found
                </p>
              ) : (
                <div className="space-y-3">
                  {repayments.map((item) => {
                    const customer = customers.find(
                      (candidate) => candidate.id === item.customer_id
                    )
                    return (
                      <div key={item.id} className="border-b pb-3 last:border-0">
                        <div className="flex justify-between gap-3">
                          <div>
                            <p className="font-semibold">
                              {customer?.name || 'Unknown Customer'}
                            </p>
                            <p className="text-xs text-slate-400">
                              {item.payment_date
                                ? new Date(item.payment_date).toLocaleString()
                                : ''}
                            </p>
                            {item.description && (
                              <p className="text-sm text-slate-500 mt-1">
                                {item.description}
                              </p>
                            )}
                          </div>
                          <p className="font-bold text-green-600 whitespace-nowrap">
                            Rs. {money(item.amount)}
                          </p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {page === 'reports' && (
          <div className="space-y-4">
            <div className="bg-white p-5 rounded-2xl shadow-sm">
              <h3 className="font-bold text-blue-950 mb-3">Financial Reports</h3>
              <p className="text-sm text-slate-500">Total Credit</p>
              <h2 className="text-xl font-bold text-red-600 mb-4">
                Rs. {money(totalCredit)}
              </h2>
              <p className="text-sm text-slate-500">Total Repayments</p>
              <h2 className="text-xl font-bold text-green-600 mb-4">
                Rs. {money(totalRepayments)}
              </h2>
              <p className="text-sm text-slate-500">Outstanding Balance</p>
              <h2 className="text-2xl font-bold text-blue-950">
                Rs. {money(totalOutstanding)}
              </h2>
            </div>

            <div className="bg-white p-5 rounded-2xl shadow-sm">
              <h3 className="font-bold text-blue-950 mb-4">
                Customer-wise Outstanding
              </h3>
              {customers.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-4">
                  No customers found.
                </p>
              ) : (
                <div className="space-y-3">
                  {customers.map((customer) => {
                    const balance = Number(
                      customerBalances[customer.id] || 0
                    )
                    return (
                      <div
                        key={customer.id}
                        className="flex justify-between items-center gap-3 border-b border-slate-100 pb-3 last:border-0"
                      >
                        <div className="flex-1">
                          <p className="font-medium text-slate-800">
                            {customer.name}
                          </p>
                          <p className="text-xs text-slate-400">
                            {customer.phone}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStatementCustomer(customer)}
                          className="px-3 py-2 bg-blue-950 text-white text-xs rounded-lg"
                        >
                          View Statement
                        </button>
                        <p
                          className={`font-bold text-sm ${
                            balance >= 0 ? 'text-red-600' : 'text-green-600'
                          }`}
                        >
                          Rs. {money(balance)}
                        </p>
                      </div>
                    )
                  })}
                </div>
              )}

              {statementCustomer && (
                <div className="print-statement mt-5 border-t pt-5">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold text-blue-950">Customer Statement</h3>
                    <button
                      type="button"
                      onClick={() => setStatementCustomer(null)}
                      className="print-hide text-sm text-red-600 font-medium"
                    >
                      Close
                    </button>
                  </div>
                  <h4 className="font-bold text-slate-800">
                    {statementCustomer.name}
                  </h4>
                  <p className="text-sm text-slate-500">
                    {statementCustomer.phone}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-4">
                    <div className="bg-red-50 p-3 rounded-xl">
                      <p className="text-xs text-slate-500">Total Credit</p>
                      <p className="font-bold text-red-600">
                        Rs. {money(
                          creditTransactions
                            .filter(
                              (item) =>
                                item.customer_id === statementCustomer.id
                            )
                            .reduce(
                              (sum, item) => sum + Number(item.amount || 0),
                              0
                            )
                        )}
                      </p>
                    </div>
                    <div className="bg-green-50 p-3 rounded-xl">
                      <p className="text-xs text-slate-500">Total Repayments</p>
                      <p className="font-bold text-green-600">
                        Rs. {money(
                          repayments
                            .filter(
                              (item) =>
                                item.customer_id === statementCustomer.id
                            )
                            .reduce(
                              (sum, item) => sum + Number(item.amount || 0),
                              0
                            )
                        )}
                      </p>
                    </div>
                    <div className="bg-blue-50 p-3 rounded-xl">
                      <p className="text-xs text-slate-500">Outstanding</p>
                      <p className="font-bold text-blue-950">
                        Rs. {money(customerBalances[statementCustomer.id] || 0)}
                      </p>
                    </div>
                  </div>

                                    <div className="mt-5 border-t pt-5">
                    <h4 className="font-bold text-blue-950 mb-3">
                      Transaction History
                    </h4>

                    {[
                      ...creditTransactions
                        .filter(item => item.customer_id === statementCustomer.id)
                        .map(item => ({
                          ...item,
                          type: 'Credit',
                          date: item.transaction_date,
                        })),

                      ...repayments
                        .filter(item => item.customer_id === statementCustomer.id)
                        .map(item => ({
                          ...item,
                          type: 'Repayment',
                          date: item.payment_date,
                        })),
                    ]
                      .sort((a, b) => new Date(b.date) - new Date(a.date))
                      .map(item => (
                        <div
                          key={`${item.type}-${item.id}`}
                          className="flex justify-between items-center border-b py-3"
                        >
                          <div>
                            <p className="font-semibold text-slate-800">
                              {item.type}
                            </p>

                            <p className="text-xs text-slate-400">
                              {item.description || 'No description'}
                            </p>

                            <p className="text-xs text-slate-400">
                              {item.date
                                ? new Date(item.date).toLocaleDateString('en-LK')
                                : ''}
                            </p>
                          </div>

                          <p className={`font-bold ${
                            item.type === 'Credit'
                              ? 'text-red-600'
                              : 'text-green-600'
                          }`}>
                            {item.type === 'Credit' ? '+' : '-'}
                            Rs. {money(item.amount)}
                          </p>
                          {item.type === 'Credit' && (
                          <button
                            type="button"
                            onClick={() => editCredit(item)}
                            className="print-hide ml-2 px-3 py-2 bg-blue-100 text-blue-900 text-xs rounded-lg font-semibold"
                          >
                            Edit
                          </button>
                          )}
                        </div>
                      ))}

                    {creditTransactions.filter(
                      item => item.customer_id === statementCustomer.id
                    ).length === 0 &&
                     repayments.filter(
                      item => item.customer_id === statementCustomer.id
                    ).length === 0 && (
                      <p className="text-sm text-slate-400 text-center py-4">
                        No transactions found.
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="print-hide mt-5 w-full px-4 py-3 bg-blue-950 text-white rounded-xl font-semibold"
                  >
                    Print Statement
                  </button>
                </div>
              )}
            </div>

            <div className="bg-white p-5 rounded-2xl shadow-sm">
              <h3 className="font-bold text-blue-950 mb-4">
                All Transaction History
              </h3>
              {recentTransactions.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-4">
                  No transactions found.
                </p>
              ) : (
                <div className="space-y-4">
                  {recentTransactions.map((item) => {
                    const customer = customers.find(
                      (candidate) => candidate.id === item.customer_id
                    )
                    return (
                      <div
                        key={`${item.type}-${item.id}`}
                        className="flex justify-between items-center border-b border-slate-100 pb-3 last:border-0"
                      >
                        <div>
                          <p className="font-medium text-slate-800">
                            {customer?.name || 'Unknown Customer'}
                          </p>
                          <p className="text-xs text-slate-400 mt-1">
                            {item.type} • {item.description || 'No description'}
                          </p>
                          <p className="text-xs text-slate-400 mt-1">
                            {item.date
                              ? new Date(item.date).toLocaleDateString('en-LK')
                              : ''}
                          </p>
                        </div>
                        <p
                          className={`font-bold text-sm ${
                            item.type === 'Credit'
                              ? 'text-red-600'
                              : 'text-green-600'
                          }`}
                        >
                          {item.type === 'Credit' ? '+' : '-'}Rs. {money(item.amount)}
                        </p>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t px-3 py-3 flex justify-around">
        <button
          onClick={() => setPage('home')}
          className={page === 'home' ? 'text-blue-900' : 'text-slate-400'}
        >
          <Home size={22} />
          <span className="text-xs block">Home</span>
        </button>
        <button
          onClick={() => setPage('customers')}
          className={page === 'customers' ? 'text-blue-900' : 'text-slate-400'}
        >
          <Users size={22} />
          <span className="text-xs block">Customers</span>
        </button>
        <button
          onClick={() => setPage('credit')}
          className={page === 'credit' ? 'text-blue-900' : 'text-slate-400'}
        >
          <CreditCard size={22} />
          <span className="text-xs block">Credit</span>
        </button>
        <button
          onClick={() => setPage('repayment')}
          className={page === 'repayment' ? 'text-blue-900' : 'text-slate-400'}
        >
          <CreditCard size={22} />
          <span className="text-xs block">Repayment</span>
        </button>
        <button
          onClick={() => setPage('reports')}
          className={page === 'reports' ? 'text-blue-900' : 'text-slate-400'}
        >
          <BarChart3 size={22} />
          <span className="text-xs block">Reports</span>
        </button>
      </nav>
    </div>
  )
}

export default App
