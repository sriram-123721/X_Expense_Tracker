import { useEffect, useState } from 'react'
import './App.css'

const INITIAL_BALANCE = 5000
const CATEGORIES = ['Food', 'Entertainment', 'Travel']
const CATEGORY_COLORS = {
  Food: '#a900ff',
  Entertainment: '#ff9d26',
  Travel: '#ffdf37',
}

function loadExpenses() {
  try {
    const savedExpenses = localStorage.getItem('expenses')
    if (!savedExpenses) return { expenses: [], error: '' }

    const parsedExpenses = JSON.parse(savedExpenses)
    if (!Array.isArray(parsedExpenses)) {
      throw new Error('Saved expenses must be a list.')
    }

    return { expenses: parsedExpenses, error: '' }
  } catch (error) {
    console.error('Unable to load saved expenses:', error)
    return {
      expenses: [],
      error: 'Saved expenses could not be loaded. New entries will be saved when storage is available.',
    }
  }
}

function ExpenseForm({ onAdd, onClose }) {
  function handleSubmit(event) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    onAdd({
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      title: formData.get('title').trim(),
      price: Number(formData.get('price')),
      category: formData.get('category'),
      date: formData.get('date'),
    })
  }

  return (
    <Modal title="Add Expense" onClose={onClose}>
      <form className="entry-form" onSubmit={handleSubmit}>
        <label>
          Title
          <input name="title" type="text" placeholder="Title" required />
        </label>
        <label>
          Price
          <input
            name="price"
            type="number"
            min="1"
            step="0.01"
            placeholder="Price"
            required
          />
        </label>
        <label>
          Category
          <select name="category" defaultValue="" required>
            <option value="" disabled>
              Select a category
            </option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </label>
        <label>
          Date
          <input name="date" type="date" required />
        </label>
        <div className="form-actions">
          <button className="secondary-button" type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="submit-button expense-submit" type="submit">
            Add Expense
          </button>
        </div>
      </form>
    </Modal>
  )
}

function IncomeForm({ onAdd, onClose }) {
  function handleSubmit(event) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    onAdd(Number(formData.get('income')))
  }

  return (
    <Modal title="Add Income" onClose={onClose}>
      <form className="entry-form" onSubmit={handleSubmit}>
        <label>
          Income Amount
          <input
            name="income"
            type="number"
            min="1"
            step="0.01"
            placeholder="Income Amount"
            required
          />
        </label>
        <div className="form-actions">
          <button className="secondary-button" type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="submit-button income-submit" type="submit">
            Add Balance
          </button>
        </div>
      </form>
    </Modal>
  )
}

function Modal({ title, onClose, children }) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        aria-labelledby="modal-title"
        aria-modal="true"
        className="modal"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
      >
        <button
          aria-label="Close dialog"
          className="modal-close"
          onClick={onClose}
          type="button"
        >
          ×
        </button>
        <h2 id="modal-title">{title}</h2>
        {children}
      </section>
    </div>
  )
}

function App() {
  const [savedData] = useState(loadExpenses)
  const [expenses, setExpenses] = useState(savedData.expenses)
  const [storageError, setStorageError] = useState(savedData.error)
  const [income, setIncome] = useState(0)
  const [activeForm, setActiveForm] = useState(null)

  const expenseTotal = expenses.reduce(
    (total, expense) => total + Number(expense.price),
    0,
  )
  const walletBalance = INITIAL_BALANCE + income - expenseTotal
  const categoryTotals = CATEGORIES.map((category) => ({
    category,
    total: expenses
      .filter((expense) => expense.category === category)
      .reduce((total, expense) => total + Number(expense.price), 0),
  }))
  const chartTotal = categoryTotals.reduce((total, item) => total + item.total, 0)
  const chartStops = categoryTotals.map(({ category, total }, index) => {
    const precedingTotal = categoryTotals
      .slice(0, index)
      .reduce((sum, item) => sum + item.total, 0)
    const start = chartTotal === 0 ? 0 : (precedingTotal / chartTotal) * 100
    const end =
      chartTotal === 0 ? 0 : ((precedingTotal + total) / chartTotal) * 100
    return `${CATEGORY_COLORS[category]} ${start}% ${end}%`
  })

  function addExpense(expense) {
    const updatedExpenses = [expense, ...expenses]
    setExpenses(updatedExpenses)
    try {
      localStorage.setItem('expenses', JSON.stringify(updatedExpenses))
      setStorageError('')
    } catch (error) {
      console.error('Unable to save expenses:', error)
      setStorageError('Expenses could not be saved to this browser.')
    }
    setActiveForm(null)
  }

  function addIncome(amount) {
    setIncome((currentIncome) => currentIncome + amount)
    setActiveForm(null)
  }

  return (
    <main className="app-shell">
      <h1>Expense Tracker</h1>

      <section aria-label="Financial overview" className="overview">
        <article className="summary-card wallet-card">
          <p>
            Wallet Balance: <strong>{`₹${walletBalance}`}</strong>
          </p>
          <button
            className="action-button income-button"
            onClick={() => setActiveForm('income')}
            type="button"
          >
            + Add Income
          </button>
        </article>

        <article className="summary-card expenses-card">
          <p>
            Expenses: <strong>{`₹${expenseTotal}`}</strong>
          </p>
          <button
            className="action-button expense-button"
            onClick={() => setActiveForm('expense')}
            type="button"
          >
            + Add Expense
          </button>
        </article>

        <div aria-label="Expense categories" className="category-overview">
          {chartTotal > 0 && (
            <div
              aria-label="Expenses by category"
              className="expense-chart"
              role="img"
              style={{ background: `conic-gradient(${chartStops.join(', ')})` }}
            />
          )}
          <ul className="category-legend">
            {CATEGORIES.map((category) => (
              <li key={category}>
                <span
                  aria-hidden="true"
                  className="legend-swatch"
                  style={{ backgroundColor: CATEGORY_COLORS[category] }}
                />
                <span>{category}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {storageError && (
        <p className="storage-message" role="alert">
          {storageError}
        </p>
      )}

      <section className="details-grid">
        <div className="detail-column">
          <h2>Recent Transactions</h2>
          <div className="detail-panel transaction-panel">
            {expenses.length === 0 ? (
              <p className="empty-state">No transactions!</p>
            ) : (
              <ul className="transaction-list">
                {expenses.map((expense) => (
                  <li className="transaction" key={expense.id}>
                    <span
                      aria-hidden="true"
                      className="transaction-marker"
                      style={{
                        backgroundColor: CATEGORY_COLORS[expense.category],
                      }}
                    />
                    <span className="transaction-description">
                      <strong>{expense.title}</strong>
                      <small>
                        {expense.category} · {expense.date}
                      </small>
                    </span>
                    <strong className="transaction-price">
                      {`₹${expense.price}`}
                    </strong>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="detail-column">
          <h2>Top Expenses</h2>
          <div className="detail-panel top-expenses-panel">
            {categoryTotals.map(({ category, total }) => (
              <div className="category-total" key={category}>
                <span>{category}</span>
                <strong>{total > 0 ? `₹${total}` : '—'}</strong>
              </div>
            ))}
          </div>
        </div>
      </section>

      {activeForm === 'income' && (
        <IncomeForm
          onAdd={addIncome}
          onClose={() => setActiveForm(null)}
        />
      )}
      {activeForm === 'expense' && (
        <ExpenseForm
          onAdd={addExpense}
          onClose={() => setActiveForm(null)}
        />
      )}
    </main>
  )
}

export default App
