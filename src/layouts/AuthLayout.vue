<template>
  <q-layout view="lHh Lpr lFf">
    <q-page-container>
      <q-page class="auth-page">
        <aside class="auth-brand">
          <div class="brand-mark">
            <div class="brand-logo">
              <img src="/icons/capstone-logo.png" alt="MSU SDVS logo" />
            </div>
            <span class="brand-name">MSU SDVS</span>
          </div>

          <div class="brand-hero">
            <div class="brand-accent" />
            <h1 class="brand-title">Student Data Visualization System</h1>
            <p class="brand-tagline">
              Student records turned into interactive dashboards, charts and graphs for better planning and
              decision-making.
            </p>
          </div>

          <div class="brand-footer">
            © {{ year }} Mindanao State University · For authorized personnel
            only
          </div>
        </aside>

        <main class="auth-form-panel">
          <div class="auth-form-wrap">
            <!-- The brand panel is hidden on small screens, so show the mark here -->
            <div class="mobile-brand">
              <div class="brand-logo">
                <img src="/icons/capstone-logo.png" alt="MSU SDVS logo" />
              </div>
              <span class="mobile-brand-name">MSU SDVS</span>
            </div>

            <router-view />
          </div>
        </main>
      </q-page>
    </q-page-container>
  </q-layout>
</template>

<script setup>
const year = new Date().getFullYear()
</script>

<style scoped>
.auth-page {
  display: flex;
  min-height: 100vh;
  background: #fff;
}

.auth-brand {
  position: relative;
  flex: 2 1 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 56px 64px;
  overflow: hidden;
  color: #fff;
  background-color: var(--msu-maroon);
  background-image: url('/images/loginBg.jpg');
  background-size: cover;
  background-position: center;
}

/* Maroon tint over the photo so the brand text stays readable */
.auth-brand::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    135deg,
    rgba(112, 16, 16, 0.93) 0%,
    rgba(84, 12, 12, 0.9) 100%
  );
}

.auth-brand > * {
  position: relative;
  z-index: 1;
}

.brand-mark {
  display: flex;
  align-items: center;
  gap: 14px;
}

.brand-logo {
  width: 52px;
  height: 52px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  background: #fff;
  flex-shrink: 0;
}

.brand-logo img {
  width: 38px;
  height: 38px;
  object-fit: contain;
}

.brand-name {
  color: #f2c94c;
  font-size: 1.125rem;
  font-weight: 700;
  letter-spacing: 0.06em;
}

.brand-hero {
  max-width: 640px;
}

.brand-accent {
  width: 64px;
  height: 4px;
  margin-bottom: 24px;
  border-radius: 2px;
  background: #f2c94c;
}

.brand-title {
  margin: 0 0 20px;
  font-size: 3.25rem;
  font-weight: 700;
  line-height: 1.12;
  letter-spacing: -0.01em;
}

.brand-tagline {
  margin: 0;
  max-width: 560px;
  font-size: 1.125rem;
  line-height: 1.6;
  color: rgba(255, 255, 255, 0.85);
}

.brand-footer {
  font-size: 0.875rem;
  color: rgba(255, 255, 255, 0.75);
}

.mobile-brand {
  display: none;
}

.mobile-brand-name {
  color: var(--msu-maroon);
  font-size: 1.125rem;
  font-weight: 700;
  letter-spacing: 0.06em;
}

.auth-form-panel {
  flex: 1 1 0;
  min-width: 420px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48px;
  background: #fff;
}

.auth-form-wrap {
  width: 100%;
  max-width: 376px;
}

@media (max-width: 1200px) {
  .auth-brand {
    padding: 48px;
  }

  .brand-title {
    font-size: 2.5rem;
  }
}

@media (max-width: 900px) {
  .auth-brand {
    display: none;
  }

  .auth-form-panel {
    min-width: 0;
    padding: 32px 16px;
  }

  .mobile-brand {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 32px;
  }

  .mobile-brand .brand-logo {
    width: 44px;
    height: 44px;
    border: 1px solid #ecdcdc;
  }

  .mobile-brand .brand-logo img {
    width: 32px;
    height: 32px;
  }
}
</style>

<!-- Form styles shared by the pages shown in this layout (login, forgot password) -->
<style>
.auth-title {
  margin: 0 0 8px;
  font-size: 1.875rem;
  font-weight: 700;
  line-height: 1.2;
  color: #1d1d1f;
}

.auth-subtitle {
  margin: 0 0 32px;
  font-size: 0.95rem;
  line-height: 1.5;
  color: #5f6368;
}

.auth-label {
  display: block;
  margin-bottom: 6px;
  font-size: 0.875rem;
  font-weight: 500;
  color: #2b2b2b;
}

.auth-field .q-field__control {
  height: 52px;
  border-radius: 8px;
}

.auth-field .q-field__control:before {
  border-color: #d6d6d6;
}

.auth-field .q-field__native {
  font-size: 1rem;
}

/* The browser's password dots are tiny at body size, so enlarge them */
.auth-field input[type='password'] {
  font-size: 1.375rem;
  letter-spacing: 0.12em;
}

.auth-field.q-field--focused .q-field__control:after {
  border-color: var(--msu-maroon);
  border-width: 2px;
}

.auth-link {
  color: var(--msu-maroon);
  font-weight: 600;
  text-decoration: none;
}

.auth-link:hover,
.auth-link:focus-visible {
  text-decoration: underline;
}

.auth-submit {
  height: 52px;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 600;
}

.auth-alert {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 16px;
  padding: 10px 12px;
  border-radius: 8px;
  font-size: 0.8125rem;
  line-height: 1.45;
}

.auth-alert--error {
  border: 1px solid #f0cfcf;
  border-left: 3px solid #c10015;
  background: #fdf3f3;
  color: #8a1c1c;
}

.auth-alert--success {
  border: 1px solid #cfe3d4;
  border-left: 3px solid #21ba45;
  background: #f3faf5;
  color: #1f4d2b;
}

.auth-alert .q-icon {
  margin-top: 1px;
  flex-shrink: 0;
}
</style>
