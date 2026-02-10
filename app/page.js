'use client';

import { useState } from 'react';
import './register.css';



export default function RegisterPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    mobile: '',
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [alert, setAlert] = useState(null);

  function handleChange(e) {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear error on change
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  }

  function validate() {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Name must be at least 2 characters';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.mobile.trim()) {
      newErrors.mobile = 'Mobile number is required';
    } else if (!/^[0-9]{10}$/.test(formData.mobile)) {
      newErrors.mobile = 'Mobile number must be exactly 10 digits';
    }



    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setAlert(null);

    if (!validate()) return;

    setIsSubmitting(true);

    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok) {
        setAlert({ type: 'error', message: data.error || 'Registration failed.' });
        return;
      }

      // Store player info in localStorage
      localStorage.setItem('player', JSON.stringify(data.player));

      if (data.alreadyExists) {
        setAlert({
          type: 'info',
          message: `Welcome back, ${data.player.name}! You're already registered. Redirecting to game...`,
        });
      } else {
        setAlert({
          type: 'success',
          message: `Welcome, ${data.player.name}! Registration successful! Redirecting to game...`,
        });
      }

      // Redirect to game after a short delay
      setTimeout(() => {
        window.location.href = '/play';
      }, 2000);
    } catch (error) {
      setAlert({
        type: 'error',
        message: 'Network error. Please check your connection and try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="page-wrapper">
      <div className="register-page">
        {/* Hero Section */}
        <div className="register-hero animate-fade-in-up">
          <div className="hero-glow"></div>
          <h1 className="page-title">Neon Maze Challenge</h1>
          <p className="page-subtitle">
            Register to play the ultimate maze puzzle game and compete on the leaderboard!
          </p>
          <div className="hero-stats">
            <div className="hero-stat">
              <span className="hero-stat-icon">🎮</span>
              <span className="hero-stat-label">Multiple Grid Sizes</span>
            </div>
            <div className="hero-stat">
              <span className="hero-stat-icon">⚡</span>
              <span className="hero-stat-label">3 Difficulty Levels</span>
            </div>
            <div className="hero-stat">
              <span className="hero-stat-icon">🏆</span>
              <span className="hero-stat-label">Global Leaderboard</span>
            </div>
          </div>
        </div>

        {/* Registration Form */}
        <div className="register-form-wrapper animate-fade-in-up animate-delay-2">
          <div className="card register-card">
            <div className="card-header">
              <div className="card-icon">📝</div>
              <div>
                <h2 className="card-title">Player Registration</h2>
                <p className="card-description">Fill in your details to start playing</p>
              </div>
            </div>

            {alert && (
              <div className={`alert alert-${alert.type}`}>
                <span>{alert.type === 'success' ? '✅' : alert.type === 'error' ? '❌' : 'ℹ️'}</span>
                {alert.message}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="name" className="form-label">
                  Full Name *
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  className={`form-input ${errors.name ? 'error' : ''}`}
                  placeholder="Enter your full name"
                  value={formData.name}
                  onChange={handleChange}
                  autoComplete="name"
                />
                {errors.name && <p className="form-error">⚠️ {errors.name}</p>}
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="email" className="form-label">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    className={`form-input ${errors.email ? 'error' : ''}`}
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    autoComplete="email"
                  />
                  {errors.email && <p className="form-error">⚠️ {errors.email}</p>}
                </div>

                <div className="form-group">
                  <label htmlFor="mobile" className="form-label">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    id="mobile"
                    name="mobile"
                    className={`form-input ${errors.mobile ? 'error' : ''}`}
                    placeholder="10-digit mobile number"
                    value={formData.mobile}
                    onChange={handleChange}
                    maxLength={10}
                    autoComplete="tel"
                  />
                  {errors.mobile && <p className="form-error">⚠️ {errors.mobile}</p>}
                </div>
              </div>



              <button
                type="submit"
                className="btn btn-primary btn-lg btn-block register-btn"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="spinner"></span>
                    Registering...
                  </>
                ) : (
                  <>
                    🚀 Register & Play
                  </>
                )}
              </button>
            </form>

            <div className="register-footer">
              <p>
                Already registered?{' '}
                <a href="/play" className="register-link">
                  Go to Game →
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
