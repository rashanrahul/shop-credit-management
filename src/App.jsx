
import React, { useState } from 'react'
import {
  Home, Users, CreditCard, BarChart3,
  Plus, Search, Phone, ArrowLeft, UserPlus
} from 'lucide-react'

function App() {
  const [page, setPage] = useState('home')
  const [customers, setCustomers] = useState([])
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')

  const addCustomer = (e) => {
    e.preventDefault()

    if (!name.trim() || !phone.trim()) {
      alert('Name and phone are required')
      return
    }

    if (customers.some(c => c.phone === phone.trim())) {
      alert('This phone number already exists')
      return
    }

    setCustomers([
      ...customers,
      {
        id: Date.now(),
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        balance: 0
      }
    ])

    setName('')
    setPhone('')
    setAddress('')
    setShowForm(false)
  }

  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.phone.includes(search)
  )

  return (
    <div className="min-h-screen bg-slate-100 pb-24">

      <header className="bg-blue-950 text-white px-5 pt-8 pb-8 rounded-b-3xl">
        <p className="text-blue-200 text-sm">Shop Credit Manager</p>
        <h1 className="text-2xl font-bold mt-2">
          {page === 'home' ? 'Dashboard' : 'Customers'}
        </h1>
      </header>

      <main className="px-4 -mt-3">

        {page === 'home' && (
          <div className="bg-white p-5 rounded-2xl shadow-sm">
            <p className="text-slate-500 text-sm">Total Customers</p>
            <h2 className="text-3xl font-bold text-blue-950 mt-2">
              {customers.length}
            </h2>

            <button
              onClick={() => setPage('customers')}
              className="mt-5 bg-blue-950 text-white px-5 py-3 rounded-xl w-full"
            >
              View Customers
            </button>
          </div>
        )}

        {page === 'customers' && (
          <>
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-bold text-lg">Customer List</h2>

              <button
                onClick={() => setShowForm(true)}
                className="bg-blue-950 text-white p-3 rounded-xl"
              >
                <Plus size={20} />
              </button>
            </div>

            <div className="bg-white rounded-xl flex items-center px-4 mb-4">
              <Search size={20} className="text-slate-400" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search name or phone..."
                className="p-3 w-full outline-none"
              />
            </div>

            {showForm && (
              <form
                onSubmit={addCustomer}
                className="bg-white rounded-2xl p-4 mb-4 shadow-sm"
              >
                <h3 className="font-bold text-lg mb-4">
                  Add New Customer
                </h3>

                <input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Customer Name *"
                  className="w-full border rounded-xl p-3 mb-3"
                  required
                />

                <input
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="Mobile Number *"
                  type="tel"
                  className="w-full border rounded-xl p-3 mb-3"
                  required
                />

                <input
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  placeholder="Address (Optional)"
                  className="w-full border rounded-xl p-3 mb-4"
                />

                <div className="flex gap-2">
                  <button className="bg-blue-950 text-white rounded-xl p-3 flex-1">
                    Save Customer
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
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
                {filteredCustomers.map(customer => (
                  <div
                    key={customer.id}
                    className="bg-white rounded-2xl p-4 shadow-sm"
                  >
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

                      <p className="text-sm font-bold text-green-600">
                        Rs. 0.00
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t px-3 py-3 flex justify-around">
        <button onClick={() => setPage('home')}
          className={page === 'home' ? 'text-blue-900' : 'text-slate-400'}>
          <Home size={22} />
          <span className="text-xs block">Home</span>
        </button>

        <button onClick={() => setPage('customers')}
          className={page === 'customers' ? 'text-blue-900' : 'text-slate-400'}>
          <Users size={22} />
          <span className="text-xs block">Customers</span>
        </button>

        <button className="text-slate-400">
          <CreditCard size={22} />
          <span className="text-xs block">Credit</span>
        </button>

        <button className="text-slate-400">
          <BarChart3 size={22} />
          <span className="text-xs block">Reports</span>
        </button>
      </nav>

    </div>
  )
}

export default App
