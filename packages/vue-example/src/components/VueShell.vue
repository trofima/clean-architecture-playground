<script setup lang="ts">
import {Package} from 'lucide-vue-next'
import vueLogo from '@/assets/vue-logo.svg'

const props = defineProps<{
  badge: string
  totalCount?: number
}>()
</script>

<template>
  <div class="vue-shell">
    <aside class="vue-shell__sidebar">
      <div>
        <div class="vue-shell__brand">
          <div class="vue-shell__logo-box">
            <img :src="vueLogo" alt="Vue logo" width="24" height="24" />
          </div>
          <div>
            <p class="vue-shell__brand-title">Vue Studio</p>
            <p class="vue-shell__brand-sub">Order Workspace</p>
          </div>
        </div>

        <nav class="vue-shell__nav" aria-label="Workspace">
          <div class="vue-shell__nav-item">
            <span class="vue-shell__nav-label">
              <Package :size="16" color="#6ee7b7" />
              Orders
            </span>
            <span v-if="props.totalCount !== undefined" class="vue-shell__count tabular-nums">
              {{ props.totalCount }}
            </span>
          </div>
        </nav>
      </div>

      <div class="vue-shell__arch">
        <p class="vue-shell__arch-label">Architecture</p>
        <p class="vue-shell__arch-value">{{ props.badge }}</p>
      </div>
    </aside>

    <div class="vue-shell__content">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.vue-shell {
  min-height: 100vh;
}

.vue-shell__sidebar {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  background: #0f241d;
  color: #ecfdf5;
  padding: 1.25rem;
}

.vue-shell__brand {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.vue-shell__logo-box {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 0.75rem;
  background: rgba(52, 211, 153, 0.15);
  border: 1px solid rgba(52, 211, 153, 0.3);
}

.vue-shell__brand-title {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 700;
  color: #ffffff;
}

.vue-shell__brand-sub {
  margin: 0;
  font-size: 0.75rem;
  color: rgba(110, 231, 183, 0.8);
}

.vue-shell__nav {
  display: none;
  flex-direction: column;
  gap: 0.25rem;
  margin-top: 1.5rem;
}

.vue-shell__nav-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-radius: 0.75rem;
  background: rgba(52, 211, 153, 0.15);
  border: 1px solid rgba(52, 211, 153, 0.2);
  padding: 0.625rem 0.875rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: #ffffff;
}

.vue-shell__nav-label {
  display: flex;
  align-items: center;
  gap: 0.625rem;
}

.vue-shell__count {
  border-radius: 9999px;
  background: rgba(52, 211, 153, 0.2);
  color: #a7f3d0;
  padding: 0.125rem 0.5rem;
  font-size: 0.75rem;
}

.vue-shell__arch {
  display: none;
  margin-top: 1rem;
  border-radius: 0.75rem;
  border: 1px solid rgba(52, 211, 153, 0.15);
  background: rgba(255, 255, 255, 0.05);
  padding: 0.875rem;
}

.vue-shell__arch-label {
  margin: 0;
  font-size: 0.6875rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: rgba(110, 231, 183, 0.8);
}

.vue-shell__arch-value {
  margin: 0.25rem 0 0;
  font-size: 0.75rem;
  font-weight: 500;
}

.vue-shell__content {
  min-width: 0;
}

@media (min-width: 1024px) {
  .vue-shell {
    display: grid;
    grid-template-columns: 248px 1fr;
  }

  .vue-shell__sidebar {
    position: sticky;
    top: 0;
    height: 100vh;
    padding: 1.75rem 1.25rem;
  }

  .vue-shell__nav {
    display: flex;
  }

  .vue-shell__arch {
    display: block;
  }
}
</style>
