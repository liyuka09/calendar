import { useEffect, useState } from 'react'
import { LANGUAGES, LANGUAGE_KEY, WEEKDAYS, translate } from './i18n.js'
import './App.css'

const HABITS_KEY = 'habit-tracker-habits-v1'
const THEME_KEY = 'habit-tracker-theme-v1'
const CATEGORIES = [
  { id: 'health', labelKey: 'categoryHealth', icon: '🌿' },
  { id: 'learning', labelKey: 'categoryLearning', icon: '📚' },
  { id: 'movement', labelKey: 'categoryMovement', icon: '🏃' },
  { id: 'mindfulness', labelKey: 'categoryMindfulness', icon: '🧘' },
  { id: 'other', labelKey: 'categoryOther', icon: '✨' },
]
const STARTER_HABIT_KEYS = {
  water: 'starterWater',
  reading: 'starterReading',
  walk: 'starterWalk',
  meditation: 'starterMeditation',
}

const dateKey = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const shiftDate = (date, days) => {
  const shifted = new Date(date)
  shifted.setDate(shifted.getDate() + days)
  return shifted
}

const getWeek = (date, language) => {
  const monday = new Date(date)
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
  return WEEKDAYS[language].map((label, index) => ({
    label,
    date: shiftDate(monday, index),
  }))
}

const createInitialHabits = () => {
  const today = new Date()
  const examples = [
    { id: 'water', name: 'Выпить 8 стаканов воды', category: 'health' },
    { id: 'reading', name: 'Почитать 20 минут', category: 'learning' },
    { id: 'walk', name: 'Прогуляться на свежем воздухе', category: 'movement' },
    { id: 'meditation', name: 'Утренняя медитация', category: 'mindfulness' },
  ]

  return examples.map((habit, habitIndex) => ({
    ...habit,
    completedDates: Array.from({ length: 7 }, (_, index) => index)
      .filter((index) => (index + habitIndex) % 3 !== 1)
      .map((index) => dateKey(shiftDate(today, index - 6))),
  }))
}

const isValidHabitList = (value) =>
  Array.isArray(value) &&
  value.every(
    (habit) =>
      habit &&
      typeof habit.id === 'string' &&
      typeof habit.name === 'string' &&
      typeof habit.category === 'string' &&
      Array.isArray(habit.completedDates) &&
      habit.completedDates.every((date) => typeof date === 'string'),
  )

const readHabits = () => {
  try {
    const saved = window.localStorage.getItem(HABITS_KEY)
    if (saved === null) return createInitialHabits()
    const parsed = JSON.parse(saved)
    if (isValidHabitList(parsed)) return parsed
    console.error('Сохранённый список привычек имеет неверный формат.')
  } catch (error) {
    console.error('Не удалось загрузить привычки из localStorage.', error)
  }
  return createInitialHabits()
}

const readTheme = () => {
  try {
    return window.localStorage.getItem(THEME_KEY) === 'dark'
  } catch (error) {
    console.error('Не удалось загрузить тему из localStorage.', error)
    return false
  }
}

const readLanguage = () => {
  try {
    const savedLanguage = window.localStorage.getItem(LANGUAGE_KEY)
    return Object.prototype.hasOwnProperty.call(LANGUAGES, savedLanguage) ? savedLanguage : 'ru'
  } catch (error) {
    console.error('Не удалось загрузить язык из localStorage.', error)
    return 'ru'
  }
}

function App() {
  const [habits, setHabits] = useState(readHabits)
  const [isDark, setIsDark] = useState(readTheme)
  const [language, setLanguage] = useState(readLanguage)
  const [selectedDate, setSelectedDate] = useState(() => new Date())
  const [filter, setFilter] = useState('all')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [name, setName] = useState('')
  const [category, setCategory] = useState('health')
  const t = (key, values) => translate(language, key, values)
  const locale = LANGUAGES[language].locale
  const selectedKey = dateKey(selectedDate)
  const week = getWeek(selectedDate, language)
  const completedCount = habits.filter((habit) =>
    habit.completedDates.includes(selectedKey),
  ).length
  const progress = habits.length ? Math.round((completedCount / habits.length) * 100) : 0
  const visibleHabits = habits.filter((habit) => {
    const isComplete = habit.completedDates.includes(selectedKey)
    if (filter === 'completed') return isComplete
    if (filter === 'pending') return !isComplete
    return true
  })

  useEffect(() => {
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light'
    try {
      window.localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light')
    } catch (error) {
      console.error('Не удалось сохранить тему в localStorage.', error)
    }
  }, [isDark])

  useEffect(() => {
    document.documentElement.lang = language
    document.title = translate(language, 'documentTitle')
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', translate(language, 'metaDescription'))
    try {
      window.localStorage.setItem(LANGUAGE_KEY, language)
    } catch (error) {
      console.error('Не удалось сохранить язык в localStorage.', error)
    }
  }, [language])

  useEffect(() => {
    try {
      window.localStorage.setItem(HABITS_KEY, JSON.stringify(habits))
    } catch (error) {
      console.error('Не удалось сохранить привычки в localStorage.', error)
    }
  }, [habits])

  const toggleCompletion = (habitId, dayKey) => {
    setHabits((current) =>
      current.map((habit) => {
        if (habit.id !== habitId) return habit
        const isComplete = habit.completedDates.includes(dayKey)
        return {
          ...habit,
          completedDates: isComplete
            ? habit.completedDates.filter((date) => date !== dayKey)
            : [...habit.completedDates, dayKey],
        }
      }),
    )
  }

  const addHabit = (event) => {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) return

    setHabits((current) => [
      ...current,
      {
        id: window.crypto.randomUUID(),
        name: trimmedName,
        category,
        completedDates: [],
      },
    ])
    setName('')
    setCategory('health')
    setIsFormOpen(false)
  }

  const formatDate = (date, options) =>
    new Intl.DateTimeFormat(locale, options).format(date)
  const getHabitName = (habit) =>
    STARTER_HABIT_KEYS[habit.id] ? t(STARTER_HABIT_KEYS[habit.id]) : habit.name

  return (
    <div className="app-shell" data-testid="habit-tracker-app">
      <header className="topbar">
        <a className="brand" href="#" aria-label={t('brandHome')}>
          <span className="brand-icon" aria-hidden="true">✳</span>
          <span>{t('brand')}<span className="brand-dot">.</span></span>
        </a>
        <div className="topbar-actions">
          <span className="topbar-note">{t('tagline')}</span>
          <label className="language-control">
            <span className="visually-hidden">{t('language')}</span>
            <select
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
              aria-label={t('language')}
              data-testid="language-select"
            >
              {Object.entries(LANGUAGES).map(([code, option]) => (
                <option value={code} key={code}>{option.label}</option>
              ))}
            </select>
          </label>
          <button
            className="theme-toggle"
            type="button"
            aria-label={isDark ? t('lightTheme') : t('darkTheme')}
            aria-pressed={isDark}
            data-testid="theme-toggle"
            onClick={() => setIsDark((current) => !current)}
          >
            <span aria-hidden="true">{isDark ? '☀️' : '🌙'}</span>
            <span>{isDark ? t('lightTheme') : t('darkTheme')}</span>
          </button>
        </div>
      </header>

      <main className="dashboard">
        <section className="welcome">
          <div>
            <p className="eyebrow">{t('pageEyebrow')}</p>
            <h1>{t('titleFirst')}<br />{t('titleSecond')}</h1>
            <p className="welcome-copy">{t('pageSubtitle')}</p>
          </div>
          <div className="welcome-art" role="img" aria-label={t('illustrationDescription')} data-testid="growth-illustration">
            <span className="illustration-sun" aria-hidden="true">✳</span>
            <svg className="growth-sprout" viewBox="0 0 120 112" aria-hidden="true" focusable="false">
              <ellipse className="sprout-shadow" cx="60" cy="99" rx="35" ry="5" />
              <path className="sprout-stem" d="M60 91c0-22 2-38 0-58" />
              <path className="sprout-leaf sprout-leaf-left" d="M59 58C43 59 30 49 29 34c16-2 29 7 30 24Z" />
              <path className="sprout-leaf-vein sprout-vein-left" d="M34 39c8 5 15 11 22 17" />
              <path className="sprout-leaf sprout-leaf-right" d="M61 46c1-16 13-27 29-26 1 16-10 27-27 29Z" />
              <path className="sprout-leaf-vein sprout-vein-right" d="M84 25C77 32 70 39 63 47" />
              <path className="sprout-leaf sprout-leaf-top" d="M59 34C47 27 44 14 51 3c13 6 17 18 10 30Z" />
              <path className="sprout-leaf-vein sprout-vein-top" d="M53 9c4 8 7 16 8 24" />
              <path className="sprout-pot" d="M43 75h34l-5 18H48l-5-18Z" />
              <path className="sprout-pot-rim" d="M40 72h40v6H40z" />
              <path className="sprout-pot-shine" d="m49 83 2 7" />
              <circle className="sprout-sparkle sparkle-one" cx="25" cy="22" r="2" />
              <circle className="sprout-sparkle sparkle-two" cx="94" cy="58" r="2.5" />
            </svg>
            <small>{t('illustrationCaption')}</small>
          </div>
        </section>

        <section className="stats-grid" aria-label={t('dailyProgress')}>
          <article className="progress-card" data-testid="daily-progress">
            <div className="progress-heading">
              <div>
                <p className="eyebrow">{t('yourDay')}</p>
                <h2>{completedCount} <span>{t('ofHabits', { count: habits.length })}</span></h2>
              </div>
              <div className="progress-circle" aria-label={t('percentComplete', { percent: progress })}>
                {progress}%
              </div>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-label={t('dailyProgress')}
              aria-valuemin="0"
              aria-valuemax="100"
              aria-valuenow={progress}
              data-testid="progress-bar"
            >
              <span style={{ width: `${progress}%` }} />
            </div>
            <p className="progress-caption">
              {progress === 100 ? t('dayComplete') : t('encouragement')}
            </p>
          </article>
          <article className="stat-card">
            <span className="stat-icon lilac" aria-hidden="true">✦</span>
            <div>
              <p className="eyebrow">{t('myHabitsStat')}</p>
              <strong>{habits.length}</strong>
              <span>{t('inYourList')}</span>
            </div>
          </article>
          <article className="stat-card">
            <span className="stat-icon peach" aria-hidden="true">🔥</span>
            <div>
              <p className="eyebrow">
                {selectedKey === dateKey(new Date()) ? t('todayDone') : t('dayDone')}
              </p>
              <strong>{completedCount}</strong>
              <span>{t('totalHabits', { count: habits.length })}</span>
            </div>
          </article>
        </section>

        <section className="week-card" aria-labelledby="week-title" data-testid="week-calendar">
          <div className="section-heading">
            <div>
              <p className="eyebrow">{t('weekEyebrow')}</p>
              <h2 id="week-title">{t('weekTitle')}</h2>
            </div>
            <div className="week-navigation">
              <span>{formatDate(week[0].date, { month: 'long', year: 'numeric' })}</span>
              <button
                className="icon-button"
                type="button"
                aria-label={t('previousWeek')}
                data-testid="previous-week-button"
                onClick={() => setSelectedDate((current) => shiftDate(current, -7))}
              >‹</button>
              <button
                className="icon-button"
                type="button"
                aria-label={t('nextWeek')}
                data-testid="next-week-button"
                onClick={() => setSelectedDate((current) => shiftDate(current, 7))}
              >›</button>
            </div>
          </div>
          <div className="week-grid">
            {week.map(({ label, date }) => {
              const dayKey = dateKey(date)
              const done = habits.filter((habit) =>
                habit.completedDates.includes(dayKey),
              ).length
              const selected = dayKey === selectedKey
              return (
                <button
                  className={`day-cell${selected ? ' selected' : ''}${dayKey === dateKey(new Date()) ? ' today' : ''}`}
                  type="button"
                  key={dayKey}
                  aria-pressed={selected}
                  aria-label={t('dayStatus', {
                    weekday: label,
                    date: formatDate(date, { day: 'numeric', month: 'long' }),
                    status: t('completedOf', { done, total: habits.length }),
                  })}
                  data-testid="day-cell"
                  onClick={() => setSelectedDate(date)}
                >
                  <span className="day-label">{label}</span>
                  <span className="day-number">{date.getDate()}</span>
                  <span className="day-dots" aria-hidden="true">
                    {habits.slice(0, 4).map((habit) => (
                      <i
                        className={habit.completedDates.includes(dayKey) ? 'done' : ''}
                        key={habit.id}
                      />
                    ))}
                  </span>
                </button>
              )
            })}
          </div>
          <p className="week-summary">
            <span className="summary-dot" />
            {selectedKey === dateKey(new Date())
              ? t('today')
              : formatDate(selectedDate, { weekday: 'long', day: 'numeric', month: 'long' })}
            <span>·</span> {t('completedOf', { done: completedCount, total: habits.length })}
          </p>
        </section>

        <section className="habits-section" aria-labelledby="habits-title">
          <div className="section-heading habits-heading">
            <div>
              <p className="eyebrow">{t('habitsEyebrow')}</p>
              <h2 id="habits-title">
                {t('myHabits')} <span className="habit-count" data-testid="habit-count">{habits.length}</span>
              </h2>
            </div>
            <button
              className="primary-button"
              type="button"
              data-testid="add-habit-button"
              onClick={() => setIsFormOpen((open) => !open)}
            >
              <span aria-hidden="true">＋</span> {t('newHabit')}
            </button>
          </div>

          {isFormOpen && (
            <form className="habit-form" onSubmit={addHabit} data-testid="habit-form">
              <label className="form-field">
                <span>{t('habitName')}</span>
                <input
                  autoFocus
                  required
                  maxLength={60}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder={t('habitPlaceholder')}
                  data-testid="habit-name-input"
                />
              </label>
              <label className="form-field">
                <span>{t('category')}</span>
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  data-testid="habit-category-select"
                >
                  {CATEGORIES.map((item) => (
                    <option value={item.id} key={item.id}>{t(item.labelKey)}</option>
                  ))}
                </select>
              </label>
              <button className="primary-button form-submit" type="submit" data-testid="save-habit-button">
                {t('add')}
              </button>
            </form>
          )}

          <div className="habit-toolbar">
            <div className="filter-group" role="group" aria-label={t('filterGroup')}>
              {[
                { id: 'all', label: t('filterAll') },
                { id: 'pending', label: t('filterPending') },
                { id: 'completed', label: t('filterCompleted') },
              ].map((option) => (
                <button
                  className={`filter-button${filter === option.id ? ' active' : ''}`}
                  type="button"
                  key={option.id}
                  aria-pressed={filter === option.id}
                  data-testid={`filter-${option.id}`}
                  onClick={() => setFilter(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <span className="selected-date">
              {formatDate(selectedDate, { weekday: 'long', day: 'numeric', month: 'long' })}
            </span>
          </div>

          <div className="habit-list" data-testid="habit-list">
            {visibleHabits.length ? visibleHabits.map((habit) => {
              const item = CATEGORIES.find((entry) => entry.id === habit.category) ?? CATEGORIES.at(-1)
              const isComplete = habit.completedDates.includes(selectedKey)
              const habitName = getHabitName(habit)
              return (
                <article
                  className={`habit-card${isComplete ? ' completed' : ''}`}
                  key={habit.id}
                  data-testid="habit-card"
                >
                  <div className="habit-main">
                    <button
                      className={`habit-checkbox${isComplete ? ' checked' : ''}`}
                      type="button"
                      aria-label={`${isComplete ? t('uncheckHabit') : t('checkHabit')}: ${habitName}`}
                      aria-pressed={isComplete}
                      data-testid="habit-checkbox"
                      onClick={() => toggleCompletion(habit.id, selectedKey)}
                    >
                      {isComplete ? '✓' : ''}
                    </button>
                    <span className="habit-emoji" aria-hidden="true">{item.icon}</span>
                    <div className="habit-copy">
                      <h3>{habitName}</h3>
                      <span>{t(item.labelKey)}</span>
                    </div>
                  </div>
                  <div className="habit-week" aria-label={t('weekMarks', { name: habitName })}>
                    {week.map(({ label, date }) => {
                      const dayKey = dateKey(date)
                      const done = habit.completedDates.includes(dayKey)
                      return (
                        <button
                          className={`habit-day${done ? ' done' : ''}${dayKey === selectedKey ? ' current' : ''}`}
                          type="button"
                          key={dayKey}
                          aria-label={t('dayStatus', {
                            weekday: label,
                            date: date.getDate(),
                            status: done ? t('completedStatus') : t('pendingStatus'),
                          })}
                          aria-pressed={done}
                          data-testid="habit-day-checkbox"
                          onClick={() => toggleCompletion(habit.id, dayKey)}
                        >
                          {done ? '✓' : ''}
                        </button>
                      )
                    })}
                  </div>
                  <button
                    className="delete-button"
                    type="button"
                    aria-label={t('removeHabit', { name: habitName })}
                    data-testid="delete-habit-button"
                    onClick={() => setHabits((current) => current.filter((entry) => entry.id !== habit.id))}
                  >
                    ×
                  </button>
                </article>
              )
            }) : (
              <div className="empty-state" data-testid="empty-habits">
                <span aria-hidden="true">☀️</span>
                <h3>{habits.length ? t('noMatchingHabits') : t('noHabits')}</h3>
                <p>
                  {habits.length
                    ? t('noMatchingDescription')
                    : t('noHabitsDescription')}
                </p>
                {!habits.length && (
                  <button
                    className="primary-button"
                    type="button"
                    onClick={() => setIsFormOpen(true)}
                  >
                    {t('addHabit')}
                  </button>
                )}
              </div>
            )}
          </div>
          <p className="week-footnote">
            {t('weekRange', {
              start: formatDate(week[0].date, { day: 'numeric', month: 'short' }),
              end: formatDate(week[6].date, { day: 'numeric', month: 'short' }),
            })}
          </p>
        </section>

        <footer className="app-footer">
          <span>{t('footerMotto')} <b>✿</b></span>
          <span>{t('footerStorage')}</span>
        </footer>
      </main>
    </div>
  )
}

export default App
